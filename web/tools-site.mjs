const canonical = 'https://tools.kulinna.art';
const updateRoot = '/toolkit/updates/';
const assetRoot = '/assets/tools-portal/';
const productIcon = {
  browser: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-14-2h.01"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  account: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  external: '<path d="M13 5h6v6m0-6-8 8m5 1v5H5V8h5"/>',
  file: '<path d="M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6"/>',
  colors: '<path d="M12 20a8 8 0 1 1 8-8 2.5 2.5 0 0 1-2.5 2.5H16a1.5 1.5 0 0 0 0 3 2 2 0 0 1-2 2.5zM7 11h.01m3-4h.01m5 0h.01m3 4h.01"/>',
  type: '<path d="M4 18 10 5l6 13M6 14h8m3-5h4m-2 0v9"/>',
  write: '<path d="M5 19l3.5-.75L20 6.75 17.25 4 5.75 15.5 5 19zm10-12.5 2.75 2.75"/>',
  enter: '<path d="M10 17l5-5-5-5m5 5H3m10-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M9 3v18m6-18v18M3 9h18m-18 6h18"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${productIcon[name]}</svg>`;
}

function link(href, label, symbol, kind = 'quiet', extra = '') {
  return `<a class="portal-link portal-link--${kind}" data-cursor-link href="${href}"${extra}>${icon(symbol)}<span>${label}</span></a>`;
}

const titles = {
  home: ['Kulinna Tools', 'Kulinna Toolkit im Browser oder unter Windows nutzen. Entdecke Colors, Typostudio und Rasterstudio.'],
  updates: ['Downloads · Kulinna Tools', 'Aktuelle Kulinna-Toolkit-Version für Windows und als eigenständige HTML-Datei herunterladen.'],
};

function page(request, key, content, status = 200, accountLink = null) {
  const [title, description] = titles[key];
  const aboveFold = key === 'home' ? ' aria-current="page"' : '';
  const downloads = key === 'updates' ? ' aria-current="page"' : '';
  const html = `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}${key === 'home' ? '/' : updateRoot}">
  <title>${title}</title>
  <link rel="stylesheet" href="${assetRoot}portal.css">
  <script type="module" src="${assetRoot}motion.mjs"></script>
  ${key === 'home' ? `<script type="module" src="${assetRoot}preview.mjs"></script>` : ''}
</head>
<body>
  <a class="portal-skip" href="#content">Zum Inhalt</a>
  <header class="portal-header">
    <div class="portal-width portal-topbar">
      <a class="portal-brand" href="/"${aboveFold}>kulinna<span>.art</span></a>
      <nav aria-label="Hauptnavigation">
        ${link(updateRoot, 'Downloads', 'download', 'nav', downloads)}
        ${key === 'home' ? link('#vorschau', 'Ausprobieren', 'write', 'nav', ' data-portal-demo-nav') : ''}
        ${link(accountLink ?? '/konto/', accountLink ? 'Anmelden' : 'Konto', 'account', 'nav')}
      </nav>
    </div>
  </header>
  <main class="portal-width" id="content" tabindex="-1">${content}</main>
  <footer class="portal-width portal-footer">
    <a href="https://kulinna.art">kulinna<span>.art</span> ${icon('external')}</a>
    <a href="${updateRoot}"${downloads}>Toolkit-Downloads</a>
  </footer>
</body>
</html>`;
  return result(request, html, 'text/html; charset=utf-8', status, 'no-store');
}

