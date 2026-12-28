import test from 'node:test';
import assert from 'node:assert/strict';
import { withToolsSite } from './tools-site.mjs';

const origin = 'https://tools.kulinna.art';
const views = {
  css: ':root{}', motion: '/* test */', previewBase64: 'V0VCUA==', revision: 'new-assets', captureVersion:'0.66.0',
  preview: '/* standalone preview */', previewStyles: '.demo-app{}',
  previewIndexedDB: '/* temporary IndexedDB */', originalPreviewStyles: '.original{}',
  previewModels: '{"text":{"document":"<h1>Editierbarer Inhalt</h1>"}}',
  showcase: { documents: { 768: 'U01BTEw=', 1440: 'TEFSR0U=', screenshot: 'V0VCUA==', icon: '<svg xmlns="http://www.w3.org/2000/svg"/>' } },
};
const request = (path, options) => new Request(origin + path, options);

function worker(versions = { browser: '0.49.1', windows: '0.49.0' }) {
  const calls = [];
  const legacy = { fetch(input) {
    const url = new URL(input.url);
    calls.push(url.pathname);
    if (url.pathname === '/toolkit/updates/browser.json') return Response.json({ version: versions.browser });
    if (url.pathname === '/toolkit/updates/windows.json') return Response.json({ version: versions.windows });
    if (url.pathname === '/toolkit/updates/v0.55.0/kulinna-toolkit.html') return new Response('<html><head><title>Toolkit</title></head><body></body></html>',{headers:{'content-type':'text/html'}});
    return new Response('legacy response', { status: 218 });
  } };
  return { calls, portal: withToolsSite(legacy, views) };
}

