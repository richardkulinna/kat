// The release workflow must serialize all writers. Workers KV has no atomic
// compare-and-set. Recheck before writing and never revert another release.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {gunzipSync} from 'node:zlib';

const namespace = '19a4069d6fb640e8bbf599415eb02294';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => Buffer.from(JSON.stringify(value));

function order(version) {
  if (typeof version !== 'string' || !/^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2}$/.test(version) ||
      version.split('.').some(n => Number(n) > 65535)) throw Error('Invalid release version');
  return version.split('.').reduce((n, part) => n * 65536 + Number(part), 0);
}

async function request(key, body) {
  const {CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account} = process.env;
  if (!token || !/^[0-9a-f]{32}$/.test(account ?? '')) throw Error('Missing Cloudflare token or invalid account');
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/storage/kv/namespaces/${namespace}/values/${encodeURIComponent(key)}`;
  const method = body ? 'PUT' : 'GET';
  const response = await fetch(url, {
    method, body, redirect:'error', signal:AbortSignal.timeout(90000),
    headers:{Authorization:'Bearer ' + token, 'Accept-Encoding':'identity'}
  });
  if (!body && response.status === 404) return null;
  if (!response.ok) throw Error(`KV ${method} ${key}: HTTP ${response.status}`);
  if (!body) return Buffer.from(await response.arrayBuffer());
  if ((await response.json()).success !== true) throw Error('KV write rejected: ' + key);
}

// The management API can briefly return an older value after PUT.
async function write(key, bytes, immutable = false) {
  let body = bytes;
  if (immutable) {
    body = new FormData();
    body.set('value',new Blob([bytes]),'blob');
    body.set('metadata',JSON.stringify({size:bytes.length,digest:'sha256:'+digest(bytes)}));
  }
  await request(key, body);
  for (const ms of [0, 1100, 3000, 10000, 20000, 30000]) {
    if (ms) await delay(ms);
    if ((await request(key))?.equals(bytes)) return;
  }
  throw Error('KV readback mismatch: ' + key);
}

async function readHtml(path, version) {
  const data = await readFile(path);
  if (!data.subarray(0,4096).includes(`<meta name="kulinna-version" content="${version}">`))
    throw Error('Unexpected HTML version');
  return data;
}

// verify-update-paths.py must also apply the patches to the archived baselines
// in CI before staging. Here we recheck the package itself and read back KV.
export async function stage({directory, html}) {
  const manifest = await readFile(join(directory,'manifest.json'));
  const m = JSON.parse(manifest);
  const target = order(m.version);
  if (manifest.length > 8192 || !Number.isInteger(m.bridge) || m.bridge <= 0 ||
      !Array.isArray(m.patches)) throw Error('Invalid manifest');
  const data = await readHtml(html,m.version);
  const full = await readFile(join(directory,'interface.gz'));
  if (data.length !== m.htmlSize || digest(data) !== m.htmlSha ||
      full.length !== m.fullSize || digest(full) !== m.fullSha ||
      !gunzipSync(full,{maxOutputLength:data.length}).equals(data)) throw Error('Invalid full package');
  const release = 'release:v' + m.version + ':';
  const component = 'component:v' + m.version + ':';
  const files = new Map([
    [release+'kulinna-toolkit.html',data],
    [release+'kulinna-ui-v8.html.gz',full],
    [component+'interface.gz',full]
  ]);
  for (const patch of m.patches) {
    if (order(patch.from) >= target || !/^[0-9a-f]{64}$/.test(patch.baseSha)) throw Error('Invalid baseline');
    const name = 'from-' + patch.from + '.gz';
    const bytes = await readFile(join(directory,name));
    if (files.has(component+name) || !bytes.length || bytes.length >= full.length ||
        bytes.length !== patch.size || digest(bytes) !== patch.sha) throw Error('Invalid patch: '+name);
    files.set(component+name,bytes);
  }
  files.set(component+'manifest.json',manifest);
  const missing = [];
  for (const [key, bytes] of files) {
    if (bytes.length > 25 * 1024 ** 2) throw Error('KV size limit: '+key);
    const existing = await request(key);
    if (!existing) missing.push(key);
    else if (!existing.equals(bytes)) throw Error('Immutable release conflict: '+key);
  }
  for (const key of missing) await write(key,files.get(key),true);
  return m;
}

export async function switchFeeds({version,previous,html,windows = false}) {
  const target = order(version);
  const data = await readHtml(html,version);
  if (!(await request('release:v'+version+':kulinna-toolkit.html'))?.equals(data))
    throw Error('Browser build not staged');
  if (typeof windows !== 'boolean') throw Error('Invalid Windows option');
  const changes = [];
  for (const name of windows ? ['browser','windows-setup'] : ['browser']) {
    const key = 'release:'+name;
    const before = await request(key);
    const next = json({tag_name:'v'+version,...(name === 'browser' ?
      {size:data.length,digest:'sha256:'+digest(data)} : {})});
    if (before?.equals(next)) continue;
    const from = typeof previous === 'string' ? previous : previous[name];
    if (order(from) >= target || !before || JSON.parse(before).tag_name !== 'v'+from)
      throw Error('Unexpected previous version: '+key);
    changes.push({key,before,next});
  }
  const attempted = [];
  async function rollback() {
    const failures = [];
    for (const {key,before,next} of attempted.slice().reverse()) {
      try {
        const current = await request(key);
        if (current?.equals(before)) continue;
        if (!current?.equals(next)) throw Error('Rollback conflict: '+key);
        // Workers KV permits one write per second to a given key.
        await delay(1100);
        if (!(await request(key))?.equals(next)) throw Error('Rollback conflict: '+key);
        await write(key,before);
      } catch (error) { failures.push(error); }
    }
    if (failures.length) throw new AggregateError(failures,'Check release feeds manually');
  }
  try {
    for (const change of changes) {
      if (!(await request(change.key))?.equals(change.before)) throw Error('Changed feed: '+change.key);
      attempted.push(change);
      await write(change.key,change.next);
    }
  } catch (error) {
    try { await rollback(); }
    catch (restore) { throw new AggregateError([error,restore],'Feed switch and rollback failed'); }
    throw error;
  }
  return rollback;
}