function result(request, body, type, status = 200, cache = 'public, max-age=3600') {
  return new Response(request.method === 'HEAD' ? null : body, {
    status,
    headers: {
      'content-type': type,
      'cache-control': cache,
      'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
      'referrer-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    },
  });
}

function toolkitAsset(version, name) {
  return `${updateRoot}v${version}/${name}`;
}

function launchLink(version, long = false) {
  const text = long ? 'Toolkit im Browser öffnen' : 'Im Browser öffnen';
  return link('/toolkit/studio/', text + (version ? ' ' + version : ''), 'browser', 'primary');
}

function windowsLink(version, kind = 'secondary') {
  return link(toolkitAsset(version, `Kulinna-Toolkit-${version}-Setup-win-x64.exe`), 'Windows-Setup ' + version, 'download', kind);
}

function previewPanel(id, content, options = '') {
  return `<div class="portal-demo-panel" id="demo-${id}" data-demo-panel="${id}" role="tabpanel" aria-labelledby="tab-${id}"${options}>${content}</div>`;
}

function productPreview() {
  const tabs = [['write', 'Write'], ['colors', 'Colors'], ['type', 'Typostudio'], ['grid', 'Rasterstudio']];
  return `<section class="portal-product" id="vorschau" aria-label="Interaktive Werkzeugvorschau">
    <div class="portal-demo" data-portal-preview hidden>
      <div class="portal-demo-tabs" role="tablist" aria-label="Werkzeug auswählen">
        ${tabs.map(([id, name], index) => `<button id="tab-${id}" type="button" role="tab" data-demo-tab="${id}"
          aria-controls="demo-${id}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" title="${name}">${icon(id)}<span>${name}</span></button>`).join('')}
      </div>
      ${previewPanel('write', `
        <div class="portal-demo-controls" aria-label="Absatzformat">
          <button type="button" class="portal-demo-bold" aria-pressed="false" aria-label="Absatz fett formatieren" title="Fett">B</button>
          <button type="button" class="portal-demo-italic" aria-pressed="false" aria-label="Absatz kursiv formatieren" title="Kursiv">I</button>
          <label>Schriftfarbe <input id="demo-write-ink" type="color" value="#0f1728"></label>
          <button type="button" class="portal-demo-reset">Zurücksetzen</button>
        </div>
        <div class="portal-demo-document">
          <h2 tabindex="0" role="textbox" aria-label="Beispieltitel" contenteditable="plaintext-only">Ein freier Nachmittag</h2>
          <p tabindex="0" role="textbox" aria-label="Beispielabsatz" aria-multiline="true" contenteditable="plaintext-only">Ein paar Zeilen reichen für den Anfang. Was möchtest du festhalten?</p>
        </div>`)}
      ${previewPanel('colors', `
        <div class="portal-demo-controls"><label>Grundfarbe <input id="demo-colors-base" type="color" value="#a80052"></label></div>
        <div class="portal-demo-swatches">
          ${['#A80052', '#52A800', '#0052A8'].map(color => `<span><i></i><output>${color}</output></span>`).join('')}
        </div>`, ' hidden')}
      ${previewPanel('type', `
        <div class="portal-demo-controls"><label for="demo-base-size">Grundgröße <output for="demo-base-size">16 px</output></label>
          <input id="demo-base-size" type="range" min="12" max="22" value="16"></div>
        <div class="portal-demo-scale"><p>Ein klarer Titel</p><p>Eine kurze Einführung</p><p>So beginnt der erste Absatz.</p></div>`, ' hidden')}
      ${previewPanel('grid', `
        <div class="portal-demo-controls"><label for="demo-columns">Spalten <output for="demo-columns">4</output></label>
          <input id="demo-columns" type="range" min="2" max="8" value="4"></div>
        <div class="portal-demo-grid" role="img" aria-label="Vier Spalten im Raster"></div>`, ' hidden')}
    </div>
    <noscript><img src="${assetRoot}write.webp" width="1152" height="758" alt="Write im Kulinna Toolkit mit einem Dokument und der Formatierungsleiste im dunklen Modus"></noscript>
  </section>`;
}

function accountPreview(state) {
  if (state !== 'sign-in') return '';
  return `<section class="portal-login" id="anmelden" aria-labelledby="portal-login-title">
    <h2 id="portal-login-title">Anmelden</h2>
    <form method="post" action="/login">
      <input type="hidden" name="next" value="/konto/">
      <label>Nutzername <input type="text" name="username" required autocomplete="username" maxlength="40" autocapitalize="off" spellcheck="false"></label>
      <label>Passwort <input type="password" name="password" required autocomplete="current-password" maxlength="160"></label>
      <button type="submit" class="portal-link portal-link--primary" data-cursor-link>${icon('enter')}<span>Anmelden</span></button>
    </form>
  </section>`;
}

function portalHome(request, { browser, windows }, accountState) {
  const tools = [
    ['/colors/', 'Colors', 'Farbharmonien entwickeln und Kontraste prüfen.', 'colors'],
    ['/studio/type.html', 'Typostudio', 'Schriftgrößen und Zeilenabstände im Satzbild vergleichen.', 'type'],
    ['/studio/grid.html', 'Rasterstudio', 'Spalten, Stege und Ränder für das Layout abstimmen.', 'grid'],
  ];
  return page(request, 'home', `
  <section class="portal-hero" aria-labelledby="toolkit-title">
    <div class="portal-hero-copy">
      <h1 id="toolkit-title">Kulinna <em>Toolkit</em></h1>
      <p>Schreibe, präsentiere und verwalte deine Dokumente in einem gemeinsamen Arbeitsbereich.</p>
      <div class="portal-actions">
        ${launchLink(browser, true)}
        ${windows ? windowsLink(windows) : link(updateRoot, 'Downloads', 'download')}
      </div>
    </div>
    ${productPreview()}
  </section>
  <div class="portal-product-directory${accountState === 'sign-in' ? ' portal-product-directory--with-account' : ''}">
  <section class="portal-tools" aria-labelledby="artistic-title">
    <h2 id="artistic-title">Kulinna Artistic Tools</h2>
    <ul class="portal-tool-list">
      ${tools.map(([href, name, description, symbol]) => `<li><a href="${href}" data-cursor-link>
        <span class="portal-tool-icon">${icon(symbol)}</span>
        <span class="portal-tool-copy"><strong>${name}</strong><span>${description}</span></span>${icon('arrow')}
      </a></li>`).join('')}
    </ul>
  </section>
  ${accountPreview(accountState)}
  </div>`, 200, accountState === 'sign-in' ? '#anmelden' : null);
}

function portalUpdates(request, { browser, windows }) {
  const entries = [
    windows && `<li><div><h2>Windows</h2><p>Setup für Windows mit x64-Prozessor</p></div>${windowsLink(windows, 'primary')}</li>`,
    browser && `<li><div><h2>Browser</h2><p>Direkt starten oder die HTML-Datei zum lokalen Öffnen speichern.</p></div>
      <div class="portal-actions">${launchLink(browser)}${link(toolkitAsset(browser, 'kulinna-toolkit.html'), 'HTML-Datei ' + browser, 'file', 'secondary', ' download')}</div></li>`,
  ].filter(Boolean);
  return page(request, 'updates', `<section class="portal-downloads">
    <h1>Kulinna Toolkit</h1>
    ${entries.length ? `<ul class="portal-release-list">${entries.join('')}</ul>` : '<p role="status">Die Downloads sind gerade nicht erreichbar.</p>'}
  </section>`, entries.length ? 200 : 503);
}

function portalAsset(request, path, assets) {
  if (path === assetRoot + 'portal.css') return result(request, assets.css, 'text/css; charset=utf-8');
  const scripts = { 'motion.mjs': assets.motion, 'preview.mjs': assets.preview, 'color-math.mjs': assets.colors, 'values.mjs': assets.studio };
  const script = path.slice(assetRoot.length);
  if (Object.hasOwn(scripts, script)) return result(request, scripts[script], 'text/javascript; charset=utf-8');
  if (path === assetRoot + 'write.webp') {
    const bytes = Uint8Array.from(atob(assets.previewBase64), char => char.charCodeAt(0));
    return result(request, bytes, 'image/webp');
  }
  return result(request, null, 'text/plain; charset=utf-8', 404);
}

async function currentVersion(loadRelease, env, name) {
  try {
    const response = await loadRelease(new Request(canonical + updateRoot + name + '.json'), env);
    if (!response.ok) return null;
    const { version } = await response.json();
    return typeof version === 'string' && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version) ? version : null;
  } catch {
    return null;
  }
}