test('product homepage and downloads reflect independent release pointers', async () => {
  const { calls, portal } = worker();
  const home = await portal.fetch(request('/'));
  assert.equal(home.status, 200);
  assert.match(home.headers.get('cache-control'), /no-store/);
  const html = await home.text();
  assert.match(html, /\/konto\//);
  assert.match(html, /title="Windows-Setup 0\.49\.0"/);
  assert.match(html, /class="stage-demo"[^>]+data-portal-demo-nav/);
  const hero = html.match(/<section class="portal-hero"[^]*?<\/section>/)[0];
  assert.deepEqual([...hero.matchAll(/<span>([^<]+)<\/span>/g)].map(match=>match[1]),
    ['Im Browser öffnen', 'Windows App']);
  assert.doesNotMatch(html, /Toolkit im Browser öffnen 0\./);
  assert.match(html, /Windows-Setup 0\.49\.0/);
  const downloads = await portal.fetch(request('/toolkit/updates/'));
  const detail = await downloads.text();
  assert.equal(downloads.status, 200);
  assert.match(detail, /v0\.49\.0\/Kulinna-Toolkit-0\.49\.0-Setup-win-x64.exe/);
  assert.match(detail, /v0\.49\.1\/kulinna-toolkit\.html/);
  assert.equal(calls.length, 4);
});

test('desktop setup follows client hints or the browser platform without relying on scripts', async () => {
  const {portal} = worker({browser:'0.109.0', windows:'0.109.0'});
  for (const [platform, userAgent, available] of [
    ['"Windows"', 'Mozilla/5.0', true],
    [null, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', true],
    ['"Windows"', 'Mozilla/5.0 (iPhone)', false],
    ['"Android"', 'Mozilla/5.0', false],
    ['"macOS"', 'Mozilla/5.0', false],
    ['"Unknown"', 'Mozilla/5.0 (X11; Linux x86_64)', false],
    [null, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', false],
    [null, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', false],
    [null, 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', false],
    [null, 'Mozilla/5.0 (Linux; Android 15)', false],
    [null, 'Mozilla/5.0 (X11; CrOS x86_64)', false],
  ]) {
    const headers = {'user-agent': userAgent};
    if (platform) headers['sec-ch-ua-platform'] = platform;
    for (const [path, count] of [['/',2],['/toolkit/rundgang/',1],['/toolkit/updates/',1]]) {
      const response = await portal.fetch(request(path,{headers}));
      assert.match(response.headers.get('cache-control'), /no-store/);
      const html = await response.text();
      assert.match(html, /href="\/toolkit\/studio\/"/);
      const links = html.match(/<a [^>]+>[^]*?<\/a>/g).filter(item=>item.includes('Windows App</span>') || item.includes('Download unavailable</span>'));
      assert.equal(links.length, count, userAgent+' '+path);
      for (const action of links) {
        if (available) {
          assert.match(action, /href="[^"]+Kulinna%20Toolkit%20Setup\.exe"/);
          assert.match(action, /<span>Windows App<\/span>/);
        } else {
          assert.match(action, /aria-disabled="true"/);
          assert.match(action, /<span>Download unavailable<\/span>/);
          assert.doesNotMatch(action, /href=|download=|data-cursor-link/);
        }
      }
    }
  }
});

test('portal forwards the application, release URLs and account methods unchanged', async () => {
  const { calls, portal } = worker();
  const paths = ['/toolkit/studio/', '/toolkit/updates/browser.json', '/toolkit/updates/v0.49.0/kulinna-toolkit.html', '/konto/', '/login'];
  for (const path of paths) await portal.fetch(request(path, path === '/login' ? { method: 'POST' } : undefined));
  assert.deepEqual(calls, paths);
  const redirect = await portal.fetch(request('/toolkit/updates?test=1'));
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), origin + '/toolkit/updates/?test=1');
});

test('invalid release metadata cannot enter the markup or construct download URLs', async () => {
  const { portal } = worker({ browser: '0.49.0', windows: '<script>bad</script>' });
  const result = await portal.fetch(request('/toolkit/updates/'));
  const detail = await result.text();
  assert.equal(result.status, 200);
  assert.match(detail, /HTML-Datei 0\.49\.0/);
  assert.doesNotMatch(detail, /Windows-Setup|<script>bad<\/script>/);
  const unknown = await worker({}).portal.fetch(request('/toolkit/updates/'));
  assert.equal(unknown.status, 503);
});

test('0.99 download guide verifies the Windows manifest independently of the browser version', async () => {
  const hash = 'a'.repeat(64);
  const sources = ['0.89.1', ...Array.from({ length: 18 }, (_, i) => '0.' + (81 + i) + '.0')];
  const patches = sources.map(from => ({ from, baseSha: hash, sha: hash, size: 12 }));
  const manifest = { version: '0.99.0', bridge: 5, patches, htmlSha: hash, htmlSize: 880, fullSha: hash, fullSize: 400 };
  const downloads = async (data, windows = '0.99.0') => {
    const calls = [];
    const site = withToolsSite({ fetch(input) {
      const {pathname} = new URL(input.url);
      if (pathname === '/toolkit/updates/windows.json') return Response.json({ version: windows });
      if (pathname === '/toolkit/updates/browser.json') return Response.json({ version: '0.99.0' });
      calls.push(pathname);
      return data ? Response.json(data) : new Response(null, {status: 503});
    } }, views);
    const response = await site.fetch(request('/toolkit/updates/'));
    assert.equal(response.status, 200);
    assert.deepEqual(calls, windows === '0.99.0' ? ['/toolkit/components/v0.99.0/manifest.json'] : []);
    return response.text();
  };
  const detail = await downloads(manifest);
  assert.match(detail, /Signatur · Nicht signiert/);
  assert.match(detail, /Herausgeber · Für Windows unbekannt/);
  assert.match(detail, /Bridge 5.*19 Versionen ab 0\.81.*Ersatzpaket/);
  assert.match(detail, /href="#neu"/);
  assert.match(detail, /id="neu"/);
  for (const data of [null, { ...manifest, bridge: 4 }, { ...manifest, fullSha: 'broken' },
      { ...manifest, htmlSize: 0 }, { ...manifest, fullSize: 12 },
      { ...manifest, patches: patches.slice(1) }, { ...manifest, patches: [patches[1], ...patches.slice(1)] }]) {
    const html = await downloads(data);
    assert.doesNotMatch(html, /19 Versionen/);
    assert.match(html, /gerade nicht prüfen/);
    assert.match(html, /Windows-Setup 0\.99\.0/);
  }
  const staged = await downloads(null, '0.98.0');
  assert.doesNotMatch(staged, /19 Versionen|Nach einem unterbrochenen Update|id="update-heading"/);
  assert.match(staged, /Windows-Setup 0\.98\.0/);
});

test('0.100 links to the PDF review and only advertises all 20 verified Bridge 5 paths', async () => {
  const hash = 'b'.repeat(64);
  const patches = ['0.89.1', ...Array.from({ length: 19 }, (_, i) => '0.' + (81 + i) + '.0')]
    .map(from => ({ from, baseSha: hash, sha: hash, size: 12 }));
  const version = '0.100.0';
  const site = withToolsSite({fetch(input) {
    const {pathname} = new URL(input.url);
    if (pathname === '/toolkit/components/v0.100.0/manifest.json') {
      return Response.json({version, bridge:5, patches, htmlSha:hash, htmlSize:880, fullSha:hash, fullSize:400});
    }
    return Response.json({version});
  }}, views);
  const downloads = async () => (await site.fetch(request('/toolkit/updates/'))).text();
  const live = await downloads();
  assert.match(live, /Signatur · Nicht signiert/);
  assert.match(live, /Bridge 5.*20 Versionen ab 0\.81/);
  assert.match(live, /v0\.100\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(live, /Prüfrunde speichern/);
  assert.match(live, /href="\/#kommentare92"/);
  patches.pop();
  assert.match(await downloads(), /gerade nicht prüfen/);
  const html = await (await site.fetch(request('/'))).text();
  assert.match(html, /id="treffpunkt100" href="#frage100"/);
  assert.match(html, /id="frage100" href="#treffpunkt100"/);
  assert.match(html, /src="\/muster\/sternwarte-1.webp" loading="lazy"/);
  assert.doesNotMatch(html, /src="[^"]*sternwarte\.pdf/);
});

test('CSS and images load publicly and HEAD returns metadata only', async () => {
  const { portal } = worker();
  const css = await portal.fetch(request('/assets/tools-portal/portal.css'), {});
  assert.match(css.headers.get('content-type'), /text\/css/);
  const head = await portal.fetch(request('/assets/tools-portal/write.webp', { method: 'HEAD' }), {});
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-type'), 'image/webp');
  assert.equal(head.body, null);
  const missing = await portal.fetch(request('/assets/tools-portal/bad.txt'), {});
  assert.equal(missing.status, 404);
});

test('task list combines direct editor links and versioned images without a carousel', async () => {
  const {portal} = worker({browser: '0.57.0', windows: '0.57.0'});
  const home = await (await portal.fetch(request('/'))).text();
  const track = home.slice(home.indexOf('<ul id="finder-results"'), home.indexOf('<section class="portal-product"'));
  const entries = [...track.matchAll(/href="\/toolkit\/studio\/#app=([a-z]+)(?:&amp;editor=1)?"/g)].map(([, name]) => name);
  assert.deepEqual(entries, ['home', 'documents', 'writer', 'slides', 'data', 'design', 'motion', 'pdf', 'text', 'references', 'invoice']);
  assert.equal((track.match(/data-image=/g) || []).length, entries.length);
  assert.match(track, /apps\/documents\.webp\?v=new-assets" width="1920" height="1080"/);
  assert.doesNotMatch(home, /data-app-previous|data-app-next|portal-app-track/);
  assert.match(home, /data-example="slides"/);
  assert.match(home, /data-example="references"/);
  assert.match(home, /data-example="data"/);
  assert.match(home, /href="#vorschau" data-portal-demo-nav/);
  const image = await portal.fetch(request('/assets/tools-portal/apps/documents.webp?v=new-assets'));
  assert.equal(image.headers.get('content-type'), 'image/webp');
  assert.equal(await image.text(), 'WEBP');
  assert.match(image.headers.get('cache-control'), /immutable/);
  assert.match(home, /imagesrcset="[^"]+present-768[.]webp[?]v=new-assets 768w, [^"]+present-1440[.]webp[?]v=new-assets 1440w"/);
  for (const [width, content] of [[768,'SMALL'],[1440,'LARGE']]) {
    const path = '/assets/tools-portal/apps/documents-' + width + '.webp';
    const resized = await portal.fetch(request(path + '?v=new-assets'));
    assert.equal(await resized.text(), content);
    assert.match(resized.headers.get('cache-control'), /immutable/);
    const stale = await portal.fetch(request(path + '?v=stale'));
    assert.doesNotMatch(stale.headers.get('cache-control'), /immutable/);
  }
  assert.equal((await portal.fetch(request('/assets/tools-portal/apps/documents-96.webp'))).status,404);
  const icon = await portal.fetch(request('/assets/tools-portal/apps/documents.svg', {method:'HEAD'}));
  assert.equal(icon.headers.get('content-type'), 'image/svg+xml; charset=utf-8');
  assert.equal(icon.body, null);
  assert.equal((await portal.fetch(request('/assets/tools-portal/apps/other.svg'))).status, 404);
});

test('subpages keep current version and their original headers while packaged HTML stays untouched', async () => {
  const calls = [];
  const original = { fetch(input) {
    const path = new URL(input.url).pathname;
    calls.push(path);
    if (path === '/toolkit/updates/browser.json') return Response.json({ version: '0.49.1' });
    return new Response('<body><main>Content</main><footer>Footer</footer></body>', {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', etag: '"unchanged"' },
    });
  } };
  const portal = withToolsSite(original, views);
  const artistic = await portal.fetch(request('/colors/'));
  assert.match(await artistic.text(), /Footer.*Toolkit 0\.49\.1/);
  assert.equal(artistic.headers.get('cache-control'), 'private, no-store');
  assert.equal(artistic.headers.has('etag'), false);
  const studio = await portal.fetch(request('/toolkit/studio/'));
  assert.doesNotMatch(await studio.text(), /Toolkit 0\.49\.1/);
  assert.equal(studio.headers.get('etag'), '"unchanged"');
  assert.deepEqual(calls, ['/colors/', '/toolkit/updates/browser.json', '/toolkit/studio/']);
});

test("home frames an independent sample editor with a fixed 1080p viewport", async () => {
  const { portal, calls } = worker({ browser: "0.53.0", windows: "0.52.0" });
  const html = await (await portal.fetch(request("/"))).text();
  assert.match(html, /src="\/toolkit\/vorschau\/v0\.53\.0\/"/);
  assert.match(html, /width="1920" height="1080" sandbox="allow-scripts"/);
  assert.match(html, /<h2 id="portal-preview-title">Vorschau<\/h2>/);
  assert.match(html, /toolkit-logo\.svg/);
  assert.match(html, /portal\.css\?v=new-assets/);
  assert.match(html, /motion\.mjs\?v=new-assets/);
  assert.match(html, /href="\/toolkit\/studio\/"[^>]*data-portal-continue/);
  assert.match(html, />Im Toolkit weiterarbeiten<\/span>/);
  assert.match(html, /href="\/konto\/"[^>]*>/);
  assert.doesNotMatch(html, /Toolkit-Downloads<\/a>|name="password"|portal-preview-note|portal-hero-copy/);
  const demo = await portal.fetch(request("/toolkit/vorschau/v0.53.0/"));
  assert.equal(demo.status, 200);
  assert.match(demo.headers.get("content-security-policy"), /sandbox allow-scripts$/);
  const content = await demo.text();
  assert.match(content, /standalone preview/);
  assert.match(content, /\\u003ch1>Editierbarer Inhalt/);
  assert.deepEqual(calls, [
    "/toolkit/updates/browser.json", "/toolkit/updates/windows.json", "/toolkit/updates/browser.json",
  ]);
  assert.equal((await portal.fetch(request("/toolkit/vorschau/v0.52.0/"))).status, 404);
  assert.equal((await portal.fetch(request("/toolkit/vorschau/v0.53.1/"))).status, 404);
  const rollback = await worker().portal.fetch(request("/"));
  assert.doesNotMatch(await rollback.text(), /<iframe/);
});

test("current release frames the original Toolkit and HEAD uses the same opaque sandbox policy",async () => {
  const {portal,calls}=worker({browser:"0.55.0",windows:"0.53.0"});
  const home=await (await portal.fetch(request("/"))).text();
  assert.match(home,/class="portal-brand"[^>]*>Kulinna Toolkit<\/a>/);
  assert.match(home,/sandbox="allow-scripts allow-forms"/);
  const preview=await portal.fetch(request("/toolkit/vorschau/v0.55.0/",{method:"HEAD"}));
  assert.equal(preview.status,200);
  assert.equal(preview.body,null);
  assert.equal(preview.headers.get('cache-control'),'no-cache');
  for (const [revision, directive] of [['new-assets','private, max-age=86400, immutable'], ['stale','no-cache']]) {
    const response = await portal.fetch(request('/toolkit/vorschau/v0.55.0/?v='+revision,{method:'HEAD'}));
    assert.equal(response.headers.get('cache-control'),directive);
  }
  assert.match(preview.headers.get("content-security-policy"),/sandbox allow-scripts allow-forms$/);
  assert.doesNotMatch(preview.headers.get("content-security-policy"),/allow-same-origin|connect-src[^;]*https:/);
  assert.equal(calls.at(-1),"/toolkit/updates/v0.55.0/kulinna-toolkit.html");
});

test('0.65 notes name only the platforms offering that version', async () => {
  for (const [browser, windows, platforms] of [
    ['0.65.0', '0.64.0', 'Browser'],
    ['0.64.0', '0.65.0', 'Windows'],
    ['0.65.0', '0.65.0', 'Browser und Windows'],
    ['0.64.0', '0.64.0', null],
    [undefined, undefined, null],
  ]) {
    const { portal } = worker({ browser, windows });
    const home = await (await portal.fetch(request('/'))).text();
    const downloads = await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.equal(home.includes('href="/toolkit/updates/#neu"'), Boolean(platforms));
    assert.equal(downloads.includes('id="neu"'), Boolean(platforms));
    if (platforms) {
      assert.ok(downloads.includes('Neu in Toolkit 0.65.0 für ' + platforms + '</h2>'));
      assert.match(downloads, /Speicherübersicht/);
      assert.match(downloads, /Speichern unter/);
      assert.ok(downloads.includes('Windows-Setup ' + windows));
      assert.ok(downloads.includes('HTML-Datei ' + browser));
    }
  }
});

test('0.66 links task results directly to editors and labels the actual preview release', async () => {
  const {portal} = worker({browser:'0.66.0', windows:'0.65.0'});
  const home = await (await portal.fetch(request('/'))).text();
  const finder = home.slice(home.indexOf('id="finder-results"'), home.indexOf('class="portal-shot"'));
  assert.equal((finder.match(/&amp;editor=1/g) ?? []).length, 9);
  assert.match(finder, /href="\/toolkit\/studio\/#app=home"/);
  assert.match(home, /Bildschirmaufnahmen · 0\.66\.0/);
  assert.match(home, /Browser · 0\.66\.0/);
  assert.match(home, /vorschau\/v0\.66\.0\//);
  assert.match(home, /Was ist neu in Toolkit 0\.66\.0/);
  const updates = await (await portal.fetch(request('/toolkit/updates/'))).text();
  assert.match(updates, /0\.66\.0 für Browser<\/h2>/);
  assert.match(updates, /0\.65\.0 für Windows<\/h2>/);
  assert.equal((updates.match(/id="neu"/g) ?? []).length, 1);
  const rollback = await (await worker().portal.fetch(request('/'))).text();
  assert.match(rollback, /apps\/write.webp\?v=new-assets" width="1920"/);
});

test('0.66.1 explains the one-time Windows exception and links to the current installer', async () => {
  for (const windows of ['0.66.0','0.66.1']) {
    const {portal} = worker({browser:'0.66.1', windows});
    const updates = await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.equal((updates.match(/id="neu"/g) ?? []).length, 1);
    assert.equal(updates.includes('Windows zeigt nur den Setup-Download?'), windows==='0.66.1');
    assert.ok(updates.includes('Kulinna-Toolkit-'+windows+'-Setup-win-x64.exe'));
  }
});

test('0.67 distinguishes Windows installation from browser features across staggered releases', async () => {
  for (const [browser, windows] of [['0.67.0','0.66.1'], ['0.66.0','0.67.0'], ['0.67.0','0.67.0']]) {
    const {portal} = worker({browser, windows});
    const updates = await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.equal((updates.match(/id="neu"/g) ?? []).length, 1);
    assert.equal(updates.includes('Windows-Taskleiste'), windows === '0.67.0');
    assert.match(updates,/Neu in Toolkit 0\.67\.0/);
  }
});

test('0.68 links Toolkit, Documents and the brand comparison across mixed releases', async () => {
  for (const windows of ['0.65.0','0.66.0','0.66.1','0.67.0','0.68.0']) {
    const {portal}=worker({browser:'0.68.0', windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.match(home,/name="category"/);
    assert.match(home,/data-title="Toolkit"/);
    assert.match(home,/data-brand-editor/);
    assert.match(home,/Was ist neu in Toolkit 0\.68\.0/);
    assert.equal((updates.match(/id="neu"/g)??[]).length,1);
    assert.match(updates,/Documents/);
  }
});

test('0.69 gives each feed its actual version, links to the diagram and explains all four modes', async () => {
  for (const [browser,windows,platform] of [
    ['0.69.0','0.68.0','Browser'], ['0.67.0','0.69.0','Windows'],
    ['0.69.0','0.69.0','Browser und Windows'], [undefined,'0.69.0','Windows'], ['0.69.0', undefined,'Browser'],
  ]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.match(home,/Was ist neu in Toolkit 0\.69\.0/);
    assert.match(home,/id="diagramm"/);
    for(const name of ['Live','Mit Bestätigung','Eingefroren','Unabhängig']) assert.ok(home.includes('<dt>'+name+'</dt>'));
    assert.equal((updates.match(/id="neu"/g)??[]).length,1);
    assert.ok(updates.includes('Neu in Toolkit 0.69.0 für '+platform+'</h2>'));
    assert.match(updates,/href="\/#diagramm"/);
    assert.equal(updates.includes('HTML-Datei 0.69.0'),browser==='0.69.0');
    assert.equal(updates.includes('Windows-Setup 0.69.0'),windows==='0.69.0');
  }
});

test('0.70 adds planning tools only when the browser supports them, retaining Toolkit and Documents captures', async () => {
  for (const [browser,windows,enabled] of [
    ['0.70.0','0.69.0',true],['0.69.0','0.70.0',false],['0.70.0','0.70.0',true],
    [undefined,'0.70.0',false],['0.70.0',undefined,true],
  ]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.equal((home.match(/data-image=/g)??[]).length,11);
    for(const text of ['href="/toolkit/studio/#app=boards"','href="/toolkit/studio/#app=notes"','id="mini-board"','id="planning-apps"']) {
      assert.equal(home.includes(text),enabled);
    }
    assert.equal(updates.includes('href="/#mini-board"'),enabled);
    assert.equal((updates.match(/id="neu"/g)??[]).length,1);
    const platform=[browser==='0.70.0'&&'Browser',windows==='0.70.0'&&'Windows'].filter(Boolean).join(' und ');
    assert.ok(updates.includes('Neu in Toolkit 0.70.0 für '+platform+'</h2>'));
  }
});

test('0.71 explains local OCR and the guided research workflow only on supported browsers', async () => {
  for (const [browser,windows,enabled] of [
    ['0.71.0','0.70.0',true],['0.70.0','0.71.0',false],['0.71.0','0.71.0',true],
    [undefined,'0.71.0',false],['0.71.0',undefined,true],
  ]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    for(const text of ['id="hausarbeit"','id="ocr-datenschutz"','jsDelivr','nach deiner Zustimmung','Sprachdaten',
      'Deutsch oder Englisch','nicht übertragen','CSL-JSON','Lernforschung.ris','Browser-Erweiterung laden','Quelle zitieren…']) {
      assert.equal(home.includes(text),enabled,text);
    }
    assert.equal(updates.includes('href="/#hausarbeit"'),enabled);
    assert.equal((updates.match(/id="neu"/g)??[]).length,1);
    const platform=[browser==='0.71.0'&&'Browser',windows==='0.71.0'&&'Windows'].filter(Boolean).join(' und ');
    assert.ok(updates.includes('Neu in Toolkit 0.71.0 für '+platform+'</h2>'));
  }
});

test('sample library is a local download of three distinct, complete RIS records',async()=>{
  const {portal,calls}=worker();
  const url='/assets/tools-portal/Lernforschung.ris';
  const file=await portal.fetch(request(url));
  assert.equal(file.status,200);
  assert.match(file.headers.get('content-disposition'),/attachment; filename="Lernforschung.ris"/);
  const records=(await file.text()).trim().split(/\r\n\r\n/);
  assert.equal(records.length,3);
  assert.equal(new Set(records.map(record=>record.match(/^DO  - (.+)$/m)[1])).size,3);
  for(const record of records) {
    for(const field of ['TY','AU','TI','PY','JO','VL','IS','SP','EP','DO','UR','ER']) assert.ok(record.includes(field+'  -'));
  }
  assert.equal((await portal.fetch(request(url,{method:'HEAD'}))).body,null);
  assert.deepEqual(calls,[]);
});

test('0.72 gallery follows the browser feed and keeps notes separate on staggered releases',async()=>{
  for (const [browser,windows,enabled] of [
    ['0.72.0','0.71.0',true],['0.71.0','0.72.0',false],['0.72.0','0.72.0',true],
    [undefined,'0.72.0',false],['0.72.0',undefined,true],
  ]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.equal(home.includes('id="animationen"'),enabled);
    assert.equal((home.match(/data-scene="/g)??[]).length,enabled?3:0);
    assert.equal(updates.includes('href="/#animationen"'),enabled);
    assert.equal((updates.match(/id="neu"/g)??[]).length,1);
    const platform=[browser==='0.72.0'&&'Browser',windows==='0.72.0'&&'Windows'].filter(Boolean).join(' und ');
    assert.ok(updates.includes('Neu in Toolkit 0.72.0 für '+platform+'</h2>'));
  }
});

test('gallery serves independent, script-free SVG posters and four-plane media locally',async()=>{
  const {portal,calls}=worker();
  for(const scene of ['abendfahrt','takt','lageplan']) {
    for(const suffix of ['','-ebenen']) {
      const url='/assets/tools-portal/galerie/'+scene+suffix+'.svg';
      const response=await portal.fetch(request(url));
      assert.equal(response.status,200);
      assert.match(response.headers.get('content-type'),/^image\/svg\+xml/);
      const artwork=await response.text();
      assert.ok(artwork.includes('viewBox="0 0 1200 '+(suffix?2700:675)+'"'));
      assert.doesNotMatch(artwork,/<script|<animate|<image|href=/i);
      assert.equal((await portal.fetch(request(url,{method:'HEAD'}))).body,null);
    }
  }
  assert.equal((await portal.fetch(request('/assets/tools-portal/galerie/unknown.svg'))).status,404);
  assert.deepEqual(calls,[]);
});

test('0.73 Flow and Forms follow browser availability independently of the Windows feed',async()=>{
  for (const [browser,windows,enabled] of [
    ['0.73.0','0.72.0',true],['0.72.0','0.73.0',false],['0.73.0','0.73.0',true],
    [undefined,'0.73.0',false],['0.73.0',undefined,true],
  ]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    for(const text of ['id="ablaeufe"','href="/toolkit/studio/#app=flow"','href="/toolkit/studio/#app=forms"','data-flow-lab hidden','<strong>Datenfluss','<strong>Rechte','<strong>Kosten'])
      assert.equal(home.includes(text),enabled,text);
    assert.equal((home.match(/data-enlarge hidden/g)??[]).length,11);
    assert.equal(updates.includes('href="/#ablaeufe"'),enabled);
    assert.equal((updates.match(/id="neu"/g)??[]).length,1);
    const platform=[browser==='0.73.0'&&'Browser',windows==='0.73.0'&&'Windows'].filter(Boolean).join(' und ');
    assert.ok(updates.includes('Neu in Toolkit 0.73.0 für '+platform+'</h2>'));
  }
});

test('0.74 team is local to the browser release and distinguishes account sessions',async()=>{
  for (const [browser,windows,enabled] of [
    ['0.74.0','0.73.0',true],['0.73.0','0.74.0',false],['0.74.0','0.74.0',true],
    [undefined,'0.74.0',false],['0.74.0',undefined,true],
  ]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    for(const text of ['id="team"','href="/toolkit/studio/#app=team"','data-team-read','href="/konto/?bereich=sicherheit#geraete"','Bereits verteilte Kopien bleiben erhalten'])
      assert.equal(home.includes(text),enabled,text);
    assert.equal(updates.includes('href="/#team"'),enabled);
    const platform=[browser==='0.74.0'&&'Browser',windows==='0.74.0'&&'Windows'].filter(Boolean).join(' und ');
    assert.ok(updates.includes('Neu in Toolkit 0.74.0 für '+platform+'</h2>'));
    const devices='<h2 id="devices-heading">Verbundene Geräte</h2>';
    const account=withToolsSite({fetch:input=>input.url.endsWith('/browser.json') ? Response.json({version:browser}) :
      new Response('<body>'+devices+'</body>',{headers:{'content-type':'text/html','cache-control':'private, no-store'}})},views);
    const response=await account.fetch(request('/konto/?bereich=sicherheit'));
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    const page=await response.text();
    assert.ok(page.includes(devices));
    assert.equal(page.includes('href="/#team"'),enabled);
    assert.equal((await (await account.fetch(request('/konto/',{method:'POST'}))).text()).includes('/#team'),false);
  }
});

test('finder and downloads explain storage and respect independent versions and capture metadata',async()=>{
  const browser='1.2.3',windows='1.1.9';
  const {portal}=worker({browser,windows});
  const home=await (await portal.fetch(request('/'))).text();
  const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
  for(const page of [home,updates]) {
    assert.match(page,/id="starthilfe"/);
    assert.match(page,/Browser-Downloads/);
    assert.match(page,/Word-Dokument/);
    assert.match(page,/href="\/toolkit\/studio\/#app=writer&amp;editor=1"/);
  }
  assert.ok(home.includes('Bildschirmaufnahmen · '+views.captureVersion));
  assert.ok(updates.includes('Toolkit '+browser+' für Browser'));
  assert.ok(updates.includes('Toolkit '+windows+' für Windows'));
  assert.ok(updates.includes('/v'+windows+'/Kulinna-Toolkit-'+windows+'-Setup-win-x64.exe'));
  assert.ok(updates.includes('/v'+browser+'/kulinna-toolkit.html'));
});

test('0.75 release and local storage help match the current channels',async()=>{
  for (const browser of ['0.74.0','0.75.0']) {
    const {portal}=worker({browser,windows:'0.75.0'});
    const page=await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.ok(page.includes('Neu in Toolkit 0.75.0 für '+(browser==='0.75.0'?'Browser und Windows':'Windows')));
    assert.equal(page.includes('Web Locks'),browser==='0.75.0');
    assert.match(page,/Speicher prüfen/);
  }
});

test('0.75.1 shows the setup repair at both downloads, gated on the Windows feed',async()=>{
  for (const windows of ['0.75.0','0.75.1']) {
    const {portal}=worker({browser:'0.75.1',windows});
    for (const path of ['/','/toolkit/updates/']) {
      const page=await (await portal.fetch(request(path))).text();
      assert.equal(page.includes('Toolkit schließt sich beim Start'), windows==='0.75.1');
      if(windows==='0.75.1'){
        assert.doesNotMatch(page,/nutze zuerst den Updatehinweis/);
        assert.match(page,/Kulinna-Toolkit-0\.75\.1-Setup-win-x64\.exe/);
      }
    }
  }
});

test('0.76 keeps Boards, Notes and Flow while hiding Forms and Team by browser version',async()=>{
  for (const [browser,windows,legacy] of [['0.76.0','0.75.1',false],['0.75.1','0.76.0',true],['0.76.0','0.76.0',false]]) {
    const {portal}=worker({browser,windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    for(const text of ['#app=forms','#app=team','id="team"','data-preview-project="forms"','Forms','data-team-read']) assert.equal(home.includes(text),legacy,text);
    for(const text of ['#app=boards','#app=notes','#app=flow','id="starthilfe"']) assert.ok(home.includes(text),text);
    assert.ok(updates.includes('Neu in Toolkit 0.76.0'));
    assert.ok(updates.includes('Boards, Notes und Flow'));
    assert.doesNotMatch(updates,/#team|#app=forms/);
  }
});

test('0.83 exposes real planning screenshots and keeps direct workspace links', async () => {
  const portal = withToolsSite({fetch:()=>Response.json({version:'0.83.0'})}, {...views,captureVersion:'0.83.0'});
  const html = await (await portal.fetch(request('/'))).text();
  assert.equal(html.match(/data-image=/g).length,14);
  for (const app of ['boards','notes','flow']) {
    assert.ok(html.includes('data-image="/assets/tools-portal/apps/'+app+'.webp?v=new-assets"'));
    assert.ok(html.includes('href="/toolkit/studio/#app='+app+'"'));
  }
  assert.match(await (await portal.fetch(request('/toolkit/updates/'))).text(),/Liquid Glass/);
});

test('0.84 offers the named installer for Windows and explains autosave destinations',async()=>{
  const {portal}=worker({browser:'0.84.0',windows:'0.84.0'});
  for(const path of ['/','/toolkit/updates/']){
    const html=await (await portal.fetch(request(path))).text();
    assert.match(html,/v0\.84\.0\/Kulinna%20Toolkit%20Setup\.exe/);
    assert.match(html,/download="Kulinna Toolkit Setup.exe"/);
    assert.match(html,/Downloads und Exporte bleiben separate Kopien/);
  }
  const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
  assert.match(updates,/inkrementelle Update aktualisiert die Oberfläche/);
});

test('0.85 groups six examples below the preview and describes Windows only when available',async()=>{
  for (const windows of ['0.84.0','0.85.0']) {
    const {portal}=worker({browser:'0.85.0',windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    for (const page of [home,updates]) {
      assert.ok(page.includes('v'+windows+'/Kulinna%20Toolkit%20Setup.exe'));
      assert.ok(page.includes('download="Kulinna Toolkit Setup.exe"'));
    }
    assert.equal(home.match(/<details class="portal-lesson" id="beispiel-[a-z]+">/g).length,6);
    assert.ok(home.indexOf('id="werkzeuge"') < home.indexOf('id="vorschau"'));
    assert.ok(home.indexOf('id="vorschau"') < home.indexOf('id="lessons-title"'));
    assert.match(updates,/Laufende Animationen spielen weiter/);
    assert.equal(updates.includes('SQLite-Index'),windows==='0.85.0');
  }
});

test('0.89 exposes unique help links and preserves previous setup downloads',async()=>{
  for (const windows of ['0.88.0','0.89.0']) {
    const {portal}=worker({browser:'0.89.0',windows});
    const home=await (await portal.fetch(request('/'))).text();
    const updates=await (await portal.fetch(request('/toolkit/updates/'))).text();
    assert.ok(home.includes('v'+windows+'/Kulinna%20Toolkit%20Setup.exe'));
    assert.equal(new Set([...home.matchAll(/id="beispiel-([a-z]+)"/g)].map(x=>x[1])).size,6);
    assert.ok(home.includes('id="help-query89"') && home.includes('id="geraetewechsel"'));
    assert.match(updates,/Beim Gerätewechsel/);
  }
});

test('Toolkit sections have independent routes, canonical addresses and safe fallbacks', async () => {
  for (const version of ['0.107.0',null]) {
    const {portal}=worker({browser:version,windows:'0.107.0'});
    for (const [name,marker] of [['apps','werkzeuge'],['rundgang','chapters'],['beispiele','entdecken'],['hilfe','hilfe']]) {
      const path='/toolkit/'+name+'/';
      const response=await portal.fetch(request(path));
      assert.equal(response.status,200);
      const html=await response.text();
      assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'));
      assert.ok(html.includes('id="'+marker+'"'));
      assert.equal((html.match(/aria-current="page"/g)??[]).length,1);
      assert.ok(!html.includes('class="portal-hero"'));
      const redirect=await portal.fetch(request(path.slice(0,-1)+'?ref=test'));
      assert.equal(redirect.status,308);
      assert.equal(redirect.headers.get('location'),origin+path+'?ref=test');
      const head=await portal.fetch(request(path,{method:'HEAD'}));
      assert.equal(head.status,200);
      assert.equal(await head.text(),'');
      assert.equal((await portal.fetch(request(path,{method:'POST'}))).status,218);
    }
    assert.equal((await portal.fetch(request('/toolkit/apps/unknown/'))).status,218);
  }
});
