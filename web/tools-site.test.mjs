import test from 'node:test';
import assert from 'node:assert/strict';
import { withToolsSite } from './tools-site.mjs';

const origin = 'https://tools.kulinna.art';
const views = { css: ':root{}', motion: '/* test */', previewBase64: 'V0VCUA==' };
const request = (path, options) => new Request(origin + path, options);

function worker(versions = { browser: '0.49.1', windows: '0.49.0' }) {
  const calls = [];
  const legacy = { fetch(input) {
    const url = new URL(input.url);
    calls.push(url.pathname);
    if (url.pathname === '/toolkit/updates/browser.json') return Response.json({ version: versions.browser });
    if (url.pathname === '/toolkit/updates/windows.json') return Response.json({ version: versions.windows });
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
  assert.match(html, /Toolkit im Browser öffnen 0\.49\.1/);
  assert.match(html, /Windows-Setup 0\.49\.0/);
  const downloads = await portal.fetch(request('/toolkit/updates/'));
  const detail = await downloads.text();
  assert.equal(downloads.status, 200);
  assert.match(detail, /v0\.49\.0\/Kulinna-Toolkit-0\.49\.0-Setup-win-x64.exe/);
  assert.match(detail, /v0\.49\.1\/kulinna-toolkit\.html/);
  assert.equal(calls.length, 4);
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

test('interactive previews ship live code and gated login never targets the legacy password form', async () => {
  const { portal: upstream } = worker();
  const viewsWithPreview = { ...views, preview: 'export const demo = true;' };
  const enabled = withToolsSite(upstream, viewsWithPreview, { accountPreviewState: () => 'sign-in' });
  const html = await (await enabled.fetch(request('/'))).text();
  assert.match(html, /data-portal-preview/);
  assert.match(html, /aria-controls="demo-colors"/);
  assert.match(html, /<form method="post" action="\/login">/);
  assert.match(html, /name="username" required autocomplete="username"/);
  assert.match(html, /name="password" required autocomplete="current-password"/);
  assert.match(html, /name="next" value="\/konto\/"/);
  const module = await enabled.fetch(request('/assets/tools-portal/preview.mjs'));
  assert.match(module.headers.get('content-type'), /javascript/);
  assert.equal(await module.text(), viewsWithPreview.preview);
  for (const accountPreviewState of [() => 'signed-in', () => 'unavailable', async () => { throw new Error('D1 unavailable'); }]) {
    const guarded = withToolsSite(upstream, viewsWithPreview, { accountPreviewState });
    const home = await guarded.fetch(request('/'));
    assert.equal(home.status, 200);
    const markup = await home.text();
    assert.match(markup, /href="\/konto\/"/);
    assert.doesNotMatch(markup, /name="password"/);
  }
});