function websiteSubpage(path) {
  return /^\/(?:login|konto(?:\/|$)|artistic-tools(?:\/|$)|colors(?:\/|$)|studio(?:\/|$)|toolkit\/(?:einstellungen|verbinden))/.test(path);
}

async function addVersionNote(response, env, loadRelease) {
  if (!response.body || !response.headers.get('content-type')?.startsWith('text/html')) return response;
  const version = await currentVersion(loadRelease, env, 'browser');
  if (!version) return response;
  const html = await response.text();
  let marked = html;
  if (!html.includes('toolkit-subpage-release')) {
    const link = `<a href="${updateRoot}" class="toolkit-subpage-release">Toolkit ${version}</a>`;
    marked = html.includes('</footer>') ? html.replace('</footer>', ` <span aria-hidden="true">·</span> ${link}</footer>`) :
      html.replace('</body>', `<footer style="width:min(94rem,92%);margin:0 auto 1.25rem;font-size:.85rem">${link}</footer></body>`);
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(marked, { status: response.status, headers });
}

export function withToolsSite(base, assets, {
  loadRelease = (request, env) => base.fetch(request, env),
  accountPreviewState = () => 'unavailable',
} = {}) {
  return { async fetch(request, env, ctx) {
    const { pathname, search } = new URL(request.url);
    const read = request.method === 'GET' || request.method === 'HEAD';
    if (read && pathname.startsWith(assetRoot)) return portalAsset(request, pathname, assets);
    if (read && pathname === updateRoot.slice(0, -1)) return Response.redirect(canonical + updateRoot + search, 308);
    const home = pathname === '/' || pathname === '/index.html';
    if (!read || (!home && pathname !== updateRoot)) {
      const response = await base.fetch(request, env, ctx);
      return request.method === 'GET' && websiteSubpage(pathname) ? addVersionNote(response, env, loadRelease) : response;
    }
    const [browser, windows, accountState] = await Promise.all([
      currentVersion(loadRelease, env, 'browser'),
      currentVersion(loadRelease, env, 'windows'),
      home ? Promise.resolve().then(() => accountPreviewState(request, env)).catch(() => 'unavailable') : 'unavailable',
    ]);
    return home ? portalHome(request, { browser, windows }, accountState) : portalUpdates(request, { browser, windows });
  } };
}
