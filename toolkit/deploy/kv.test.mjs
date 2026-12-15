import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {stage, switchFeeds} from './kv.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const original = Buffer.from('{"tag_name":"v0.86.0","extra":true}');
const browser = 'release:browser';
const windows = 'release:windows-setup';

async function fixture(t) {
  const account = '1'.repeat(32);
  for (const [key,value] of Object.entries({CLOUDFLARE_API_TOKEN:'mock-token', CLOUDFLARE_ACCOUNT_ID:account})) {
    const old = process.env[key];
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
    process.env[key] = value;
  }
  const directory = await mkdtemp(join(tmpdir(),'kv-test-'));
  t.after(() => rm(directory,{force:true,recursive:true}));
  const html = join(directory,'kulinna-toolkit.html');
  const data = Buffer.from('<meta name="kulinna-version" content="0.87.0">');
  const full = gzipSync(data);
  const delta = gzipSync('KTDELTA1');
  const options = {html,directory,version:'0.87.0',previous:'0.86.0',windows:true};
  const manifest = {version:options.version,bridge:5,htmlSize:data.length,htmlSha:sha(data),
    fullSize:full.length,fullSha:sha(full),patches:[{
      from:options.previous,size:delta.length,sha:sha(delta),baseSha:sha('old')
    }]};
  await writeFile(html,data);
  await writeFile(join(directory,'interface.gz'),full);
  await writeFile(join(directory,'from-0.86.0.gz'),delta);
  await writeFile(join(directory,'manifest.json'),JSON.stringify(manifest));

  const store = new Map([[browser,original],[windows,original]]);
  const writes = [];
  const failures = new Set();
  t.mock.method(globalThis,'fetch',async (url,{method,headers,body,redirect}) => {
    assert.equal(redirect,'error');
    assert.equal(headers.Authorization,'Bearer mock-token');
    assert.ok(url.startsWith('https://api.cloudflare.com/client/v4/accounts/'+account+'/storage/kv/namespaces/19a4069d6fb640e8bbf599415eb02294/values/'));
    const key = decodeURIComponent(url.split('/').at(-1));
    if (method === 'GET') return store.has(key) ? new Response(store.get(key)) : new Response(null,{status:404});
    assert.equal(method,'PUT');
    if (failures.has(key)) return new Response(null,{status:403});
    if (key !== browser && key !== windows) {
      assert.equal(body.get('value').name,'blob');
      const bytes = Buffer.from(await body.get('value').arrayBuffer());
      assert.deepEqual(JSON.parse(body.get('metadata')),{size:bytes.length,digest:'sha256:'+sha(bytes)});
      body = bytes;
    }
    store.set(key,body);
    writes.push(key);
    return Response.json({success:true});
  });
  return {options,store,writes,failures,manifest};
}

test('stage verifies each immutable asset and metadata, manifests last, retries safely',async t=>{
  const {options,store,writes,manifest} = await fixture(t);
  assert.deepEqual(await stage(options),manifest);
  assert.deepEqual(writes,['release:v0.87.0:kulinna-toolkit.html','release:v0.87.0:kulinna-ui-v8.html.gz',
    'component:v0.87.0:interface.gz','component:v0.87.0:from-0.86.0.gz','component:v0.87.0:manifest.json']);
  await stage(options);
  assert.equal(writes.length,5);
  store.delete(writes[0]);
  store.set(writes[4],Buffer.from('other'));
  await assert.rejects(stage(options),/Immutable release conflict/);
  assert.equal(writes.length,5);
});

test('rejects damaged patches before writing and refuses unstaged release',async t=>{
  const {options,writes} = await fixture(t);
  await writeFile(join(options.directory,'from-0.86.0.gz'),'bad');
  await assert.rejects(stage(options),/Invalid patch/);
  await assert.rejects(switchFeeds(options),/not staged/);
  assert.deepEqual(writes,[]);
});

test('browser-only switch leaves Windows unchanged and supports explicit rollback',async t=>{
  const {options,store,writes,manifest} = await fixture(t);
  await stage(options);
  const undo = await switchFeeds({...options,windows:false});
  assert.deepEqual(JSON.parse(store.get(browser)),{tag_name:'v0.87.0',size:manifest.htmlSize,digest:'sha256:'+manifest.htmlSha});
  assert.deepEqual(store.get(windows),original);
  await switchFeeds({...options,windows:false});
  assert.equal(writes.length,6);
  await undo();
  assert.deepEqual(store.get(browser),original);
});

test('preflight both feeds and restore previous browser bytes after Windows write failure',async t=>{
  const {options,store,failures,writes} = await fixture(t);
  await stage(options);
  store.set(windows,Buffer.from('{"tag_name":"v0.88.0"}'));
  await assert.rejects(switchFeeds(options),/Unexpected previous version/);
  assert.equal(writes.length,5);
  store.set(windows,original);
  failures.add(windows);
  await assert.rejects(switchFeeds(options),/HTTP 403/);
  assert.deepEqual(store.get(browser),original);
  assert.deepEqual(store.get(windows),original);
});

test('rollback preserves another writer’s Windows release while restoring browser',async t=>{
  const {options,store} = await fixture(t);
  await stage(options);
  const undo = await switchFeeds(options);
  assert.deepEqual(JSON.parse(store.get(windows)),{tag_name:'v0.87.0'});
  const newer = Buffer.from('{"tag_name":"v0.88.0"}');
  store.set(windows,newer);
  await assert.rejects(undo(),/manually/);
  assert.deepEqual(store.get(windows),newer);
  assert.deepEqual(store.get(browser),original);
});
