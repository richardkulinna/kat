import { portalApps, planningCaptures } from './portal-apps.mjs';

const canonical = 'https://tools.kulinna.art';
const updateRoot = '/toolkit/updates/';
const assetRoot = '/assets/tools-portal/';
const previewRoot = '/toolkit/vorschau/';
const releaseVersion = /^(\d{1,5}\.\d{1,5}\.\d{1,5})$/;
// Lucide icons from Toolkit. https://lucide.dev/license
const productIcon = {
  "comment": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"chat\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"message-square\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\" /></g></svg>",
  "play": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"play\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"play\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" /></g></svg>",
  "pause": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"pause\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"pause\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\" /><rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\" /></g></svg>",
  "rewind": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"skip-back\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"skip-back\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z\" /><path d=\"M3 20V4\" /></g></svg>",
  "team": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"group\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"users\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /><circle cx=\"9\" cy=\"7\" r=\"4\" /></g></svg>",
  "flow": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"network\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"network\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"16\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\" /><rect x=\"2\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\" /><rect x=\"9\" y=\"2\" width=\"6\" height=\"6\" rx=\"1\" /><path d=\"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3\" /><path d=\"M12 12V8\" /></g></svg>",
  "forms": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"list\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"list\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5h.01\" /><path d=\"M3 12h.01\" /><path d=\"M3 19h.01\" /><path d=\"M8 5h13\" /><path d=\"M8 12h13\" /><path d=\"M8 19h13\" /></g></svg>",
  "boards": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"grid\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"grid-2x2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v18\" /><path d=\"M3 12h18\" /><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /></g></svg>",
  "notes": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"file\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"file\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /></g></svg>",
  "add": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"plus\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"plus\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\" /><path d=\"M12 5v14\" /></g></svg>",
  "search": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"search\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"search\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m21 21-4.34-4.34\" /><circle cx=\"11\" cy=\"11\" r=\"8\" /></g></svg>",
  "clear": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"close\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"x\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6 6 18\" /><path d=\"m6 6 12 12\" /></g></svg>",
  "browser": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"globe\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"globe\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /><path d=\"M2 12h20\" /></g></svg>",
  "download": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"download\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"download\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 15V3\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /><path d=\"m7 10 5 5 5-5\" /></g></svg>",
  "account": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"user\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"user\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /><circle cx=\"12\" cy=\"7\" r=\"4\" /></g></svg>",
  "arrow": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"arrow-right\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"arrow-right\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\" /><path d=\"m12 5 7 7-7 7\" /></g></svg>",
  "previous": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"chevron-left\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"chevron-left\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 18-6-6 6-6\" /></g></svg>",
  "next": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"chevron-right\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"chevron-right\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m9 18 6-6-6-6\" /></g></svg>",
  "expand": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"expand\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"expand\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 15 6 6\" /><path d=\"m15 9 6-6\" /><path d=\"M21 16v5h-5\" /><path d=\"M21 8V3h-5\" /><path d=\"M3 16v5h5\" /><path d=\"m3 21 6-6\" /><path d=\"M3 8V3h5\" /><path d=\"M9 9 3 3\" /></g></svg>",
  "shrink": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"collapse\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"minimize\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 3v3a2 2 0 0 1-2 2H3\" /><path d=\"M21 8h-3a2 2 0 0 1-2-2V3\" /><path d=\"M3 16h3a2 2 0 0 1 2 2v3\" /><path d=\"M16 21v-3a2 2 0 0 1 2-2h3\" /></g></svg>",
  "external": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"external-link\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"external-link\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 3h6v6\" /><path d=\"M10 14 21 3\" /><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\" /></g></svg>",
  "file": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"file\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"file\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /></g></svg>",
  "colors": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"brush\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"brush\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m11 10 3 3\" /><path d=\"M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z\" /><path d=\"M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031\" /></g></svg>",
  "type": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"type\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"type\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4v16\" /><path d=\"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2\" /><path d=\"M9 20h6\" /></g></svg>",
  "write": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"edit\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"edit\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\" /><path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\" /></g></svg>",
  "enter": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"login\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"log-in\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m10 17 5-5-5-5\" /><path d=\"M15 12H3\" /><path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\" /></g></svg>",
  "grid": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"grid\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"grid-2x2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v18\" /><path d=\"M3 12h18\" /><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /></g></svg>",
  "reset": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"reset\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"rotate-ccw\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /><path d=\"M3 3v5h5\" /></g></svg>",
  "sun": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"sun\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"sun\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4\" /><path d=\"M12 2v2\" /><path d=\"M12 20v2\" /><path d=\"m4.93 4.93 1.41 1.41\" /><path d=\"m17.66 17.66 1.41 1.41\" /><path d=\"M2 12h2\" /><path d=\"M20 12h2\" /><path d=\"m6.34 17.66-1.41 1.41\" /><path d=\"m19.07 4.93-1.41 1.41\" /></g></svg>",
  "moon": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"moon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"moon\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" /></g></svg>",
  "print": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"print\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"printer\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\" /><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\" /><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\" /></g></svg>",
  "minus": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"minus\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"minus\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\" /></g></svg>",
  "check": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"check\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"check\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 6 9 17l-5-5\" /></g></svg>",
  "eye-off": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"eye-off\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"eye-off\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\" /><path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" /><path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" /><path d=\"m2 2 20 20\" /></g></svg>",
  "eye": "<svg aria-hidden=\"true\" focusable=\"false\" data-action105=\"eye\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><g data-classic105=\"eye\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" /><circle cx=\"12\" cy=\"12\" r=\"3\" /></g></svg>"
};

function icon(name) {
  return productIcon[name];
}

function link(href, label, symbol, kind = 'quiet', extra = '') {
  return `<a class="portal-link portal-link--${kind}" data-cursor-link href="${href}"${extra}>${icon(symbol)}<span>${label}</span></a>`;
}

const navigation = [
  ['apps', '/toolkit/apps/', 'Apps', 'grid'],
  ['tour', '/toolkit/rundgang/', 'Rundgang', 'arrow'],
  ['examples', '/toolkit/beispiele/', 'Beispiele', 'play'],
  ['help', '/toolkit/hilfe/', 'Hilfe', 'search'],
  ['updates', updateRoot, 'Downloads', 'download']
];
const paths = new Map(navigation.map(([key,path])=>[key,path]));

const titles = {
  apps: ['Apps · Kulinna Toolkit', 'Finde die passende App für deine Aufgabe und probiere sie direkt im Browser aus.'],
  tour: ['Rundgang · Kulinna Toolkit', 'Entdecke Write, Present, Data und References. Probiere verknüpfte Diagramme und eigene Designs aus.'],
  examples: ['Beispiele · Kulinna Toolkit', 'Erstelle ein Dokument, gestalte eine Einladung oder animiere deine erste Folie mit den Beispielen aus Toolkit.'],
  help: ['Hilfe · Kulinna Toolkit', 'Antworten zu Dateien, Backups, Gerätewechsel, Updates und Bedienung von Toolkit.'],
  home: ['Kulinna Toolkit – für Windows und im Browser', 'Texte, Präsentationen, Tabellen und PDFs an einem Ort bearbeiten. Entdecke Kulinna Toolkit für Windows und den Browser.'],
  updates: ['Downloads · Kulinna Toolkit', 'Aktuelle Kulinna-Toolkit-Version für Windows und als eigenständige HTML-Datei herunterladen.'],
};

const coverSizes = '(max-width: 850px) 90vw, min(66vw, 935px)';

function page(request, key, content, assetRevision, status = 200) {
  const [title, description] = titles[key];
  const staticQuery = assetRevision ? '?v=' + assetRevision : '';
  const aboveFold = key === 'home' ? ' aria-current="page"' : '';
  const html = `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}${paths.get(key) ?? '/'}">
  <title>${title}</title>
  <link rel="icon" type="image/svg+xml" href="${assetRoot}toolkit-logo.svg">
  ${key === 'home' ? `<link rel="preload" as="image" imagesrcset="${previewSet('present',assetRevision)}" imagesizes="${coverSizes}" fetchpriority="high">` : ''}
  <link rel="preload" href="${assetRoot}brand800.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${assetRoot}portal.css${staticQuery}">
  <script type="module" src="${assetRoot}motion.mjs${staticQuery}"></script>
</head>
<body>
  <a class="portal-skip" href="#content">Zum Inhalt</a>
  <header class="portal-header">
    <div class="portal-width portal-topbar">
      <a class="portal-brand" href="/"${aboveFold}>Kulinna Toolkit</a>
      <button type="button" class="showcase-menu" aria-label="Menü öffnen" aria-controls="site-nav" aria-expanded="false" hidden><i></i><i></i></button>
      <nav id="site-nav" aria-label="Hauptnavigation">
        ${navigation.map(([id,path,label,symbol])=>link(path,label,symbol,'nav',key===id ? ' aria-current="page"' : '')).join('')}
        ${link('/konto/', 'Konto', 'account', 'nav')}
      </nav>
    </div>
  </header>
  <main class="portal-width${key==='updates' ? '' : key==='home' ? ' showcase-home' : ' showcase-home section-page section-'+key}" id="content" tabindex="-1">${content}</main>
  <footer class="portal-width portal-footer">
    <nav aria-label="Toolkit">${navigation.map(([,path,label])=>`<a href="${path}">${label}</a>`).join('')}</nav>
    <a href="https://kulinna.art"><span class="portal-domain">kulinna<span>.art</span></span>${icon('external')}</a>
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

function launchLink() {
  return link('/toolkit/studio/', 'Im Browser öffnen', 'browser', 'launch');
}

// The portal HTML is no-store. Resolve the platform before first paint,
// including on mobile and when JavaScript is unavailable. Leave the installer
// reachable for clients that don't disclose any platform.
function windowsLink(request, version, kind = 'secondary') {
  const hint = request.headers.get('sec-ch-ua-platform')?.replaceAll('"','').trim();
  const agent = request.headers.get('user-agent') || '';
  const unsupported = /Android|iPhone|iPad|iPod|Macintosh|Mac OS|Linux|CrOS|BSD|Ubuntu|X11|Windows Phone|Windows Mobile/i.test(agent)
    || (!/Windows NT/i.test(agent) && hint && !/^(?:Windows|Unknown)$/i.test(hint));
  if (unsupported) {
    return `<a class="portal-link portal-link--${kind}" role="link" aria-disabled="true" lang="en" title="The desktop app is only available for Windows.">${icon('download')}<span>Download unavailable</span></a>`;
  }
  const label = 'Windows App';
  const context = ` title="Windows-Setup ${version}"`;
  if(installerFacts.has(version) || ['0.84.0','0.85.0','0.86.0','0.87.0','0.88.0','0.89.0','0.89.1','0.90.0','0.91.0','0.92.0','0.93.0','0.94.0','0.95.0','0.96.0','0.97.0','0.98.0'].includes(version)) {
    return link(toolkitAsset(version,'Kulinna%20Toolkit%20Setup.exe'), label, 'download', kind,
      ' download="Kulinna Toolkit Setup.exe"' + context);
  }
  return link(toolkitAsset(version, `Kulinna-Toolkit-${version}-Setup-win-x64.exe`), label, 'download', kind, context);
}

function supportsToolkitPreview(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major, minor] = version.split('.').map(Number);
  return major > 0 || minor >= 53;
}

function supportsOriginalPreview(version) {
  const [major, minor] = version.split('.').map(Number);
  return major > 0 || minor >= 55;
}

function supportsGallery(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 72;
}

// Each original illustration has four transparent planes. The static cover uses
// the same artwork as the player, with no external fonts, scripts or images.
const galleryScenes = {
  abendfahrt: {
    title:'Abendfahrt', app:'Motion', area:'motion', technique:'Parallaxe',
    description:'Ein Segelboot kreuzt vor der Küste. Die nahen Felsen bewegen sich schneller als die Berge am Horizont.',
    artwork:()=>[
      `<rect width="1200" height="675" fill="#ffbc82"/>
       <circle cx="850" cy="248" r="152" fill="#fff3c7"/>
       <path fill="#ed845a" d="M0 278 170 187 238 206 410 139 566 251 685 238 845 288 1043 174 1200 240V450H0Z"/>
       <path fill="#3e777a" d="M0 195 173 266 285 244 444 316 535 301 681 365 945 334 1136 225 1200 247V450H0Z"/>
       <rect y="380" width="1200" height="295" fill="#128080"/>
       <path stroke="#ffdfa1" stroke-width="6" stroke-linecap="round" d="M738 393h224m-190 20h161m-204 24h129m-51 26h119m-138 31h58m-4 36h71"/>
       <g fill="#132f40"><text x="66" y="97" font-family="Georgia,serif" font-size="82">Abendfahrt</text>
       <text x="71" y="137" font-size="20" letter-spacing="6">FJORD  /  20.48 UHR</text></g>`,
      `<path fill="#1b515f" d="M0 261 117 285 208 325 279 339 469 416H0ZM1200 247 1134 270 1097 314 1028 331 945 393H1200Z"/>
       <path fill="none" stroke="#173540" stroke-linecap="round" stroke-width="4" d="M613 92q14 -3 25 11q6 -15 23 -18M703 137q12 -1 19 9q6 -13 18 -15"/>`,
      `<path fill="#fff4d1" d="M415 262 415 462 302 462Z"/>
       <path fill="#ff633b" d="M427 305 516 461 427 461Z"/>
       <path fill="#102f43" d="M279 474H535L503 503H315Z"/>
       <path stroke="#102f43" stroke-width="5" d="M421 255v222"/>
       <path fill="#e43725" d="M420 255h-52l52 24Z"/>
       <path fill="none" stroke="#7edac7" stroke-width="5" d="M226 511h244m-283 10h117m35 11h81"/>`,
      `<path fill="#102f43" d="M0 466 103 502 146 570 274 575 365 631 501 675H0ZM1200 427 1091 502 1052 559 950 570 920 601 784 647 711 675H1200Z"/>
       <path fill="#ffb267" d="M0 466 103 502 146 570 129 563 96 509ZM1200 427 1091 502 1052 559 1112 507Z"/>`,
    ],
  },
  takt: {
    title:'Takt', app:'Motion', area:'motion', technique:'Rhythmus',
    description:'Zwei Kränze drehen sich gegenläufig. Der Schriftzug setzt mit jedem Schlag einen neuen Akzent.',
    artwork:()=>[
      `<rect width="1200" height="675" fill="#171943"/>
       <text x="58" y="76" font-size="23" letter-spacing="6" fill="#f3f0d7">STUDIO  /  120 BPM</text>
       <path stroke="#f3f0d7" stroke-width="3" d="M73 582v44m-22-22h44m1032-555v44m-22-22h44"/>`,
      '<g fill="#ff614f">'+Array.from({length:24},(_,i)=>`<rect x="577" y="34" width="46" height="${i%3===0?125:72}" rx="23" transform="rotate(${i*15} 600 338)"/>`).join('')+'</g>',
      '<g stroke="#c7fd59" stroke-width="13" stroke-linecap="round">'+Array.from({length:36},(_,i)=>`<path d="M600 132v${i%4===0?52:24}" transform="rotate(${i*10} 600 338)"/>`).join('')+'</g>',
      `<text x="600" y="395" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="160" fill="#fff5df" stroke="#171943" stroke-width="14" paint-order="stroke">TAKT</text>`,
    ],
  },
  lageplan: {
    title:'Lageplan', app:'Present', area:'slides', technique:'Räumlicher Zoom',
    description:'Die Folie führt vom Stadtteil bis zur Bühne am Fluss. Der Ortsname bleibt beim Zoomen lesbar.',
    artwork:()=>[
      `<rect width="1200" height="675" fill="#eae1c9"/>
       <g transform="rotate(-16 600 338)">${Array.from({length:70},(_,i)=>`<rect x="${(i%10)*150-130}" y="${Math.floor(i/10)*130-110}" width="129" height="108" rx="8" fill="${i%7===0?'#99b992':'#d1bda7'}"/>`).join('')}</g>
       <path fill="none" stroke="#568fa7" stroke-width="130" d="M-50 150Q320 666 703 466T1260 248"/>
       <path fill="none" stroke="#f9f4e3" stroke-width="31" d="M0 552 1200 72M320 0 515 675M965 0 717 675"/>
       <path fill="#355b49" d="M667 207 790 162 849 299 714 347Z"/>`,
      `<path d="M204 453 423 365 389 254 645 154 730 273" fill="none" stroke="#ad2033" stroke-width="10" stroke-dasharray="16 9"/>
       <circle cx="204" cy="453" r="16" fill="#ad2033"/>`,
      `<circle cx="730" cy="273" r="34" fill="#b01a3c" stroke="#fff9ed" stroke-width="6"/><path d="m721 254 27 19-27 19z" fill="#fff9ed"/>`,
      `<path fill="#1b303a" d="M0 499H522V675H0Z"/>
       <text x="42" y="557" letter-spacing="6" font-size="21" fill="#f9e38c">STADTFEST  /  BÜHNE 2</text>
       <text x="40" y="635" font-size="69" font-weight="700" fill="#fff9ed">Am Fluss</text>`,
    ],
  },
};

function galleryAsset(request, file) {
  const match = /^([a-z]+)(-ebenen)?\.svg$/.exec(file);
  if (!match || !Object.hasOwn(galleryScenes,match[1])) return result(request,null,'text/plain',404);
  const scene = galleryScenes[match[1]];
  const layers = scene.artwork();
  const height = match[2] ? 675*layers.length : 675;
  const content = layers.map((layer,index)=>`<svg y="${match[2]?index*675:0}" width="1200" height="675" overflow="hidden">${layer}</svg>`).join('');
  return result(request,`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}" font-family="Arial,sans-serif"><title>${scene.title}</title>${content}</svg>`,'image/svg+xml; charset=utf-8');
}

function animationGallery(revision) {
  const folder = assetRoot+'galerie/';
  const query = revision ? '?v='+revision : '';
  const choices = Object.entries(galleryScenes).map(([id,scene],index)=>`
    <a href="${folder}${id}.svg${query}" data-scene="${id}" data-media="${folder}${id}-ebenen.svg${query}"
      data-description="${scene.description}" data-area="${scene.area}" data-app="${scene.app}" ${index?'':'aria-current="true"'}>
      ${icon('play')}<span><strong>${scene.title}</strong>${scene.app} · ${scene.technique}</span>
    </a>`).join('');
  return `<section class="portal-gallery" id="animationen" aria-labelledby="gallery-title">
    <h2 id="gallery-title">Animationsgalerie</h2>
    <div class="portal-gallery-layout">
      <div>
        <nav aria-label="Animation auswählen">${choices}</nav>
        <p data-scene-text>${galleryScenes.abendfahrt.description}</p>
        ${link('/toolkit/studio/#app=motion&amp;editor=1','Motion öffnen','external','secondary',' data-scene-editor')}
      </div>
      <div>
        <div class="portal-stage">
          <img width="1200" height="675" loading="lazy" decoding="async" src="${folder}abendfahrt.svg${query}" alt="${galleryScenes.abendfahrt.description}">
          <canvas width="1200" height="675" role="img" hidden></canvas>
        </div>
        <div class="portal-player" hidden>
          <div class="portal-timeline">
            <input type="range" min="0" max="6000" step="50" value="0" aria-label="Zeitposition">
            <span data-clock>0,0 / 6,0 s</span>
          </div>
          <div class="portal-playback">
            <button type="button" class="portal-link portal-link--launch" data-play>
              ${icon('play')}${icon('pause')}<span>Abspielen</span>
            </button>
            <button type="button" class="portal-link" data-rewind aria-label="Zum Anfang" title="Zum Anfang">${icon('rewind')}</button>
            <label>Tempo<select aria-label="Tempo"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select></label>
            <label><input type="checkbox" data-stills> Nur Standbilder</label>
          </div>
          <p role="status"></p>
        </div>
      </div>
    </div>
  </section>`;
}

function supportsResearch(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 71;
}

// Bibliographic data checked against the DOI records. Only metadata is distributed.
const researchPapers = [
  {
    authors:['Roediger, Henry L., III','Karpicke, Jeffrey D.'], year:2006,
    title:'Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention',
    journal:'Psychological Science', volume:17, issue:3, pages:[249,255], doi:'10.1111/j.1467-9280.2006.01693.x',
    short:'Roediger &amp; Karpicke, 2006',
    finding:'In einem Versuch erinnerten sich Studierende nach einer Woche an mehr Textinhalte, wenn sie das Gelesene zuvor aus dem Gedächtnis abgerufen hatten, statt es erneut zu lesen',
  },
  {
    authors:['Karpicke, Jeffrey D.','Blunt, Janell R.'], year:2011,
    title:'Retrieval Practice Produces More Learning than Elaborative Studying with Concept Mapping',
    journal:'Science', volume:331, issue:6018, pages:[772,775], doi:'10.1126/science.1199327',
    short:'Karpicke &amp; Blunt, 2011',
    finding:'Beim Lernen naturwissenschaftlicher Texte erzielten Studierende nach Abrufübungen bessere Testergebnisse als nach dem Erstellen von Begriffsnetzen',
  },
  {
    authors:['Dunlosky, John','Rawson, Katherine A.','Marsh, Elizabeth J.','Nathan, Mitchell J.','Willingham, Daniel T.'], year:2013,
    title:'Improving Students’ Learning With Effective Learning Techniques: Promising Directions From Cognitive and Educational Psychology',
    journal:'Psychological Science in the Public Interest', volume:14, issue:1, pages:[4,58], doi:'10.1177/1529100612453266',
    short:'Dunlosky et al., 2013',
    finding:'Eine Übersichtsarbeit zu zehn Lerntechniken bewertet Übungstests und zeitlich verteiltes Lernen als besonders nützlich',
  },
];

function researchLibrary(request, papers=researchPapers) {
  const ris = papers.map(paper => [
    'TY  - JOUR', ...paper.authors.map(author=>'AU  - '+author),
    'TI  - '+paper.title, 'PY  - '+paper.year, 'JO  - '+paper.journal,
    'VL  - '+paper.volume, 'IS  - '+paper.issue, 'SP  - '+paper.pages[0], 'EP  - '+paper.pages[1],
    'DO  - '+paper.doi, 'UR  - https://doi.org/'+paper.doi, 'ER  - ', '',
  ].join('\r\n')).join('\r\n');
  const response = result(request, ris, 'application/x-research-info-systems; charset=utf-8');
  response.headers.set('content-disposition','attachment; filename="Lernforschung.ris"');
  return response;
}

function researchGuide() {
  const references = link('/toolkit/studio/#app=references','References öffnen','external','secondary',' target="_blank" rel="noopener"');
  const write = link('/toolkit/studio/#app=writer&amp;editor=1','Write öffnen','write','secondary',' target="_blank" rel="noopener"');
  const download = link(assetRoot+'Lernforschung.ris','Beispielbibliothek herunterladen (.ris)','download','launch',' data-library');
  const steps = [
    ['Literatur auswählen', `
      <p>Was hilft beim Lernen mehr, erneutes Lesen oder ein Selbsttest? Zwei Forschungsartikel und eine Übersichtsarbeit liefern Ansatzpunkte für deine Hausarbeit.</p>
      <ol class="portal-papers">${researchPapers.map(paper=>`<li>
        <a href="https://doi.org/${paper.doi}" target="_blank" rel="noopener noreferrer">${paper.title}${icon('external')}</a>
        <small>${paper.short} · ${paper.journal}, ${paper.volume}(${paper.issue}), S. ${paper.pages.join('–')}</small>
      </li>`).join('')}</ol>
      ${download}
      <p>Die RIS-Datei enthält die Angaben zu allen drei Artikeln. Die Volltexte findest du über die Titel, je nach Zugang zum Verlag.</p>`],
    ['Quellen importieren', `
      <p>Öffne in References die „Bibliothek“ und wähle „Importieren…“. Lade die Datei <strong>Lernforschung.ris</strong>. Vergleiche Titel, Namen, Jahr und DOI mit den Originalen.</p>
      <p>Unter „Quellen prüfen“ findest du mögliche Dubletten und gespeicherte Rückzugshinweise. Mit „DOI an Crossref senden“ fragst du zusätzlich den DOI-Status online ab. Auch wenn kein Hinweis erscheint, prüfe die Veröffentlichung beim Verlag.</p>
      <h4>Eigene Webseiten erfassen</h4>
      <p>Wähle in „Quellen prüfen“ die Funktion „Browser-Erweiterung laden“. Entpacke die ZIP-Datei und wähle in den Erweiterungen deines Chromium-Browsers im Entwicklermodus „Entpackte Erweiterung laden“. Klicke auf die Erweiterung, prüfe die Angaben zur aktiven Seite und speichere sie als RIS-Datei für den Import.</p>
      ${references}`],
    ['Eine Aussage belegen', `
      <p>Wähle einen Artikel für den Beispielabsatz. Die Formulierung gibt den Befund sinngemäß wieder. Prüfe sie am Original, bevor du sie in deiner Arbeit verwendest.</p>
      <label data-paper-picker hidden>Quelle für den Absatz<select>${researchPapers.map((paper,i)=>`<option value="${i}">${paper.short}</option>`).join('')}</select></label>
      <div aria-live="polite">${researchPapers.map((paper,i)=>`<p class="portal-paraphrase"${i?' hidden':''}>${paper.finding} <strong>(${paper.short})</strong>.</p>`).join('')}</div>
      <p>Schreibe in Write deinen eigenen Absatz. Setze den Cursor vor den Schlusspunkt. Wähle unter „Referenzen“ den Zitierstil „APA 7“ und dann „Quelle zitieren…“. Suche nach dem Titel und füge den Beleg ein.</p>
      ${write}`],
    ['Verzeichnis und Abgabe', `
      <p>Setze den Cursor ans Ende deiner Hausarbeit. Unter „Referenzen“ fügst du mit „Quellenverzeichnis“ die verwendete Literatur ein.</p>
      <ul>
        <li>Vergleiche jeden Kurzbeleg mit dem Eintrag im Verzeichnis. Stimmen Namen und Erscheinungsjahr?</li>
        <li>Kontrolliere wörtliche Zitate samt Seitenzahl am Original. Teste die DOI-Links.</li>
        <li>Speichere die bearbeitbare Fassung als .kwrite. Für eine PDF-Abgabe wähle „Datei“ und „Drucken“, dann im Druckdialog „Als PDF speichern“, sofern verfügbar.</li>
      </ul>
      <p>Öffne die fertige Datei erneut und prüfe Seitenumbrüche und Verzeichnis.</p>
      ${write}`],
  ];
  return `<section class="portal-research" id="hausarbeit" aria-labelledby="paper-title">
    <h2 id="paper-title">Von der Quelle zur Hausarbeit</h2>
    <div class="portal-study">
      <nav aria-label="Schritte zur Hausarbeit" hidden>${steps.map(([title],index)=>`<button type="button" aria-controls="paper-step-${index}">${icon(['search','file','write','forms'][index])}${index+1}. ${title}</button>`).join('')}</nav>
      <div>${steps.map(([title,html],index)=>`<section id="paper-step-${index}" aria-labelledby="paper-heading-${index}">
        <h3 id="paper-heading-${index}" tabindex="-1">${index+1}. ${title}</h3>
        ${html}
      </section>`).join('')}
        <div class="portal-study-actions" hidden>
          <button type="button" data-study-back class="portal-link portal-link--secondary">${icon('previous')}Zurück</button>
          <button type="button" data-study-next class="portal-link portal-link--secondary">${icon('next')}Weiter</button>
        </div>
      </div>
    </div>
    <details id="korrekturen">
      <summary>Zwei Korrekturen in Write ausprobieren</summary>
      <p>Wir befragten <del>viele</del> <ins>48</ins> Studierende <del>im Frühjahr</del> <ins>im April</ins>.</p>
      <p>Öffne das Beispiel in Write. Klicke auf eine Änderung und entscheide, ob du sie übernehmen möchtest.</p>
      <a class="portal-link" download="Korrekturen.docx" href="data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEsDBBQAAAAIACtXIl50JJxTuwAAAD4BAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbJWQuQ7CMAyGX6XKiqgRAwNquwArMPACVuq2EbkUuxxvT8o1sDHa//FZrk73SFzcnPVcq0EkrgFYD+SQyxDJZ6ULyaHkMfUQUZ+xJ1guFivQwQt5mcvUoZpqSx2OVordLa/ZBF+rRJZVsXkZJ1atMEZrNErW4eLbH8r8TShz8unhwUSeZYOCpjpcKCXTUnHEJHt0uQ6uIbXQBj26jCgn41+80HVG0zc/tcUUNDEb3ztbfhWHxn/ugOfbmgdQSwMEFAAAAAgAK1ciXmF7L0OJAAAA8gAAAAsAAABfcmVscy8ucmVsc43POw4CIRAG4KsQDrCzWlgYoLLZ1ngBAsMjLo8MGPX2UlisxsJy5p98f0accdU9ltxCrI090pqb5KH3egRoJmDSbSoV80hcoaT7GMlD1eaqPcJ+ng9AW4MrsTXZYiWnxe44uzwr/mMX56LBUzG3hLn/qPi6GLImj13yeyEL9r2eBstBCfh4Ub0AUEsDBBQAAAAIACtXIl7s8kEmDAEAAAwDAAARAAAAd29yZC9kb2N1bWVudC54bWy1Uk1LAzEQ/Sshd5t0XYqE3QUvnrxZELylm+luZPPBJNut/82bf8xkWxWFohQL4SWTzJs3eUw1CeXa0YCNZG8GG8RU0z5GLxgLbQ9GhoXzYNPb1qGRMYXYscmh8uhaCEHbzgys4HzFjNSWNtUkNk695N1nwAxzdRG8bKGmHiEA7oA2jxrJBrYouwiWVCwlNhlnjoKBTEKrmi5pOsgx9g5reg8yh0rGVKrgxeqKl2mtl1zwvJ7op2qqsIb9Ce2dhgGy2DHrQ/hwk+nahmMDxZkNnJAub759lc1Sv5HIQxyVBgSr4LRV15ewShtyh2+v/bPs8Y+Olf/rWOrg1qMezvBt8ZPjZzzMKPua/+YdUEsBAhQDFAAAAAgAK1ciXnQknFO7AAAAPgEAABMAAAAAAAAAAAAAAIABAAAAAFtDb250ZW50X1R5cGVzXS54bWxQSwECFAMUAAAACAArVyJeYXsvQ4kAAADyAAAACwAAAAAAAAAAAAAAgAHsAAAAX3JlbHMvLnJlbHNQSwECFAMUAAAACAArVyJe7PJBJgwBAAAMAwAAEQAAAAAAAAAAAAAAgAGeAQAAd29yZC9kb2N1bWVudC54bWxQSwUGAAAAAAMAAwC5AAAA2QIAAAAA">Word-Beispiel herunterladen</a>
    </details>
    <details id="ocr-datenschutz">
      <summary>Was passiert bei der Texterkennung (OCR)?</summary>
      <p>Öffne in der PDF-App den Scan und gehe zur gewünschten Seite. Unter „Erweitert“ öffnest du „Texterkennung (OCR)“ und wählst Deutsch oder Englisch.</p>
      <p>Erst nach deiner Zustimmung über „Laden und Seite erkennen“ lädt der Browser Tesseract und die Sprachdaten von jsDelivr. Dabei erhält der Dienst Verbindungsdaten wie deine IP-Adresse.</p>
      <p>Die Texterkennung läuft auf deinem Gerät. Das Dokument und der erkannte Text werden dafür nicht übertragen. Prüfe Namen, Zahlen und Zitate am Scan, denn die Erkennung kann sich irren.</p>
    </details>
    <details>
      <summary>Welche Dateiformate kann ich verwenden?</summary>
      <table><caption>Formate für die Hausarbeit</caption>
        <thead><tr><th>App</th><th>Öffnen oder importieren</th><th>Speichern oder ausgeben</th></tr></thead>
        <tbody>
          <tr><th scope="row">References</th><td>RIS, BibTeX, CSL-JSON, KREF, PDF</td><td>RIS, BibTeX, CSL-JSON, KREF mit Anhängen und Notizen</td></tr>
          <tr><th scope="row">Write</th><td>KWRITE, DOCX, TXT, Markdown, HTML, TeX</td><td>KWRITE, DOCX, TXT, HTML, PDF über den Druckdialog</td></tr>
          <tr><th scope="row">PDF</th><td>PDF, KPDF</td><td>KPDF als Arbeitsdatei, PDF als Ausgabe</td></tr>
        </tbody>
      </table>
    </details>
  </section>`;
}

function supportsPlanning(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 70;
}

const planSteps = [
  ['Offen','Plakat am Markt aufhängen'],
  ['In Arbeit','Bühnenplan mit der Band abstimmen'],
  ['Erledigt','Stadtgarten reservieren'],
];
const projectNote = 'Am Samstag bis 11 Uhr die Mikrofone für den Soundcheck aufbauen.';

function supportsStarterHelp(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 74;
}

function supportsForms(version) {
  if (!supportsFlow(version)) return false;
  const [major,minor] = version.split('.').map(Number);
  return major === 0 && minor < 76;
}

function supportsTeam(version) {
  return supportsStarterHelp(version) && supportsForms(version);
}

function teamSection() {
  return `<section class="portal-team" id="team" aria-labelledby="team-title">
    <h2 id="team-title">Gerät und Freigaben</h2>
    <p>Teile Projekte im Bereich „Team“ ohne Konto. Deine <a href="/konto/?bereich=sicherheit#geraete">Kontoanmeldungen</a> verwaltest du getrennt davon.</p>
    <div class="flow-info">
      <p><strong>Speicherort</strong>Projekte, Anhänge und Geräteschlüssel liegen in diesem Browserprofil. Exportierte Dateien liegen dort, wo du sie speicherst.</p>
      <p><strong>Manueller Abgleich</strong>Nur der Eigentümer verteilt Updates als verschlüsselte, signierte Dateien. Es gibt keinen automatischen Abgleich im Hintergrund.</p>
      <p><strong>Geräte prüfen</strong>Tauscht Gerätekarten aus und vergleicht den vollständigen Fingerabdruck über einen zweiten Kanal, etwa am Telefon. Erst dann erteilt der Eigentümer Zugriff.</p>
    </div>
    <div class="team-local">
      <h3>Dieses Browserprofil</h3>
      <p>Erst auf Klick liest die Seite den lokalen Stand mit Fingerabdrücken, Projektanzahl und Freigaben. Projektnamen und Inhalte bleiben in Team. Die Übersicht wird nicht hochgeladen.</p>
      <div class="portal-actions">
        <button type="button" class="portal-link portal-link--primary" data-team-read aria-controls="team-status" hidden>${icon('check')}<span>Lokal prüfen</span></button>
        <button type="button" class="portal-link portal-link--secondary" data-team-hide hidden>${icon('eye-off')}Ausblenden</button>
        ${link('/toolkit/studio/#app=team','Team öffnen','team','quiet')}
      </div>
      <noscript>Öffne Team direkt oder aktiviere JavaScript für die lokale Übersicht.</noscript>
      <p role="status" aria-atomic="true"></p>
      <div id="team-status" hidden>
        <strong>Dein Gerätefingerabdruck</strong>
        <code></code>
        <h3>Von dir erteilte Freigaben</h3>
        <ul></ul>
      </div>
    </div>
    <details>
      <summary>Rollen und Widerruf</summary>
      <p>Mit „Lesen“ kannst du das Projekt ansehen. Mit „Bearbeiten“ kannst du Änderungen an den Eigentümer zurückgeben. Nur der Eigentümer verwaltet die Freigaben.</p>
      <p>Öffne das Projekt über „Widerruf in Team“. Vergleiche den Fingerabdruck und wähle beim richtigen Gerät „Widerrufen“. Bereits verteilte Kopien bleiben erhalten. Prüfe danach hier erneut, ob die Freigabe verschwunden ist.</p>
    </details>
  </section>`;
}

function supportsFlow(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 73;
}

function flowTemplates(forms) {
  return `<section class="portal-flow" id="ablaeufe" aria-labelledby="flow-title">
    <h2 id="flow-title">Abläufe ausprobieren</h2>
    <p>Wer hilft beim Sommerfest? Bereinige die Liste der Helfer oder bereite die Schichten als JSON-Datei vor.</p>
    <div class="flow-info">
      <p><strong>Datenfluss</strong>Die Eingabe gelangt nur in die Vorschau und ins Ergebnis in diesem Tab. Nichts wird hochgeladen.</p>
      <p><strong>Rechte</strong>Du gibst nur den Text im Feld für die Vorschau frei. Den Download startest du separat.</p>
      <p><strong>Kosten</strong>Beide Beispiele laufen kostenlos und ohne Konto.</p>
    </div>
    <div data-flow-lab hidden>
      <div class="portal-actions" role="group" aria-label="Vorlage">
        <button type="button" class="portal-link portal-link--secondary" data-recipe="list" aria-pressed="true">${icon('forms')}Liste bereinigen</button>
        <button type="button" class="portal-link portal-link--secondary" data-recipe="json" aria-pressed="false">${icon('download')}Smart Export</button>
      </div>
      <p id="flow-help"></p>
      <div class="flow-columns">
        <div>
          <label><textarea rows="7" maxlength="16000" aria-describedby="flow-help" autocomplete="off" spellcheck="false" placeholder=" "></textarea><span>Eingabe</span></label>
          <div class="portal-actions">
            <button type="button" class="portal-link portal-link--primary" data-flow-preview>${icon('eye')}Vorschau freigeben</button>
            <button type="button" class="portal-link portal-link--secondary" data-flow-reset>${icon('reset')}Beispiel laden</button>
          </div>
        </div>
        <div class="flow-output">
          <h3>Vorschau</h3>
          <p role="status" aria-atomic="true"></p>
          <pre tabindex="0" hidden></pre>
          <button type="button" class="portal-link portal-link--primary" data-flow-run hidden>${icon('add')}Datei erstellen</button>
          <a class="portal-link portal-link--primary" download hidden>${icon('download')}<span></span></a>
        </div>
      </div>
    </div>
    <p>In Flow kannst du auch mehrere Dateien auf einmal verarbeiten.${forms ? ' Mit Forms erstellst du lokale Umfragen und übernimmst Antworten aus JSON-Dateien in Data.' : ''}</p>
    <div class="portal-actions">
      ${link('/toolkit/studio/#app=flow','Flow öffnen','flow','quiet')}
      ${forms ? link('/toolkit/studio/#app=forms','Forms öffnen','forms','quiet') : ''}
    </div>
  </section>`;
}

function previewSet(asset, revision) {
  return [768,1440].map(width => `${assetRoot}apps/${asset}-${width}.webp?v=${revision} ${width}w`).join(', ');
}

function capturedLink({area, asset, name, task, keywords, description, screenshot}, revision, direct = true) {
  return `<li
    data-keywords="${keywords} ${description}" data-title="${name}" data-description="${description}"
    data-srcset="${previewSet(asset, revision)}" data-image="${assetRoot}apps/${asset}.webp?v=${revision}" data-alt="${screenshot}">
    <a data-cursor-link href="/toolkit/studio/#app=${area}${!direct || ['home','documents'].includes(area) ? '' : '&amp;editor=1'}">
      <img src="${assetRoot}apps/${asset}.svg?v=${revision}" decoding="async" width="32" height="32" alt="">
      <strong>${name}</strong><span>${task}</span>${icon('arrow')}
    </a>
    <button type="button" aria-label="${name} ausprobieren" data-enlarge hidden>${icon('expand')}</button>
  </li>`;
}


function planningLinks(flow, forms, revision, hasPlanningShots) {
  const apps = [
    ['boards','Boards','Projekt planen','Whiteboard Kanban Mindmap Planung Karten Projekte Aufgaben organisieren'],
    ['notes','Notes','Notizen sammeln','Notizbuch Notizen Schnellnotiz Wissen Querverweise Ideen merken Wissensgraph'],
  ];
  if (flow) apps.push(
    ['flow','Flow','Abläufe automatisieren','Automatisierung Stapelverarbeitung Smart Export Listen bereinigen'],
  );
  if (forms) apps.push(
    ['forms','Forms','Umfragen erstellen','Fragebogen Formular Formulare Umfrage Antworten Befragung'],
  );
  return `<ul id="planning-apps" aria-label="Weitere Arbeitsbereiche">${apps.map(([app,name,task,keywords])=>{
    const capture = hasPlanningShots && planningCaptures.find(item => item.area === app);
    if (capture) return capturedLink({...capture,name,task,keywords}, revision, false);
    return `
    <li data-project="${app}" data-keywords="${keywords}">
      <a data-cursor-link href="/toolkit/studio/#app=${app}">
        <i>${icon(app)}</i><strong>${name}</strong><span>${task}</span>${icon('arrow')}
      </a>
    </li>`;
  }).join('')}</ul>`;
}

function projectPreview(flow, forms) {
  return `<div class="portal-project-preview" hidden>
    <div data-preview-project="boards">
      <h3>Boards · Sommerfest</h3>
      ${planSteps.map(([stage,task])=>`<p><strong>${stage}</strong>${task}</p>`).join('')}
      ${link('#mini-board','Aufgaben verschieben','boards','quiet')}
    </div>
    <div data-preview-project="notes">
      <h3>Notes · Aufbau am Samstag</h3>
      <p>${projectNote}</p>
      ${link('#mini-note','Notiz bearbeiten','notes','quiet')}
    </div>
    ${flow ? `<div data-preview-project="flow">
      <h3>Flow · Helferliste</h3>
      <p><strong>Eingabe</strong>Mira, Tom, Mira</p>
      <p><strong>Ergebnis</strong>Mira, Tom</p>
      ${link('#ablaeufe','Liste bereinigen','flow','quiet')}
    </div>` : ''}
    ${forms ? `<div data-preview-project="forms">
      <h3>Forms · Schichtplanung</h3>
      <p>Wann kannst du beim Sommerfest helfen?</p>
      <p><strong>Aufbau</strong>10 bis 12 Uhr</p>
      <p><strong>Abbau</strong>18 bis 20 Uhr</p>
      <p>Sammle die Antworten als JSON-Dateien und werte die Schichten in Data aus.</p>
    </div>` : ''}
  </div>`;
}

function miniBoard() {
  return `<section class="portal-plan" id="mini-board" aria-labelledby="plan-title">
    <h2 id="plan-title">Ein Sommerfest planen</h2>
    <p>Probiere Boards und Notes ohne Konto aus. Wechsle zwischen den Beispielen und kehre zu deinem Text zurück. Änderungen bleiben bis zum Neuladen auf dieser Seite.</p>
    <template data-remove104>${icon('clear')}</template>
    <div class="portal-plan-tools" hidden>
      <form data-plan-create>
        <label><input name="task" type="text" required maxlength="100" placeholder=" " autocomplete="off"><span>Neue Aufgabe</span></label>
        <button type="submit" class="portal-link portal-link--launch">${icon('add')}Karte anlegen</button>
      </form>
      <button type="button" class="portal-link portal-link--secondary" data-plan-reset>${icon('reset')}Beispiel zurücksetzen</button>
    </div>
    <div class="portal-plan-columns">
      ${planSteps.map(([stage,task],index)=>`<section data-stage="${index}" aria-labelledby="plan-step-${index}">
        <h3 id="plan-step-${index}">${stage}</h3>
        <ul><li><span>${task}</span></li></ul>
      </section>`).join('')}
    </div>
    <p role="status" aria-atomic="true"></p>
    <div class="portal-plan-note">
      <label id="mini-note"><textarea rows="3" maxlength="400" placeholder=" " readonly>${projectNote}</textarea><span>Notes · Aufbau am Samstag</span></label>
      <button type="button" class="portal-link portal-link--secondary" data-plan-copy hidden>${icon('boards')}Notiz als Karte übernehmen</button>
    </div>
    <div class="portal-actions">
      ${link('/toolkit/studio/#app=boards','Boards öffnen','boards','quiet')}
      ${link('/toolkit/studio/#app=notes','Notes öffnen','notes','quiet')}
    </div>
  </section>`;
}

function starterHelp() {
  return `<details class="portal-help" id="starthilfe">
    <summary>Wie öffne und speichere ich eine Datei?</summary>
    <p><strong>Weiterarbeiten</strong> · <a href="/toolkit/studio/">Toolkit</a> öffnet die letzte Sitzung. Mit einem direkten App-Link kannst du dich auf die Dokumente dieser App beschränken.</p>
    <p><strong>Vorhandene Datei</strong> · Wähle <a href="/toolkit/studio/#app=home">Toolkit</a> und dann „Öffnen“. Unter „Documents“ findest du die lokale Ablage für dieses Browserprofil.</p>
    <p><strong>Neue Datei</strong> · Starte mit <a href="/toolkit/studio/#app=writer&amp;editor=1">Write für Texte</a>, <a href="/toolkit/studio/#app=slides&amp;editor=1">Present für Folien</a> oder <a href="/toolkit/studio/#app=data&amp;editor=1">Data für Tabellen</a>. Die Einführung beim ersten Start kannst du überspringen.</p>
    <p><strong>Ein Beispiel für Write</strong> · Drücke bei einem neuen Text <kbd>Strg</kbd> + <kbd>S</kbd>. Gib einen Dateinamen ein und wähle „Word-Dokument (.docx)“ und „Browser-Downloads“. Klicke auf „Speichern“. Du findest die Datei in der Downloadliste deines Browsers.</p>
    <p><strong>Automatische Sicherung</strong> · Aktiviere sie für das jeweilige Dokument. Nach „Speichern unter“ folgen weitere Änderungen der gewählten, beschreibbaren Dokumentdatei. Downloads und Exporte bleiben separate Kopien. Bei einer externen Änderung prüfe die Datei vor dem nächsten Speichern.</p>
    <p>Die lokale Ablage bleibt an das Browserprofil gebunden. Speichere wichtige Dateien zusätzlich auf deinem Gerät, bevor du Websitedaten löschst.</p>
  </details>`;
}

function toolFinder(revision, captureVersion, planning, flow, forms, standalone = false) {
  const links = portalApps.map(app => capturedLink(app, revision)).join('');
  const [major, minor] = (captureVersion || '').split('.').map(Number);
  const hasPlanningShots = major > 0 || minor >= 83;
  const initial = portalApps[0];
  return `<section class="portal-finder" id="werkzeuge" aria-label="Werkzeugfinder">
    ${standalone ? '' : `<h2 class="section-title">Alle Apps</h2>
    <p class="section-lead">Wähle eine App und probiere sie direkt aus.</p>`}
    <div class="portal-choices">
      <div role="search" aria-label="App finden" hidden>
        ${icon('search')}
        <label><input type="search" placeholder=" " autocomplete="off" aria-describedby="finder-help" aria-controls="finder-results${planning ? ' planning-apps' : ''}">
          <span>Was möchtest du tun?</span>
        </label>
        <button type="button" aria-label="Suche zurücksetzen" title="Suche zurücksetzen" hidden>${icon('clear')}</button>
      </div>
      <p id="finder-help" hidden>Suche etwa nach „Brief“, „Referat“ oder „Budget“. <span class="portal-keys">Wähle mit den Pfeiltasten und öffne mit Enter.</span><span class="portal-touch">Tippe auf eine App, um sie auszuprobieren.</span></p>
      <p role="status" aria-atomic="true"></p>
      <div class="shelf-wrap">
      <button hidden type="button" class="shelf-left" aria-label="Vorherige Apps">${icon('arrow')}</button>
      <button hidden type="button" class="shelf-right" aria-label="Weitere Apps">${icon('arrow')}</button>
      <div class="store-shelf">
      <ul id="finder-results">${links}</ul>
      ${planning ? planningLinks(flow, forms, revision, hasPlanningShots) : ''}</div></div>
    </div>
    <figure class="portal-shot">
      <a href="${assetRoot}apps/${initial.asset}.webp?v=${revision}" title="Bildschirmaufnahme vergrößern">
        <img sizes="(max-width: 760px) 90vw, 52vw" srcset="${previewSet(initial.asset, revision)}" src="${assetRoot}apps/${initial.asset}.webp?v=${revision}" width="1920" height="1080" loading="lazy" decoding="async" alt="${initial.screenshot}">
      </a>
      <figcaption><strong>${initial.name}</strong> <span>${initial.description}</span>
        ${captureVersion ? `<small>Bildschirmaufnahmen · ${captureVersion}</small>` : ''}
      </figcaption>
    </figure>
    ${planning && (!hasPlanningShots || forms) ? projectPreview(flow, forms) : ''}
    <dialog aria-label="Interaktive Demo">
      <form method="dialog"><strong></strong><button type="submit" aria-label="Schließen" autofocus>${icon('clear')}</button></form>
      <div class="demo-screen"><img sizes="min(94vw, 1440px)" alt="" width="1920" height="1080"></div>
      <div class="shot-footer"><span role="status"></span><a class="portal-link portal-link--launch">App öffnen</a></div>
    </dialog>
  </section>`;
}

function brandPreview() {
  const layouts = [
    ['poster','Plakat','Kultur','Sommerfest','14. Juni · Stadtgarten'],
    ['concert','Programm','Kultur','Klavierabend','19 Uhr · Kleiner Saal'],
    ['lecture','Vortrag','Bildung','Stadt im Wandel','Seminar für Architektur'],
    ['meeting','Einladung','Büro','Jahrestreffen','8. Oktober · Hamburg'],
  ];
  return `<section class="portal-brand-lab" id="marke" aria-labelledby="brand-title" hidden>
    <h2 id="brand-title">Deine Marke auf einer Vorlage</h2>
    <div class="portal-brand-layout">
      <form>
        <label>Vorlagen filtern<select name="category"><option value="">Alle Bereiche</option><option>Kultur</option><option>Bildung</option><option>Büro</option></select></label>
        <label>Vorlage<select name="template">${layouts.map(([id,label,category,title,subtitle])=>
          `<option value="${id}" data-category="${category}" data-title="${title}" data-subtitle="${subtitle}">${label}</option>`).join('')}</select></label>
        <label>Schrift<select name="font"><option>Inter</option><option>Georgia</option><option>Arial</option><option>Courier New</option></select></label>
        <label>Akzent<input type="color" name="accent" value="#a71840"></label>
        <label>Text<input type="color" name="ink" value="#162643"></label>
        <label>Papier<input type="color" name="paper" value="#fff3cd"></label>
        <label>Zweiter Akzent<input type="color" name="second" value="#efb82d"></label>
        <button type="reset" class="portal-link">${icon('reset')} Zurücksetzen</button>
        ${link('/toolkit/studio/#app=design&amp;editor=1', 'Profil in Design öffnen', 'arrow', 'launch', ' data-brand-editor')}
      </form>
      <div>
        <div class="portal-compare">
          ${['Vorher','Nachher'].map(label=>`<figure>
            <figcaption>${label}</figcaption>
            <div class="portal-print">
              <svg viewBox="0 0 300 145" aria-hidden="true">
                <circle cx="92" cy="72" r="69"/><circle cx="210" cy="72" r="69"/>
                <path d="M92 3a69 69 0 0 1 0 138V3M210 3a69 69 0 0 0 0 138V3"/>
              </svg>
              <strong></strong><span></span>
            </div>
          </figure>`).join('')}
        </div>
        <p data-contrast role="status"></p>
        <p>Design übernimmt die Farben und die Schrift. Über „Marke &amp; Layout“ wendest du sie auf die ausgewählten Ebenen an.</p>
      </div>
    </div>
  </section>`;
}

function productPreview(version, revision) {
  const available = supportsToolkitPreview(version);
  const screen = available ? `<iframe title="Kulinna Toolkit · Editierbare Vorschau" data-src="${previewRoot}v${version}/${supportsOriginalPreview(version) && revision ? '?v=' + revision : ''}"
    width="1920" height="1080" sandbox="allow-scripts${supportsOriginalPreview(version) ? ' allow-forms' : ''}" referrerpolicy="no-referrer" loading="lazy"></iframe>` :
    `<img src="${assetRoot}apps/write.webp?v=${revision}" width="1920" height="1080" alt="Write im Kulinna Toolkit">`;
  return `<section class="portal-product" id="vorschau" aria-labelledby="portal-preview-title">
    ${available ? `<p class="portal-kicker">Browser · ${version}</p>` : ''}
    <h2 id="portal-preview-title">Vorschau</h2>
    ${available && supportsOriginalPreview(version) ? `<div class="portal-examples" role="group" aria-label="Beispiel in der Vorschau öffnen" hidden>
      <button type="button" data-example="writer">${icon("file")}<span>Write</span> Text bearbeiten</button>
      <button type="button" data-example="slides">${icon('grid')}<span>Present</span> Folien gestalten</button>
      <button type="button" data-example="references">${icon('file')}<span>References</span> Quellen sammeln</button>
      <button type="button" data-example="data">${icon('type')}<span>Data</span> Budget planen</button>
    </div>
    <p class="portal-example-help">Probiere die Beispiele direkt aus. Mit „Im Toolkit weiterarbeiten“ übernimmst du das geöffnete Dokument. Beim Neuladen wird die Demo zurückgesetzt.</p>` : ''}
    <div class="portal-preview-layout">
      ${available ? `<button class="portal-preview-fullscreen" type="button" aria-label="Vorschau im Vollbild öffnen" title="Vorschau im Vollbild öffnen" aria-controls="portal-preview-frame" hidden>
        <span data-expand>${icon('expand')}</span><span data-shrink hidden>${icon('shrink')}</span>
      </button>` : ''}
      <div class="portal-preview-stage" id="portal-preview-frame">
        <div class="portal-preview-screen">${available ? `<button type="button" data-start-demo>${icon("play")}Demo starten</button><noscript>Für die interaktive Demo brauchst du JavaScript. <a href="/toolkit/studio/">Toolkit öffnen</a></noscript>` : ''}${screen}</div>
        ${available ? `<div class="portal-preview-actions">
          ${link('/toolkit/studio/', 'Im Toolkit weiterarbeiten', 'arrow', 'continue', ' data-portal-continue')}
          <p data-preview-feedback role="status" hidden></p>
        </div>` : ''}
      </div>
    </div>
  </section>`;
}

const attendanceDays = [['Freitag',120],['Samstag',180],['Sonntag',90]];
function linkedChart(revision) {
  const days = attendanceDays;
  const modes = [
    ['live', 'Live', 'Das Diagramm übernimmt jede gültige Änderung sofort.'],
    ['confirm', 'Mit Bestätigung', 'Die bisherigen Werte bleiben sichtbar, bis du die Änderung bestätigst.'],
    ['frozen', 'Eingefroren', 'Der aktuelle Stand bleibt erhalten. Wechsle zurück zu „Live“, um die neuesten Werte zu laden.'],
    ['independent', 'Unabhängig', 'Die Kopie hat eigene Zahlen. Änderungen an der Quelle wirken sich nicht mehr auf sie aus.'],
  ];
  const image = name => `<img src="${assetRoot}apps/${name}.svg?v=${revision}" alt="" width="30" height="30">`;
  return `<section class="portal-chart" id="diagramm" aria-labelledby="chart-title">
    <h2 id="chart-title">Wie viele Karten sind verkauft?</h2>
    <div data-chart-demo hidden>
      <p>Ändere die Verkaufszahlen für die drei Abende in der Sternwarte. Pro Abend gibt es 200 Plätze. Ziehe eine Gästezahl nach links oder rechts, um sie zu ändern.</p>
      <div class="portal-chart-grid">
        <div>
          <h3>${image('data')}Data · Kartenverkauf</h3>
          <div class="portal-counts">${days.map(([day,value])=>`<label><input type="number" value="${value}" min="0" max="200" required placeholder=" " aria-describedby="chart-status"><span>${day}</span></label>`).join('')}</div>
          <label class="portal-chart-mode">Verknüpfung<select>${modes.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>
          <div class="portal-chart-actions">
            <button type="button" class="portal-link portal-link--launch" data-accept hidden>${icon('enter')}Werte übernehmen</button>
            <button type="button" class="portal-link portal-link--secondary" data-chart-reset>${icon('reset')}Zurücksetzen</button>
          </div>
        </div>
        <figure>
          <figcaption>${image('present')}Present · Sternwarte</figcaption>
          <ol>${days.map(([day,value])=>`<li><span>${day}</span><div aria-hidden="true"><i></i></div>
            <strong>${value}</strong><input type="number" aria-label="Kopie ${day}" aria-describedby="chart-status" min="0" max="200" required hidden></li>`).join('')}</ol>
          <p>Insgesamt <strong data-chart-total></strong> von 600 Karten</p>
        </figure>
      </div>
      <p id="chart-status" role="status" aria-atomic="true"></p>
    </div>
    <details><summary>Was bedeuten die vier Verbindungszustände?</summary><dl>
      ${modes.map(([id,label,text])=>`<dt>${label}</dt><dd data-mode="${id}">${text}</dd>`).join('')}
    </dl></details>
  </section>`;
}

// Each feed can advance separately. Use the actual version string for each platform.
const releaseNotes = {
  '0.131.0': () => `<p>In Write kannst du auf der Seite zeichnen, Bilder gemeinsam verschieben und Tabellenzeilen neu anordnen. Present übernimmt Platzhalter aus PowerPoint-Layouts.</p>`,
  '0.130.0': () => `<p>Ziehe die Tabellengröße im Raster auf. Neue Zellen übernehmen die Gestaltung ihrer Nachbarn. In Write kannst du Textänderungen aus Word einzeln prüfen.</p>`,
  '0.129.1': () => `<p>Einstellungen wirken sofort und bleiben beim Ändern geöffnet. „Speichern &amp; Updaten“ prüft die Verbindung zur Windows-App erneut, auch wenn sie keine Versionsnummer meldet. Das Setup bleibt separat verfügbar.</p>`,
  '0.129.0': () => `<p>Beim Start kannst du einzelne Dokumente auswählen und die übrigen später öffnen. In der Seitenleiste siehst du die Apps in deinen Ordnern direkt. Drehe das Mausrad über der Schriftgröße oder klicke zum Tippen ins Feld.</p>
    <a href="#recovery119">Ein getrenntes Laufwerk im Beispiel verbinden</a>`,
  '0.128.0': () => `<p>Halte F9 gedrückt, um kurz ins letzte Dokument zu schauen. Lass los, um an derselben Stelle weiterzuschreiben. Mit der Eingabetaste bleibst du im anderen Dokument.</p>
    <a href="/toolkit/beispiele/#wechsel128">Beim Schreiben eine Quelle prüfen</a>`,
  '0.127.0': () => `<p>Setze den Übungsplan bei der letzten Aufgabe fort. Wenn du möchtest, siehst du jeweils nur den nächsten Schritt.</p>
    <a href="/toolkit/beispiele/#praxis117">Übungsplan öffnen</a>`,
  '0.126.0': () => `<p>Öffne das Ergebnis von Flow in Code. Vergleiche die Änderungen und übernimm nur die Abschnitte, die du behalten möchtest.</p>
    <a href="/toolkit/beispiele/#material126">Doppelte Einträge vergleichen</a>`,
  '0.125.0': () => `<p>Prüfe eine neue Schrift und Akzentfarbe in Design, Present und Rechnungsvorlagen. Übernimm Änderungen je Vorlage und kontrolliere, ob der Text hineinpasst.</p>
    <a href="/toolkit/beispiele/#vorlagen125">Drei Layouts vergleichen und exportieren</a>`,
  '0.124.0': () => `<p>Probe einen Abschnitt in Present erneut, ohne das Timing der übrigen Folien zu ändern. In der Zeitleiste siehst du, wie sich die Bewegungen überlappen.</p>
    <a href="/toolkit/beispiele/#probe124">Zwei Klicks auf der Folie ausprobieren</a>`,
  '0.123.0': () => `<p>Vergleiche neue Preise, Mengen und Steuersätze aus Data mit deinem Rechnungsentwurf. Wähle die Änderungen einzeln aus und prüfe vorab den Gesamtbetrag.</p>
    <a href="/toolkit/beispiele/#preise123">Zwei Preise ändern und einen übernehmen</a>`,
  '0.122.0': () => `<p>Übertrage Kommentare auf eine neue PDF-Fassung. Wenn derselbe Satz mehrmals vorkommt, wählst du die passende Stelle selbst.</p>
    <a href="/toolkit/beispiele/#kommentare122">Kommentare zuordnen und PDF herunterladen</a>`,
  '0.121.0': () => `<p>Exportiere einen Absatz aus Write zusammen mit seinen Fußnoten und Quellen. In der Vorschau siehst du vorab, welche Belege mitkommen.</p>
    <a href="/toolkit/beispiele/#auszug121">Beleg korrigieren und Auszug herunterladen</a>`,
  '0.120.0': () => `<p>Vergleiche einzelne Dateien aus einer Sicherung mit dem aktuellen Ordner in Documents. Hole eine Kopie zurück oder aktualisiere eine geschlossene lokale Datei. Die bisherige Fassung bleibt dann als „Vorher“ erhalten. Das Windows-Setup erkennt auch getrennte Laufwerke.</p>
    <a href="/toolkit/beispiele/#einzeldatei120">Eine Datei aus der Sicherung holen</a>`,
  '0.119.0': windows => `<p>Beim Start öffnen sich die verfügbaren Dokumente. Fehlt eine Datei, kannst du ihren neuen Speicherort suchen.</p>
    ${windows==='0.119.0'?'<a href="#updatewege116">Wiederherstellung ausprobieren</a>':''}`,
  '0.118.0': () => `<p>Springe zur letzten Bearbeitungsstelle und schreib dort weiter. Probiere auf der Website den Wechsel zwischen drei Dokumenten aus.</p>
    <a href="/toolkit/beispiele/#dokumentenpaar">Zum letzten Eintrag springen</a>`,
  '0.117.0': () => `<p>Übe mit Beispieldokumenten und setze sie bei Bedarf zurück. Auf der Website findest du neun Aufgaben für Schule, Studium und Verwaltung.</p>
    <a href="/toolkit/beispiele/#praxis117">Übungsplan öffnen</a>`,
  '0.116.0': windows => `<p>Der lokale Updatebericht zeigt die Ausgangsversion, die Kennung der Windows-App und das Prüfergebnis. Du kannst ihn für Rückfragen kopieren.</p>
    ${windows==='0.116.0'?'<a href="#updatewege116">Mein Windows-Update prüfen</a>':''}`,
  '0.115.0': () => `<p>Öffne eine Sicherung schreibgeschützt. Wähle einzelne Ordner, prüfe den Platzbedarf und löse Namenskonflikte gemeinsam, bevor du Kopien anlegst.</p>
    <a href="/toolkit/beispiele/#sicherung115">Einen Ordner aus dem Testarchiv wiederherstellen</a>`,
  '0.114.0': () => `<p>Lege aus markierten Absätzen in Notes verknüpfte Karten an. Sortiere sie in Boards und übergib die Aufgaben in dieser Reihenfolge an Flow.</p>
    <a href="/toolkit/beispiele/#protokoll114">Drei Aufgaben aus einem Sitzungsprotokoll übernehmen</a>`,
  '0.113.0': () => `<p>Setze in Design einen gemeinsamen Bildmittelpunkt für drei Formate und passe den Ausschnitt bei Bedarf für eine einzelne Ausgabe an.</p>
    <a href="/toolkit/beispiele/#ausschnitt113">Drei Bildausschnitte ausprobieren und herunterladen</a>`,
  '0.112.0': () => `<p>Zeichne in Present die Klicks deiner Probe auf und spiele die Folie im selben Rhythmus erneut ab. Nach einer Pause laufen die Effekte gemeinsam weiter.</p>
    <a href="/toolkit/beispiele/#zeitsteuerung">Zwei Tempi auf derselben Folie vergleichen</a>`,
  '0.111.0': () => `<p>Öffne aus einer Rechnungsposition die zugehörigen Tabellenzeilen. Vergleiche geänderte Preise mit dem Entwurf, bevor du sie übernimmst.</p>
    <a href="/toolkit/beispiele/#abschlag111">Eine Abschlagsrechnung ausprobieren</a>`,
  '0.110.0': () => `<p>Blättere in zwei PDF-Fassungen gemeinsam durch das Dokument und erkenne eingefügte Seiten. Kommentare öffnen sich direkt an der Textstelle.</p>
    <a href="/toolkit/beispiele/#vergleich110">Zwei Einladungen vergleichen</a>`,
  '0.109.0': () => `<p>Prüfe in Write offene Zitate, Platzhalter und ungenutzte Quellen. Die Seitenleiste zeigt die Startseite einer App im Toolkit, bevor du ein Dokument öffnest.</p>
    <p>Für die neuen Windows-Funktionen in Taskleiste, Explorer und Dateiabgleich installiere das Setup. Das inkrementelle Update aktualisiert die Oberfläche.</p>
    <a href="/toolkit/beispiele/#arbeit91">Drei Fehler in einer Arbeit finden</a>`,
  '0.108.0': () => `<p>Wähle mit Umschalt + F8 zwei Dokumente als Paar. Mit F8 wechselst du zwischen beiden und schreibst an der letzten Bearbeitungsstelle weiter.</p>
    <a href="/toolkit/beispiele/#dokumentenpaar">Zwischen Write, Code und Notes wechseln</a>`,
  '0.107.0': () => `<p>Die lokale Bedienprüfung findet schwer erreichbare Bedienelemente und schwache Kontraste im geöffneten Dokument. Nach einem Dialog kannst du direkt an der vorherigen Stelle weiterarbeiten.</p>
    <a href="/#projekte97">Drei Aufgaben mit der Tastatur ausprobieren</a>`,
  '0.106.0': () => `<p>Prüfe vor dem Umzug fehlende Dateien und speichere korrigierte Verweise in einer neuen Projektkopie. Code aktualisiert die Vorschau bei einzelnen Änderungen gezielter.</p>
    <a href="/#umzug106">Transfer auswählen und mit zwei Projektpaketen üben</a>`,
  '0.105.0': () => `<p>Die klassischen Bedienicons sind zurück. Unter Einstellungen → Oberfläche kannst du Handstrich wählen. In Rechnungen stehen die Vorlagenfarben auch ohne ausgewähltes Objekt bereit. Die Steuerregel kommt vom Unternehmen und lässt sich für eine einzelne Rechnung ändern.</p>
    <a href="/#sternwarte94">Kopien und verknüpfte Karten in Notes, Boards und Flow ausprobieren</a>`,
  '0.104.0': () => `<p>Neue Handstrich-Symbole kennzeichnen Werkzeuge für Text, Tabellen und Gestaltung. Sieh dir in Present an, wie sich mehrere Klickgruppen überlagern. <a href="/#zeitsteuerung">Zwei Klicks ausprobieren</a></p>`,
  '0.103.0': () => `<p>Vergleiche Folie, Brief und Animation vor dem Übernehmen einer Projektvorlage. Schütze einzelne Gestaltungen vor Änderungen und prüfe den Textkontrast auf Fotos. Motion unterstützt jetzt bis zu 100 Ebenen.</p>`,
  '0.102.0': windows => `<p>Bearbeite große CSV-Dateien in einer Arbeitskopie und prüfe deine Änderungen vor dem Speichern. Rechnungen übernehmen Farben und Schriften aus deinem Standard. Lege die Steuerregel beim Unternehmen fest und ändere sie bei Bedarf auf der einzelnen Rechnung.</p>${windows==='0.102.0'?'<p>Das neue Windows-Setup räumt beim Wiederherstellen der App-Fenster das zusätzliche Toolkit-Symbol aus der Taskleiste.</p>':''}`,
  '0.101.0': windows => `<p>Gestalte Rechnungen mit eigenem Briefpapier aus Design. Richte Objekte an Hilfslinien aus und springe in Write von einer Quelle zu allen Zitaten. PDF speichert Prüfrunden und öffnet den ersten offenen Kommentar.</p>${windows?'<p>Für die neue Fenstersteuerung in Windows installiere einmal das Setup. Das inkrementelle Update bringt die Oberfläche auf den neuesten Stand.</p>':''}`,
  '0.100.0': () => `<p>In PDF kannst du ausgewählte Kommentare als Prüfrunde speichern und beim ersten offenen Punkt weitermachen. Erledigte Kommentare lassen sich wieder öffnen.</p>
    <a href="/#kommentare92">Kommentar in der Einladung zur Sternwarte ausprobieren</a>`,
  '0.99.0': windows => `<p>Das Hauptmenü bündelt den Einstieg in deine Dokumente. Die Starthilfe führt dich direkt zum passenden Werkzeug.</p>
    ${windows === '0.99.0' ? '<p>Nach einem unterbrochenen Update hilft dir Toolkit beim Neustart. Die Einstellungen zeigen die Versionen der Windows-App und der Oberfläche getrennt.</p>' : ''}`,
  '0.98.0': () => `<p>Wechsle direkt zwischen den zuletzt bearbeiteten Dokumenten. Das neue Hauptmenü, klarer gruppierte Werkzeuge und einheitliche Einstellungen erleichtern die Orientierung.</p>`,
  '0.97.0': () => `<p>Projektpakete nehmen gespeicherte Dokumente, Unterordner und Projektkopien offline mit. Prüfe vor dem Wechsel fehlende Medien und löse Namenskonflikte einzeln. Write und Code behalten ihre Tab-Reihenfolge beim Neustart.</p>`,
  '0.96.0': () => `<p>Die Exportprüfung zeigt mögliche Probleme und führt zur betroffenen Stelle. Die Komplettsicherung lässt sich im Hintergrund abbrechen. Code aktualisiert geänderte Vorschauabschnitte. Der Formatvergleich zeigt, was beim Austausch erhalten bleibt.</p>`,
  '0.95.0': () => `<p>Projektvorlagen bringen Farben, Schrift und Bewegung in Design und Motion. Present und Write übernehmen passende Teile. Vor dem Anwenden kannst du die Änderungen prüfen und anschließend im aktuellen Dokument gemeinsam zurücknehmen.</p>`,
  '0.94.0': () => `<p>Aus einer Notiz wird eine verknüpfte Karte und daraus ein Flow-Schritt. Kopien bleiben unabhängig. Große Boards zeichnen gezielt den sichtbaren Ausschnitt und seine Umgebung.</p>`,
  '0.93.0': () => `<p>Data erklärt Formelpfade und übergibt ausgewählte Zeilen an Rechnungen. Prüfe Centbeträge vor dem Export. Große CSV-Dateien haben eine eigene Analyseansicht.</p>`,
  '0.92.0': () => `<p>Offene PDF-Kommentare filtern, zur Markierung springen und erledigte Punkte wiederfinden. Die Vorschau der Sternwarte zeigt das Ergebnis direkt im Browser.</p>`,
  '0.91.0': () => `<p>Write prüft Verweise und Fußnoten vor der Abgabe. References führt doppelte Quellen zusammen. Die Lineale passen sich dem Zoom an. Für die neue Fensterverwaltung unter Windows installiere das vollständige Setup.</p><a href="/#arbeit91">Musterarbeit vergleichen</a>`,
  '0.90.0': () => `<p>Present bekommt eine Zeitleiste und eigene Vorlagen. Übertrage dein Profil offline mit einer .ktransfer-Datei. Die ZIP-Sicherung enthält zusätzlich einzeln lesbare Dokumentdateien. Installiere für die neue Fensterverwaltung und den Explorer-Zugriff einmal das Windows-Setup. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p><a href="/#zeitsteuerung">Zwei Klicks in Present ausprobieren</a>`,
  '0.89.1': () => `<p>Beim Export aller Appdaten siehst du den aktuellen Schritt, den Download des Windows-Setups und den Fortschritt der ZIP-Erstellung.</p>`,
  '0.89.0': () => `<p>Beim Gerätewechsel kannst du ein vorhandenes Profil nach Bestätigung ersetzen und den vorherigen Stand zurückholen. Die Seitenleiste bleibt bei kurzen Mausbewegungen offen. Die Befehlssuche führt zu Fundstellen in deinen Dokumenten.</p><a href="/#geraetewechsel">Gerätewechsel erklären lassen</a>`,
  '0.88.0': () => `<p>Speichere zusammengehörige Tabs als Gruppe. Übertrage Einstellungen und sichere deine Appdaten. Die Lineale passen sich dem Zoom an. Auf der Website kannst du jede App in einer eigenen Demo ausprobieren. Das Windows-Setup ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>`,
  '0.87.0': () => `<p>Prüfe vor dem Update den Speicherstand deiner Dateien. Auf der Website öffnet ein Klick auf eine App ihre Bildschirmaufnahme. Über „App öffnen“ geht es in den Editor.</p>`,
  '0.86.0': windows => `<p>Ordne Apps in eigenen Ordnern. Boards, Notes und Flow findest du unter „Weitere“. In Present zeigt die Galerie die Bewegungen vor dem Anwenden. In Write, Present und Data stellst du die Zellgröße direkt ein.</p>${windows==='0.86.0'?'<p>Für die neuen Windows-Taskleistensymbole brauchst du das Setup. Das unsignierte Paket kann eine Windows-Warnung auslösen.</p>':''}`,
  '0.85.0': windows => `<p>In Present startet der nächste Klick den nächsten Effekt. Laufende Animationen spielen weiter. Lass einzelne Buchstaben einfliegen, auftauchen oder springen. Mit einer Vorlage für die ganze Folie folgen die Elemente ihrer sichtbaren Position von oben nach unten und von links nach rechts.</p>
    ${windows==='0.85.0'?'<p>Für den lokalen SQLite-Index installiere einmal das neue Windows-Setup. Die neuen Present-Effekte bekommst du auch über das inkrementelle Update. Die Inhalte bleiben in IndexedDB. Windows kann beim unsignierten „Kulinna Toolkit Setup.exe“ einen unbekannten Herausgeber melden.</p>':''}`,
  '0.84.0': windows => `<p>Fahre im Toolkit über Write, Present, Data oder References, um den Inhalt vor dem Öffnen zu sehen. Mit der Tabulatortaste erhältst du dieselbe Vorschau.</p>
    <p>Beim Speichern unter einem neuen Namen folgt die automatische Sicherung der gewählten Datei. Beim Markieren im PDF erscheint „Kommentieren“ nach dem Loslassen.</p>
    ${windows==='0.84.0'?'<p>Für .NET 10 und die korrigierten Symbole in der Taskleiste installiere einmal „Kulinna Toolkit Setup.exe“. Das inkrementelle Update aktualisiert die Oberfläche. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>':''}`,
  '0.83.0': windows => `<p>Liquid Glass bringt Lichtkanten und durchscheinende Flächen in die Werkzeugleisten. Die Dokumente selbst bleiben klar lesbar.</p>
    <p>Plane ein Sommerfest in Boards, verknüpfe in Notes den Aufbauplan mit der Materialliste und entferne mit Flow doppelte Einträge. Im <a href="/#werkzeuge">Werkzeugfinder</a> kannst du alle drei Apps vor dem Öffnen ansehen.</p>
    ${windows==='0.83.0'?'<p>Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>':''}`,
  '0.82.0': windows => `<p>PDF-Kommentare bleiben mit der markierten Textstelle verbunden. Für ChatGPT und andere Textwerkzeuge kannst du die Kommentare mit Seitenzahlen als Textdatei exportieren.</p>
    <p>Toolkit öffnet deine zuletzt verwendete Datei mit einem Klick. In Documents behältst du beim Wechsel den Überblick über deine Ordner. Ein Rechtsklick in der Seitenleiste zeigt die Schließoptionen der App.</p>
    ${windows==='0.82.0'?'<p>Für die neue Windows-Dateiverwaltung ist das vollständige Setup erforderlich.</p>':''}`,
  '0.81.0': windows => `<p>Die Seitenleiste zeigt beim Wechsel zwischen Apps früher eine Vorschau. Ein kurzer Farbhinweis zeigt, welches Fenster du aktiviert hast.</p>
    <p>PDF-Kommentare lassen sich in anderen PDF-Programmen lesen. Bei externen Dateien kannst du vor dem ersten Speichern zwischen Original und Kopie wählen.</p>
    ${windows==='0.81.0'?'<p>Für die neuen Taskleistensymbole ist das Windows-Setup erforderlich. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>':''}`,
  '0.80.0': (windows) => `<p>Beim Drücken hebt die Seitenleiste die gewählte App sofort hervor. Vorlagen laden ihre Bilder beim Scrollen. In großen Notizsammlungen läuft die Suche im Hintergrund.</p>
    ${windows==='0.80.0'?'<p>Das Windows-Setup ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>':''}`,
  '0.79.0': (windows) => `
      <p>Beim Wechsel zwischen Dokumenten aktualisiert Toolkit gezielt die betroffenen Schaltflächen. Auch in Code bleiben unveränderte Werkzeuge beim Markieren in Ruhe.</p>
      <p>Ein kurzer Lichtreflex hebt die aktive App hervor. Bei reduzierter Bewegung bleiben die neuen Übergänge aus.</p>
      ${windows==='0.79.0'?'<p>Das Windows-Setup ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>':''}`,
  '0.78.0': (windows,browser) => `
      <p>Öffne Toolkit, um mit deiner Sitzung weiterzuarbeiten. Beim direkten Start von Write oder Code bleiben die Tabs der anderen Apps für später erhalten.</p>
      <ul><li>Klicke erneut auf Documents, um zur Startseite zurückzukehren.</li>
      <li>Ziehe das Fenster an einer freien Stelle der geöffneten Seitenleiste.</li>
      <li>Wenn ein Update bereitsteht, findest du „Alles speichern und aktualisieren“ oben in den Einstellungen.</li></ul>
      ${windows==='0.78.0'?'<p>Installiere das Windows-Setup für die neue Fenstersteuerung und den Start einzelner Apps über das Startmenü. Die Datei ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>':''}`,
  '0.77.1': () => `<p>Die horizontale Bildlaufleiste erscheint erst, wenn die Seite breiter als der Arbeitsbereich ist. Mit Umschalt und Mausrad kannst du auch bei ausgeblendeter Leiste seitlich scrollen.</p>${releaseNotes['0.77.0']()}`,
  '0.77.0': () => `
      <p>In PDF kannst du durch alle Seiten scrollen und markierte Stellen direkt kommentieren.</p>
      <ul><li>Markiere Text und wähle „Kommentar“ neben der Auswahl.</li>
      <li>Scrolle mit Umschalt seitwärts und mit Strg zum Zoomen. Halte die mittlere Maustaste zum Verschieben gedrückt.</li>
      <li>Bewege den Mauszeiger über Documents, um deine Ordner zu sehen.</li></ul>`,
  '0.76.0': (windows,browser) => `
      <p>In Boards, Notes und Flow gibt es neue Hilfen für deine Arbeit.</p>
      <ul><li>Boards hilft dir beim Anlegen der ersten Karte und zeigt, wie viele Aufgaben erledigt sind.</li>
      <li>Notes zählt Wörter und Zeichen und schätzt die Lesezeit.</li>
      <li>Flow führt dich mit Beispieldaten zur Vorschau. So kannst du das Ergebnis prüfen, bevor du eigene Dateien verwendest.</li></ul>
      ${supportsPlanning(browser) ? '<p><a href="/#mini-board">Boards und Notes am Beispiel eines Sommerfests ausprobieren</a></p>' : ''}
      ${supportsFlow(browser) ? '<a href="/#ablaeufe">Eine Helferliste mit Flow bereinigen</a>' : ''}`,
  '0.75.1': (windows,browser) => `
      ${windows==='0.75.1'?'<p><strong>Windows-Start reparieren</strong></p><p>Wenn Toolkit beim Start oder Öffnen einer Datei schließt, installiere das Windows-Setup 0.75.1. Es korrigiert den Zugriff auf den Autosave-Ordner. Ein reines Oberflächenupdate kann diese Programmdatei nicht ersetzen.</p>':''}
      ${releaseNotes['0.75.0'](windows,browser)}`,
  '0.75.0': (windows,browser) => `
      <p>Unter Einstellungen → Dokumente kannst du mit „Speicher prüfen“ einen Testtext lokal speichern und wiederherstellen. Der Bericht enthält keine Dokumentnamen oder Inhalte. Sichere wichtige Dateien weiterhin separat.</p>
      <p>Documents zeigt die Größe der Auswahl und verschiebt mehrere markierte Dateien gemeinsam. In Boards wiederholt Strg+Y eine rückgängig gemachte Änderung.</p>
      ${['0.75.0','0.75.1'].includes(browser)?'<p>Browser mit Web Locks halten die Arbeitsstände mehrerer Fenster beim Wiederherstellen getrennt.</p>':''}
      <a href="/#starthilfe">Dateien öffnen und speichern</a>`,
  '0.74.0': (windows,browser) => `
      <p>In Team teilst du lokale Projekte mit ausgewählten Geräten. Als Eigentümer vergibst du Lese- oder Bearbeitungsrechte und verteilst Updates manuell als verschlüsselte, signierte Dateien. Ein Widerruf lässt bereits verteilte Kopien bestehen.</p>
      ${supportsTeam(browser) ? '<a href="/#team">Gerät und Freigaben prüfen</a>' : ''}`,
  '0.73.0': (windows,browser) => `
      <p>Flow bereinigt Listen und wandelt Dateien mit Smart Export auch im Stapel um. In Forms erstellst du lokale Umfragen, sammelst Antworten als JSON-Dateien und wertest sie in Data aus.</p>
      ${supportsFlow(browser) ? '<a href="/#ablaeufe">Abläufe mit eigenen Daten ausprobieren</a>' : ''}`,
  '0.72.0': (windows,browser) => `
      <p>Die neue Animationsgalerie zeigt, wie sich räumlicher Zoom, verschiedene Bewegungsgeschwindigkeiten und Rhythmus auf eine Szene auswirken. Du kannst die Wiedergabe anhalten und einzelne Standbilder vergleichen.</p>
      ${supportsGallery(browser) ? '<a href="/#animationen">Animationen für Present und Motion ausprobieren</a>' : ''}`,
  '0.71.0': (windows,browser) => `
      <p>In References kannst du Quellen prüfen und in Write für deine Hausarbeit zitieren. Die PDF-App erkennt nach Zustimmung deutschen und englischen Text auf deinem Gerät.</p>
      ${supportsResearch(browser) ? '<a href="/#hausarbeit">Mit der Beispielbibliothek zur Hausarbeit</a>' : ''}`,
  '0.70.0': (windows,browser) => `
      <p>Mit Boards ordnest du Aufgaben auf einem Whiteboard und planst Projekte. Notes sammelt kurze Notizen und verknüpft zusammengehörige Themen.</p>
      ${supportsPlanning(browser) ? '<a href="/#mini-board">Boards und Notes ohne Konto ausprobieren</a>' : ''}`,
  '0.69.0': () => `
      <p>Ändere im Beispiel die Verkaufszahlen in Data und vergleiche die Auswirkungen auf das Diagramm in Present. Du kannst Werte direkt übernehmen, bestätigen, einfrieren oder als eigene Kopie bearbeiten.</p>
      <a href="/#diagramm">Verknüpftes Diagramm ausprobieren</a>`,
  '0.68.0': () => `
      <p>Die Startseite heißt jetzt Toolkit. Im Bereich Documents findest du deine Dateien und Ordner mit Vorschau.</p>
      <p>In Design kannst du unter „Einfügen“ mit „Marke &amp; Layout“ Farben und Schriften speichern, eine Farbvariante auf einer neuen Zeichenfläche anlegen und CSS-Variablen exportieren.</p>
      <p>Beim Wechsel zwischen Tabs bleibt der Arbeitsbereich im Blick. Den Zoom steuerst du über „Ansicht“.</p>
      <a href="/#marke">Farben und Schrift auf einer Vorlage vergleichen</a>`,
  '0.67.0': windows => `
      <p>Beim ersten Start kannst du deine Apps auswählen und einzeln ausprobieren. In den Einstellungen lässt sich die Einführung wiederholen.</p>
      <p>Im Explorer siehst du die Inhalte deiner Dokumente schon vor dem Öffnen. Mit einem Doppelklick öffnest du die Datei.</p>
      ${windows === '0.67.0' ? `<h3>Windows aktualisieren</h3>
      <p>Öffne den Updatehinweis über der Befehlssuche in der Seitenleiste. „Alles speichern und aktualisieren“ sichert deine Änderungen für den Neustart lokal. Externe Originaldateien bleiben unverändert.</p>
      <p>Für die neuen Symbole in der Windows-Taskleiste installiere das aktuelle Windows-Setup.</p>` : ''}`,
  '0.66.1': windows => `
      <p>„Alles speichern und aktualisieren“ sichert Änderungen für den Neustart lokal. Schließe offene Dialoge in allen Fenstern vor dem Update.</p>
      ${windows === "0.66.1" ? `<h3>Windows zeigt nur den Setup-Download?</h3>
      <p>Mit Version 0.59 bis 0.65 speicherst du deine Änderungen einmal selbst und klickst in den Einstellungen auf „Nach Updates suchen“. Wähle anschließend „Alles speichern und aktualisieren“.</p>
      <p>Wenn du das Windows-Setup 0.66.0 installiert hast oder die neue Fensterbewegung benötigst, speichere alle Dokumente, schließe das Toolkit und installiere einmal das Setup 0.66.1. Danach kannst du wieder direkt in der App aktualisieren.</p>` : ""}`,
  '0.66.0': windows => `
      <p>In Docs findest du Write, Present, Data und References zusammen. Von dort erreichst du den Explorer, deine Standards und Vorlagen.</p>
      <p>Die Apps folgen einer gemeinsamen Reihenfolge. In Code hast du mehr Platz für den Quelltext.</p>
      ${windows === "0.66.0" ? `<p>Für die sichtbare Fensterbewegung beim Ziehen an der Seitenleiste installiere einmal das neue Windows-Setup.</p>` : ""}
      <h3>Wann speichert das Toolkit?</h3>
      <p>Wenn du „Automatisch speichern“ aktivierst, sichert das Toolkit auch deine bisherigen Änderungen sofort. Die Einstellung gilt für das geöffnete Dokument, bis du es schließt.</p>
      <p>Bei einer externen Datei legst du zuerst über „Speichern unter“ eine Kopie in „Lokal“ an. Automatisch gespeichert wird diese Kopie. Die Originaldatei bleibt unverändert.</p>`,
  '0.65.0': () => `
      <p>Mit dem Schalter „Automatisch speichern“ entscheidest du für jedes offene Dokument einzeln, ob das Toolkit Änderungen lokal sichert. Die Einstellung gilt, bis du das Dokument schließt.</p>
      <p>Über die Befehlssuche öffnest du die „Speicherübersicht“. Dort siehst du, welche Dokumente im aktuellen Fenster noch ungesicherte Änderungen haben.</p>
      <h3>Eine externe Datei bearbeiten</h3>
      <p>Lege mit „Speichern unter“ zuerst eine Kopie in „Lokal“ an. Schalte dann „Automatisch speichern“ ein und bestätige mit „Aktivieren“. Die Originaldatei bleibt unverändert.</p>
      <h3>Weitere Änderungen</h3>
      <p>Beim Schließen fragt das Toolkit bei bereits gespeicherten Dokumenten nicht erneut nach. Die PDF-Verarbeitung lädt erst, wenn du sie brauchst.</p>`,
};
function portalReleases(browser, windows) {
  return [...new Set([browser,windows])].filter(version=>releaseNotes[version] || supportsStarterHelp(version))
    .sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
}

function repairNotice(windows) {
  return windows === '0.75.1'
    ? '<p>Toolkit schließt sich beim Start oder Öffnen einer Datei? Lade das Windows-Setup 0.75.1 herunter und führe es aus. Dafür kannst du Toolkit geschlossen lassen.</p>'
    : '';
}

function lesson(symbol, title, content) {
  return `<details class="portal-lesson" id="beispiel-${symbol}">
    <summary>${icon(symbol)}<span>${title}</span></summary>
    ${content}
  </details>`;
}

function move106() {
  const options = [
    ['file','Ein Projekt','Projektpaket','Kopiere ein Projekt mit Unterordnern und Dokumenten. Prüfe fehlende Dateien vor dem Export. Verknüpfungen zu externen Originalen enthalten keine Dateiinhalte.',
      'Documents → Projekte → Projektpaket exportieren','Projektpaket importieren','.kproject'],
    ['arrow','Mein ganzes Profil','Direkttransfer','Nimm Dokumente, Ablage und Einstellungen auf ein Gerät mit, auf dem Toolkit schon läuft. Auch für die Browser-App geeignet.',
      'Einstellungen → Konto und Updates → Gerätewechsel → Direkttransfer (offline)','Sicherung öffnen','.ktransfer'],
    ['download','Profil mit Windows-Setup','Vollständiges Archiv','Archiviere dein Profil zusammen mit dem Windows-Setup. Bewahre das ZIP unverändert auf. Für die Wiederherstellung wählst du die ganze ZIP-Datei.',
      'Einstellungen → Konto und Updates → Gerätewechsel → ALLE Appdaten Exportieren','Sicherung öffnen','.zip']
  ];
  return `<section class="portal-lessons" id="umzug106" aria-labelledby="move-title106">
    <h2 id="move-title106">Was möchtest du mitnehmen?</h2>
    <div class="picker106" role="group" aria-label="Umfang der Übertragung" hidden>
      ${options.map(([sign,label],i)=>`<button type="button" aria-pressed="${i===0}" aria-controls="move106-${i}">${icon(sign)}${label}</button>`).join('')}
    </div>
    ${options.map(([,label,name,info,from,to,ext],i)=>`<article id="move106-${i}" aria-label="${label}">
      <div><h3>${name} <span>${ext}</span></h3><p>${info}</p></div>
      <dl><dt>Auf dem bisherigen Gerät</dt><dd>${from}</dd>
      <dt>Auf dem neuen Gerät</dt><dd>${i===0?'Documents → Projekte':'Einstellungen → Konto und Updates → Gerätewechsel'} → ${to}</dd></dl>
    </article>`).join('')}
    <p class="notice106" role="status"></p>
    <details class="portal-help"><summary>Wiederherstellung mit zwei Testdateien üben</summary>
      <p>Beide Pakete enthalten nur eine Beispielnotiz der Sternwarte. Dein vorhandenes Projekt bleibt erhalten.</p>
      <ol>
        <li>Öffne in Documents → Projekte die Funktion „Projektpaket importieren“. Wähle die beschädigte Datei. Toolkit meldet eine falsche Prüfsumme und bricht den Import ab.</li>
        <li>Behalte bei echten Daten das Original. Kopiere das Paket erneut vom Quellgerät oder nutze eine intakte Sicherung. Ein Umbenennen repariert keine beschädigte Datei.</li>
        <li>Importiere jetzt das intakte Paket als neue Kopie. Öffne im Projekt „Sternwarte – Probe“ die Datei „Besuch.txt“ und prüfe den Treffpunkt am Nordtor.</li>
      </ol>
      <div class="samples106">
        <a class="portal-link portal-link--secondary" href="/muster/sternwarte-defekt.kproject" download>${icon('download')}Beschädigtes Testpaket</a>
        <a class="portal-link portal-link--primary" href="/muster/sternwarte-intakt.kproject" download>${icon('download')}Intaktes Testpaket</a>
      </div>
    </details>
  </section>`;
}

// Corrupt one payload byte only after the checksum was written.
async function sample106(damaged) {
  const enc = new TextEncoder();
  const data = enc.encode('Besuch der Sternwarte\nTreffpunkt am Nordtor um 20 Uhr.\n');
  const digest = bytes => crypto.subtle.digest('SHA-256',bytes);
  const sum = Array.from(new Uint8Array(await digest(await digest(data))),b=>b.toString(16).padStart(2,'0')).join('');
  const metadata = {name:'Sternwarte – Probe',documentWorkspaces:['text'],paths97:[[]],sums97:[sum]};
  const documents = [{name:'Besuch.txt',type:'text/plain',modified:1790812800000,size:data.length}];
  const manifest = enc.encode(JSON.stringify({projectId:'probe106',metadata,documents,records:[]}));
  const header = new Uint8Array(14);
  header.set(enc.encode('KPROJECT\x00\x01'));
  new DataView(header.buffer).setUint32(10,manifest.length);
  if(damaged)data[data.length-1]^=1;
  return new Blob([header,manifest,data],{type:'application/vnd.kulinna.project'});
}

function projects97() {
  const cases=[
    ['Schule','write','Klassenbesuch','Schreibe eine Einladung für den Besuch der Sternwarte am 12. September. Ergänze die Klasse und den Treffpunkt.','Klasse','8b','Treffpunkt','Haupteingang der Sternwarte','Die Führung beginnt um 20 Uhr. Plane eine Viertelstunde für das Treffen vorab ein.','TXT'],
    ['Studium','notes','Lesekarte','Erstelle eine Lesekarte zu Platons Höhlengleichnis. Halte den zentralen Gedanken und eine eigene Frage fest.','Eigene Zusammenfassung','Die Gefangenen halten die Schatten für die Wirklichkeit.','Frage fürs Seminar','Was lässt uns eine gewohnte Sicht auf die Welt ändern?','Formuliere in eigenen Worten. Buch und Abschnitt stehen bereits in der Karte.','MD'],
    ['Verwaltung','grid','Kostenplan','Plane den Druck der Einladungen. Wie viel bleibt von 300 € nach Druck und 25 € Versand übrig?','Anzahl','250','Bruttopreis je Stück in €','0,85','Multipliziere Stückzahl und Preis. Der Versand fällt einmal an. Rote Zahlen bedeuten, dass das Budget überschritten ist.','CSV']
  ];
  return `<section class="portal-lessons" id="projekte97" aria-labelledby="cases-title97">
    <h2 id="cases-title97">Drei Projekte zum Ausprobieren</h2>
    <p>Ändere die Beispieldaten und nimm dein Ergebnis als Datei mit.</p>
    <details class="trial107" hidden>
      <summary>Freiwilliger Bedienungstest</summary>
      <p>Wenn du zustimmst, zählt diese Seite deine aktive Zeit, geöffnete Hinweise und selbst markierte Fehlklicks. Die Messung endet beim ersten Export. Sie pausiert, wenn du die Aufgabe verlässt.</p>
      <p>Die Auswertung bleibt im Tab und enthält keine Eingaben. Du kannst sie als Datei mitnehmen oder jederzeit löschen. Alle Aufgaben funktionieren auch ohne Test.</p>
      <button type="button" data-consent107>Ich stimme zu und starte den Test</button>
      <p role="status" data-progress107></p>
      <button type="button" data-report107 hidden>${icon('download')}Messwerte als CSV</button>
    </details>
    <div class="choose97" hidden>
      ${cases.map(([group,symbol,title],i)=>`<button type="button" aria-controls="case97-${i}" aria-expanded="false">${icon(symbol)}<span>${group}<strong class="name97">${title}</strong></span></button>`).join('')}
    </div>
    ${cases.map(([group,,title,description,label,a,label2,b,hint,ext],i)=>`
      <div class="case97" id="case97-${i}" hidden>
        <div>
          <p>${description}</p>
          ${i===1?'<a href="/muster/platon.pdf">Musterarbeit lesen (PDF)</a>':''}
          ${[[label,a],[label2,b]].map(([key,value],k)=>`<label>${key}${i===1?`<textarea rows="3" maxlength="500" autocomplete="off">${value}</textarea>`:`<input autocomplete="off" maxlength="${i===2?(k?9:6):240}" value="${value}" ${i===2?(k?'inputmode="decimal"':'inputmode="numeric"'):''}>`}</label>`).join('')}
          <details><summary>Hinweis zur Aufgabe</summary><p>${hint}</p></details>
        </div>
        <div>
          <div class="paper97"><strong class="name97">${title}</strong><div></div></div>
          <p role="alert" hidden></p>
          <button type="button" data-export97>${icon('download')}Als ${ext} exportieren</button>
          <p role="status"></p>
          <details class="metrics97" hidden><summary>Testdetails</summary>
            <button type="button" data-miss97>${icon('add')}Fehlklick zählen</button>
            <p aria-live="polite">Zeit und Hilfen siehst du nach dem Export.</p>
          </details>
        </div>
      </div>`).join('')}
    <noscript>Für die interaktiven Projekte brauchst du JavaScript. <a href="#formate96">Zu den Beispieldateien</a></noscript>
    <details class="report97"><summary>Wie wurden die Aufgaben getestet?</summary>
      <p><strong>Automatisierte Prüfung</strong> · Alle neun Dateien mit geänderten Beispielen aus Schule, Studium und Verwaltung wurden in Chromium bei 320, 390 und 1.280 Pixeln Breite geprüft.</p>
      <p><strong>Freiwillige Tests</strong> · Es liegen noch keine Ergebnisse aus Tests mit Personen vor. Ob die Aufgaben ohne Hilfe gelingen, bleibt offen.</p>
      <p>Die Messung endet bei der Übergabe an den Browser. Ob du die Datei anschließend speicherst, kann die Seite nicht prüfen.</p>
    </details>
  </section>`;
}

// Reuse the versioned app captures and editor URLs from the app shelf.
function productTour(revision) {
  const chapters = [
    {
      area: 'writer', lead: 'Der rote Faden', accent: 'bleibt im Blick.',
      copy: 'Mach aus deinen Notizen einen Bericht. Mit einem Klick in die Gliederung springst du zum passenden Kapitel.',
      detail: '<div class="tour-paper"><small>Stadtarchiv Westkai &nbsp; / &nbsp; Projektvereinbarung</small><b>Stimmen vom Westkai</b><i></i><i></i><i></i></div>'
    },
    {
      area: 'slides', lead: 'Ein Auftritt', accent: 'in deinem Takt.',
      copy: 'Erst das Bild, dann die Überschrift. Wähle für jedes Element, wann es erscheint und wie lange die Animation dauert.',
      detail: '<div class="tour-poster"><b>Raumzeichen</b><span>Entwurf und Art Direction</span><i></i><i></i><i></i><i></i></div>'
    },
    {
      area: 'data', lead: 'Wo bleibt', accent: 'das Budget?',
      copy: 'Markiere die Spalten für Plan und Ist. Im Diagramm erkennst du, welche Posten teurer waren als geplant.',
      detail: '<div class="tour-bars"><b>Plan und Ist</b><span>Projektbudget</span><div><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>'
    },
    {
      area: 'references', lead: 'Die Quelle', accent: 'zur Hand.',
      copy: 'Sammle Bücher, Artikel und Webseiten. Wähle deinen Zitierstil und füge den fertigen Beleg in deine Arbeit ein.',
      detail: '<div class="tour-quote"><i>“</i><span>APA 7</span><b>WHATWG. (o. D.).<br><em>HTML Living Standard.</em></b></div>'
    }
  ];
  return chapters.map(({area,lead,accent,copy,detail}) => {
    const {asset,name,screenshot} = portalApps.find(app=>app.area===area);
    return `<section class="product-story" id="tour-${asset}" aria-labelledby="title-${asset}">
      <div class="tour-copy">
        <p class="tour-name"><img src="${assetRoot}apps/${asset}.svg?v=${revision}" alt="" width="58" height="58" loading="lazy">${name}</p>
        <h2 id="title-${asset}">${lead} <span>${accent}</span></h2>
        <p>${copy}</p>
        ${link('/toolkit/studio/#app='+area+'&amp;editor=1', name+' ausprobieren','play','quiet',` data-tour-app="${area}"`)}
      </div>
      <div class="tour-visual">
        <img sizes="(max-width: 800px) 90vw, min(52vw, 740px)" srcset="${previewSet(asset, revision)}" src="${assetRoot}apps/${asset}.webp?v=${revision}" width="1920" height="1080" alt="${screenshot}" loading="lazy" decoding="async">
        <div class="tour-detail" aria-hidden="true">${detail}</div>
      </div>
    </section>`;
  }).join('');
}

function connectedExample(revision) {
  return `<section id="zusammenspiel" aria-labelledby="together-title">
    <h2 id="together-title">Von der <span>Tabelle</span> zur <span>Folie.</span></h2>
    <p>Die Sternwarte hat 200 Plätze pro Abend. Wie sieht die Folie aus, wenn am Freitag nur noch 15 Plätze frei sind?</p>
    <div class="night-example">
      <div class="night-input">
        <h3><img src="${assetRoot}apps/data.svg?v=${revision}" alt="" width="36" height="36" loading="lazy">Data</h3>
        <div class="night-source">
          <div class="night-control">
            <label for="night-guests" id="night-day">Gäste am Freitag</label>
            <span class="night-value">
              <input id="night-guests" type="number" inputmode="numeric" min="0" max="200" value="120" aria-describedby="night-note" required disabled>
              <span aria-hidden="true" hidden>%</span>
            </span>
          </div>
          <table aria-label="Kartenverkauf der Sternwarte">
            <thead>
              <tr aria-hidden="true"><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr>
              <tr><td aria-hidden="true">1</td><th scope="col">Tag</th><th scope="col">Gäste</th>
                <th scope="col" aria-label="Freie Plätze"><span>Freie Plätze</span><span class="short-heading">Frei</span></th>
                <th scope="col" aria-label="Auslastung"><span>Auslastung</span><span class="short-heading">Belegt</span></th>
              </tr>
            </thead>
            <tbody>${attendanceDays.map(([day,n],i)=>`
              <tr${i===0?' data-active':''}>
                <td aria-hidden="true">${i+2}</td>
                <th scope="row"><label for="guests-${i}">${day}</label></th>
                <td><input id="guests-${i}" data-guests type="number" inputmode="numeric" min="0" max="200" step="1" value="${n}" required disabled
                  aria-label="Gäste am ${day}" aria-describedby="night-note"></td>
                <td><input id="free-${i}" data-free type="number" inputmode="numeric" min="0" max="200" step="1" value="${200-n}" required disabled
                  aria-label="Freie Plätze am ${day}" aria-describedby="night-note"></td>
                <td class="night-percent"><input id="occupancy-${i}" data-occupancy type="text" inputmode="decimal" value="${n/2}" required disabled
                  aria-label="Auslastung am ${day} in Prozent" aria-describedby="night-note"><span aria-hidden="true">%</span></td>
              </tr>`).join('')}
            </tbody>
          </table>
          <div class="night-range">
            <span aria-hidden="true">0</span>
            <span class="night-rail">
              <input id="night-slider" type="range" min="0" max="200" step="1" value="120" aria-controls="guests-0" aria-labelledby="night-day" aria-describedby="night-note" disabled>
              <span aria-hidden="true" class="night-meter"></span>
            </span>
            <span aria-hidden="true">200</span>
          </div>
          <p id="night-note" role="status">Wähle eine Zahl in der Tabelle. Du kannst sie eintippen oder mit dem Regler ändern.</p>
        </div>
        <fieldset class="night-layout">
          <legend>Folienlayout</legend>
          <label><input type="radio" name="night-layout" value="standard" checked> Klassisch</label>
          <label><input type="radio" name="night-layout" value="focus"> Zahlen im Fokus</label>
        </fieldset>
      </div>
      <div class="night-slide">
        <h3><img src="${assetRoot}apps/present.svg?v=${revision}" alt="" width="36" height="36" loading="lazy">Present</h3>
        <div class="night-poster">
          <b>Sternennacht</b>
          <time datetime="2027-09-10T20:00">10.–12. September 2027 · 20 Uhr</time>
          <svg class="look-scene" data-slide-scene="sun" viewBox="0 0 640 360" aria-hidden="true">
            <defs>
              <linearGradient id="sunset-disc" x2="0" y2="1">
                <stop stop-color="#fffad9"/><stop offset="1" stop-color="#ffac66"/>
              </linearGradient>
            </defs>
            <circle cx="512" cy="155" r="77" fill="url(#sunset-disc)"/>
            <path fill="#f98383" d="M288 169l88-4 86 5 71-1-47 4-77-1zM521 139l60-5 59 1v5z"/>
            <path fill="#ad527b" d="M0 214L118 180 231 204 378 178 452 204 550 180 577 185 640 165V360H0Z"/>
            <path fill="#583060" d="M0 194Q174 179 315 230T640 199V360H0Z"/>
            <g fill="#221337">
              <path d="M0 242Q175 226 328 275C466 322 510 232 640 241V360H0Z"/>
              <path d="M490 278v-44a32 32 0 0 1 64 0v44zM532 209l39-31 9 12-39 29z"/>
              <path d="M486 236h72" stroke="#fd9b83" stroke-width="2"/>
              <path d="M499 248h5v9h-5zM511 248h5v9h-5z" fill="#ffdb8d"/>
            </g>
          </svg>
          <svg class="look-scene" data-slide-scene="ice" viewBox="0 0 640 360" aria-hidden="true">
            <defs>
              <linearGradient id="polar-veil" x1="0" x2=".28" y1="0" y2="1">
                <stop stop-color="#05e4dc" stop-opacity="0"/><stop offset=".66" stop-color="#04dea6" stop-opacity=".45"/>
                <stop offset="1" stop-color="#d0ff9a"/>
              </linearGradient>
            </defs>
            <g fill="url(#polar-veil)">
              <path d="M210-40H660V95C556 86 532 208 401 128S350 35 210-40Z"/>
              <path d="M336-30H640V34C470 30 543 175 395 103Q362 77 336-30Z"/>
              <path d="M485-5H640V155Q602 125 534 153T485-5Z" opacity=".58"/>
            </g>
            <path d="M0 277L209 166 294 208 335 192 396 232 497 122 531 171 542 159 640 236V360H0Z" fill="#316382"/>
            <path d="M497 122L448 211 486 187 498 214 508 199 531 215 512 174 540 191Z" fill="#afebe4"/>
            <path d="M497 122L493 169 461 195 472 176 431 194Z" fill="#effffa"/>
            <path d="M0 226L211 208 392 290 478 254 541 197 583 210 640 178V360H0Z" fill="#0c3950"/>
            <path d="M0 264Q131 233 385 317L471 304 518 279 540 269 540 238 533 240 544 207 555 240 548 238 548 266 565 260 559 260 570 222 565 224 576 187 589 224 584 222 595 255 586 255 640 223V360H0Z" fill="#062039"/>
          </svg>
          <svg class="look-scene" data-slide-scene="blue" viewBox="0 0 640 360" aria-hidden="true">
            <defs>
              <linearGradient id="twilight-orb" x2=".75" y2="1">
                <stop stop-color="#ffe2f7"/><stop offset=".55" stop-color="#ad9dff"/><stop offset="1" stop-color="#4949b2"/>
              </linearGradient>
            </defs>
            <g transform="rotate(-28 506 145)">
              <ellipse cx="506" cy="145" rx="131" ry="23" fill="none" stroke="#a99ffb" stroke-width="8"/>
              <circle cx="506" cy="145" r="77" fill="url(#twilight-orb)"/>
              <path d="M375 145a131 23 0 0 0 262 0" fill="none" stroke="#ffdef8" stroke-width="8"/>
              <ellipse cx="506" cy="145" rx="145" ry="29" fill="none" stroke="#f8eeff" stroke-width="1.5" stroke-dasharray="228 230"/>
            </g>
            <path fill="#f8faff" d="M406 45l3 13 13 3-13 3-3 13-3-13-13-3 13-3zM588 198l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/>
            <path d="M0 247Q146 186 320 271T640 214V360H0Z" fill="#37398c"/>
            <path d="M0 217Q129 318 348 296T640 267V360H0Z" fill="#18194c"/>
          </svg>
          <div class="night-chart" role="list" aria-label="Gäste pro Abend">
            ${attendanceDays.map(([day,n],i)=>`<div role="listitem"><button type="button" aria-controls="guests-${i}" aria-label="Gäste am ${day} bearbeiten"><abbr title="${day}">${day.slice(0,2)}</abbr><i aria-hidden="true"></i><span>${n}</span></button></div>`).join('')}
          </div>
        </div>
      </div>
    </div>
    <div class="look-tour" id="gestaltung">
      <fieldset>
        <legend>Folienvorlage</legend>
        <label><input name="look-style" type="radio" value="sun" checked>Abendrot</label>
        <label><input name="look-style" type="radio" value="ice">Polarlicht</label>
        <label><input name="look-style" type="radio" value="blue">Blaustunde</label>
      </fieldset>
      <nav aria-label="Mit den Beispieldaten weiterarbeiten">
        <a download="Sternennacht.pptx" href="data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,UEsDBBQAAAAIAGJcIl7Gr8RntAEAALoMAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbM2XyU7DMBCG7zxFlEsOqHHZFzXlwHJiqQQ8gEmmrcGxLc+00Ldnki6q2FKWCl8S2TPz/58nUTTpnLyUOhqDR2VNlmyl7SQCk9tCmUGW3N9dtA6TCEmaQmprIEsmgMlJd6NzN3GAERcbzOIhkTsWAvMhlBJT68BwpG99KYmXfiCczJ/kAMR2u70vcmsIDLWo0oi7nTPoy5Gm6PyFt2uQ+EGZODqd5lVWWSyd0yqXxGExNsUbk5bt91UOhc1HJZekzgPyvU4vNS8VS/lbIOKDYSw+NH10MHjjqsqKug58XONB4/dIZ61IubLOwaFyuMkJnzhUkc8NZnU3/Ai9KiDqSU/XsuQswc3oeetQcH76tUpzQ6ECKqBoOZYETwoWzF9659bD983nPaqqV3R0jkT11GvbXx/33fszE16FYF63DoiFdimVaYJBzZuXcmJHhMuLrb8mW9L+MVM7RKgQO7UdINNOgEy7ATLtBci0HyDTQYBMhwEyHf0305VEnqtwebGeb+ZUeyWmGc16OJoISD5ouKWJhj8fQpakGyl4EIfp9fdtqGWaHMcKntcyei2E5wSi/vXovgJQSwMEFAAAAAgAYlwiXvENN+wAAQAA4QIAAAsAAABfcmVscy8ucmVsc62Sz04DIRCH7z4F2QunLttqjDFlezEmvRlTH2CE6S51gQlMTfv2ool/arZNDz3C/PjmG2C+2PlBvGPKLgYtp3UjBQYTrQudli+rx8mdFJkhWBhiQC33mOWivZo/4wBczuTeURYFErKuema6VyqbHj3kOhKGUlnH5IHLMnWKwLxBh2rWNLcq/WVU7QFTLK2u0tJOK7HaE57Djuu1M/gQzdZj4JEW/xKFDKlD1hURK0qYy+ZXui7kSo0Lzc4XOj6s8shggUFxv/WvAdzwa2OjeUqxhH5q9YawOyZ0fVkhExNOqPTHxA7ziNZn4tQN3VzyyXDHGCza00pA9G2kDn5m+wFQSwMEFAAAAAgAYlwiXosU/ON5AQAA2wIAABEAAABkb2NQcm9wcy9jb3JlLnhtbI2SzU7DMBCE7zxF1EtOqeMWSomSIAHiBBJSi0DcjL1NDYlt2dumeXucpE356YFbVjP7aTyb9HpXlcEWrJNaZSEdx2EAimshVZGFz8v7aB4GDpkSrNQKsrABF17nZyk3CdcWnqw2YFGCCzxIuYSbbLRGNAkhjq+hYm7sHcqLK20rhn60BTGMf7ICyCSOZ6QCZIIhIy0wMgNxtEcKPiDNxpYdQHACJVSg0BE6puToRbCVO7nQKd+clcTGwEnrQRzcOycHY13X43raWX1+Sl4fHxbdUyOp2qo4jPJU8AQllkC6T7d5/wCO/cAtMNTWD77ET2hqbYXrJQGOW2nQHyMvQIFlCCLYOH+NwDS41ioyBncp+eVtSSVz+OgPt5Igbpp8gbCF4JYp1aTkr9xuWNjK9u457RzDmO5b7JP6AP71Sd/VQXmZ3t4t70f5JKbTKKbR5HIZXyX0PKGztzbdj/0jsNoH+D/xIrmYfyMeAF1+7uGFto3vjvz5H/MvUEsDBBQAAAAIAGJcIl6e0I557wEAAG0EAAAQAAAAZG9jUHJvcHMvYXBwLnhtbJ1UwY7TMBC9I/EPlk9waJNChVDlZgVdrXqgNFKzy3mwJ42FY0e26W75eiYJyaZQIUFO7808vRnP2BE3T7VhJ/RBO7vmi3nKGVrplLbHNb8v7mbvOQsRrALjLK75GQO/yV6+ELl3DfqoMTCysGHNqxibVZIEWWENYU5pS5nS+RoiUX9MXFlqibdOfq/RxuRNmr5L8CmiVahmzWjIe8fVKf6vqXKy7S88FOeG/DJRuAim0DVmC5E8E/HFeRWyVCQ9EB+axmgJkaaR7bT0Lrgysh1IbaMLFcvdI/rcERPJVEvjwEDlO3bXdZft7SxIj2jZoXKP7NVy9fa1SK4IRQ4ejh6aqmtlwsTBaIVd9BcSn13sAz0QW60U2mfdBRe73cbopksMUBwkGNzQeLISTECyHgNii9CuPgftSXmKqxPK6DwL+gctf8nZVwjYDnXNT+A12Mh7WU86bJoQfVbQwsh75B2cyqZYL9u99OCvwt6rOx0rdDQY/qFEer1EMh6T8OUA+hL7klYSr8xjMZ1H1wOfdLnvLia7Poih3m8VdmDhiG1iRBtXN2DPFBrRJ22/hfumcLcQcdjiZVAcKvCo6FmMWx4DYksNe0P6j9R9e+hLPtKwqcAeUQ0WfybaB/PQ/z2yxXKe0tc9jCHW3vfhWWc/AVBLAwQUAAAACABiXCJe5+OIbEACAAC1DAAAFAAAAHBwdC9wcmVzZW50YXRpb24ueG1s7ZfbjtowEIbv+xSWb3JRsTmQExFhpW6FVIlKaGEfwJsMEK1jR7ZDYZ++djAkUFXaB8id7fnnn8lny3Lmz6eaoiMIWXGWO/6T5yBgBS8rts+dt+1ykjpIKsJKQjmD3DmDdJ4X3+ZN1giQwBRROhNpFyYzkuODUk3murI4QE3kE2+A6diOi5ooPRV7txTkj3avqRt4XuzWpGLY5ouv5PPdrirgJy/aWpe/mAigXR/yUDXy6tZ8xW34FfctSXKETfsuQS05UzLHPkakVfyF1yZJrqtCtXqQYw8vNA9Jy99EKhC/ypVUDyuoKnMc+GESptM4TDESmVnRER+7i7n7n/T78cUkigfZSZ891G4+UXHSHQf+zI9nEUbFOcdxGqWe52Gkzg3kWBYCgIWnqbFoMsYVSJt3U5q0mR+GZtKpStiRlqotnNRGnSks5sSsrdfCjl7XAlGiDw8GNnnbdO0NJfRI/UZraiJWhhwidM9yTDHSmi1533zmOIySwFQXinYSICv2Q3x0O2D2mdmpDh10KX2Y1i0rlIkPupDayU+NzwcIZmB4XheXnFblsqK0m5ijAS9UoCPR1dTJty3fqbqqHbcdKTS77zWbUGWUJAPyEAByCRTyIVDIHserweHeeFg0QY/mCmHkE/R8pj2fy7Ec+VygWD5hz8efJn48ArpSsYCiAaA0SNMR0JWKBRT3gIIgjb0R0JWKBZQMACXhdLyjb1QsoLQHZOiMl/SNigU0GwCKo2S8pG9Uuqfsv09M9/5nY/EXUEsDBBQAAAAIAGJcIl5SnFDJHAEAAHEEAAAfAAAAcHB0L19yZWxzL3ByZXNlbnRhdGlvbi54bWwucmVsc62UwU7DMAyG7zxFlEtONO2AgdDSXRDSDkiIjQfIWreNSJMoDoO9PRFMW1ttFYce/dv+/cmKs1h+t5rswKOyRrAsSRkBU9hSmVqw983z9QMjGKQppbYGBNsDsmV+tXgDLUPswUY5JNHEoKBNCO6RcywaaCUm1oGJmcr6VoYY+po7WXzIGvgsTefcdz1o3vMkq1JQvyozSjZ7B//xtlWlCniyxWcLJpwZwVGrEl4kBvDRVvoagqAdsVeRJdGf8vNYsymxnFcmDlxDCHHteEIbJIaFWbJV5hLhzbSEgK/euh7bQRpb0+2UEDsFXwOIozQGcTclRIi9cAL4Df/E0fcyn5RBbjWsw15DZxUdcQzkfvJ7GlzSQT1ug/d+ivwHUEsDBBQAAAAIAGJcIl5cnEcURAEAAIkCAAARAAAAcHB0L3ByZXNQcm9wcy54bWy1kstOwzAQRfdI/EPkvWs7SfNSkyppgoTEggV8gJU4raX4Idt9IMS/E0IKFDbdsJvR6N45dzSr9UkM3oEZy5XMAVlg4DHZqo7LbQ6en+5gAjzrqOzooCTLwQuzYF3c3qx0pg2zTDrqRumj8UYjaTOag51zOkPItjsmqF0ozeQ465UR1I2t2aLO0OO4QAzIxzhCgnIJZr25Rq/6nresVu1ejACfJoYNE4ndcW3Pbvoat585LpCKMSQ7uQfr5srbG56D1yaONk0aljDCwQaGJPRhlTYVjGoSxBgTXPrx24eahFnHbUtNdy/oljUddzV19AxHwj94grdGWdW7RavEnBNpdWRGKz5FJXi+14EOOcAAFSs0wV0y1gEpceSXME6TEoaBn8KyqmtYVWWyjCIfLwn+YmQ93Q9uYqw1/y889H1N9Pt7indQSwMEFAAAAAgAYlwiXmczJo2bAQAAggMAABEAAABwcHQvdmlld1Byb3BzLnhtbI1TwU7jMBC9r8Q/WL6DkwhCiZpyQXBBWqSGvRtnmho5tuVxS8vX7yRuaQs9cJs343l+b8ae3m96w9YQUDtb8/wq4wyscq22Xc1fm8fLCWcYpW2lcRZqvgXk97OLP1NfrTV8vARGBBYrWfNljL4SAtUSeolXzoOl2sKFXkaCoRNtkB9E3BtRZFkpeqkt3/WH3/S7xUIreHBq1YONiSSAkZHE41J73LP537D5AEg0Y/epJCMx/iN3NUfTNstV/2alNkOGz8i4HUhG+BIGTDzRBWifYREZftIYb8oi4+K41jg/lu6uy3IsiZ88aHQLB6jmpk2IoZW+cU9BtzWnDSX49+0dVES6blSldmfXMsyVNLDP4wBmU1nhhg0rLq45I5o8G2VQensmLb76fOWC7rRlm5pf5jd5wdl2iChI59RBcbciA88Yv2JGvTRi2oYLn5x5R2qLvNzNJh1Jyclkf++BRBzPIGk6nZB1EbCBTTwa2tE4vxknZ+eMn6bPG89G09l3x+KshI7WNPdS0Utnippv6TEQgdruw8SSvs/sP1BLAwQUAAAACABiXCJekwptdSEGAADnHQAAFAAAAHBwdC90aGVtZS90aGVtZTEueG1s7VlNb9s2GL4P2H8gdG9l2VbqBHWK2LHbrU0bJG6HHmmJlthQokDSSXwb2uOAAcO6YZcBu+0wbCvQArt0vyZbh60D+hf26sMyZdOJ02ZbgdYHm6Se9/uDpHz12nHE0CERkvK4bTmXaxYiscd9Ggdt6+6gf6llIalw7GPGY9K2JkRa1zY//OAq3lAhiQgC+lhu4LYVKpVs2Lb0YBnLyzwhMTwbcRFhBVMR2L7AR8A3Yna9VluzI0xjC8U4ArZ3RiPqETRIWVqbU+Y9Bl+xkumCx8S+l0nUKTKsf+CkP3Iiu0ygQ8zaFsjx+dGAHCsLMSwVPGhbtexj2ZtX7ZKIqSW0Gl0/+xR0BYF/UM/oRDAsCZ1+c/3Kdsm/nvNfxPV6vW7PKfllAOx5YKmzgG32W05nylMD5cNF3t2aW2tW8Rr/xgJ+vdPpuOsVfGOGby7gW7W15la9gm/O8O6i/p2tbnetgndn+LUFfP/K+lqzis9AIaPxwQI6jWcZmRIy4uyGEd4CeGuaADOUrWVXTh+rZbkW4Qdc9AGQBRcrGiM1ScgIe4DrYkaHgqYC8AbB2pN8yZMLS6ksJD1BE9W2Pk4wVMQM8ur5j6+eP0Wvnj85efjs5OEvJ48enTz82UB4A8eBTvjy+y/+/vZT9NfT714+/sqMlzr+958+++3XL81ApQNffP3kj2dPXnzz+Z8/PDbAtwQe6vABjYhEt8kR2uMR2GYQQIbifBSDEFOdYisOJI5xSmNA91RYQd+eYIYNuA6pevCegC5gAl4fP6govB+KsaIG4M0wqgB3OGcdLow23Uxl6V4Yx4FZuBjruD2MD02yu3Px7Y0TSGdqYtkNSUXNXQYhxwGJiULpM35AiIHsPqUVv+5QT3DJRwrdp6iDqdElAzpUZqIbNIK4TEwKQrwrvtm5hzqcmdhvk8MqEqoCMxNLwipuvI7HCkdGjXHEdOQtrEKTkvsT4VUcLhVEOiCMo55PpDTR3BGTiro3oXuYw77DJlEVKRQ9MCFvYc515DY/6IY4Sow60zjUsR/JA0hRjHa5MirBqxWSziEOOF4a7nuUqPPV9l0ahOYESZ+MhakkCK/W44SNMImLJl9p1xGN3/fulXv3lqDG4pnv2Mtw8326y4VP3/42vY3H8S6Bynjfpd936XexSy+r54vvzbN2bOuH7oxNtPQEPqKM7asJI7dk1sglmOf3YTGbZETlgT8JYViIq+ACgbMxElx9QlW4H+IExDiZhEAWrAOJEi7hmmEt5Z3dVSnYnK250wsmoLHa4X6+3NAvniWbbBZIXVAjZbCqsMaVNxPm5MAVpTmuWZp7qjRb8ybUDcLpawVnrZ6LhkTBjPip33MG07D8iyFyalqMQuwTw7Jmn9P4V7zpnkuJi3FybcHJ9mI1sbg6Q0dta92tuxbycNK2RnBsgmGUAD+ZdhrMgrhteSo38OxanLN43ZxVTs1dZnBFRCKk2sYyzKmyR9PXKvFM/7rbTP1wMQYYmslqWjRazv+ohT0fWjIaEU8tWZlNi2d8rIjYD/0jNGRjsYdB72aeXT6V0Onr04mA3G4WiVct3KI25l/fFDWDWRLiIttbWuxzeDYudchmmnr2Et1f05TGBZrivrumpJkL59OGn92eYBcXGKU52ra4UCGHLpSE1OsL2PczWaAXgrJIVUIsfRmd6koOZ30r55E3uSBUezRAgkKnU6EgZFcVdp7BzKnr2+OUUdFnSnVlkv8OySFhg7R611L7LRROu0nhiAw3HzTbVF3DoP8WH1yar7XxzAQ1z7P5NbWmr20F62+mwiobsCaubra47i7deea32gRuGSj9gsZNhcdmx9MB34Poo3KfR5CIl1pF+ZWLQ9C5pRmXsvqvTkGtJfG+yLOj5uzGEmefLu71ne0afO2e7mp7sURt7R6SzRb+lOLDByB7G643Y5avyARm+WBXZAYPuT8phkzmLSF3xLSls3iPjBD1j6dhnfNo8a9PuZnv5QJS20vCxtmEBX62iZTE9bOJS4rpHa8kzm5xJgZsJjnH51EuW2TpKRa/ictWUN7sMmP2ruqyFQL1Gi5Tx6e7rPCUbUo8cqwE7k7/xoL8tWcpu/kPUEsDBBQAAAAIAGJcIl7Y/Y2PpQAAALYAAAATAAAAcHB0L3RhYmxlU3R5bGVzLnhtbA3MSQ6CMBhA4b2Jd2j+fS1DUSQUwiArd+oBKpQh6UBooxLj3WX58pIvzT9KopdY7GQ0A//gARK6Nd2kBwaPe4NjQNZx3XFptGCwCgt5tt+lPHFPeXOrFFfr0KZom3AGo3NzQohtR6G4PZhZ6O31ZlHcbbkMpFv4e9OVJIHnHYnikwbUiZ7BN6qCIKK0wKfL5YhpSANcejTGcVTW1bmp/SosfkCyP1BLAwQUAAAACABiXCJepi2iNe4GAADSLgAAIQAAAHBwdC9zbGlkZU1hc3RlcnMvc2xpZGVNYXN0ZXIxLnhtbO1a727jNhL/fk8h6D7kw8EriSL1x1iniJ11b4F0GzTpA9ASbetCSzqKTpM9FNh36Bv0Ldr7do+yT3JDSrRkx4kTrNOu7wwsLGo4Gs7Mb2ZITvbtN3cLbt0yUWVFPjjx3rgnFsuTIs3y2eDkx+txLzqxKknzlPIiZ4OTe1adfHP6l7dlv+Lpd7SSTFggIq/6dGDPpSz7jlMlc7ag1ZuiZDnMTQuxoBJexcxJBf0JRC+4g1w3cBY0y+3me/Gc74vpNEvYeZEsFyyXtRDBOJWgfjXPyspIK58jrRSsAjH66zWVTsG+5Iqn6jmZ1b8/sKmVpXcD23NdDzhoX0tmIy6sW8oH9mTm2c7pW6dhbkbq46q8FoypUX77rSivykuhV/hweylAJoi0rZwu2MBWAvREw+bUH+mBs/H5zAxp/24qFuoJ7rFAQ9e27tWvo2jsTlpJTUxaajL/fgtvMn+3hdsxCzidRZVVtXIPzUHGnOtMcmZdcpqwecFTiBVvZaHRvSoviuSmsvICbFOuqE1dcdT2q2c5t+R9CWKlEmsbl6hJp6tItd0rmISAsDYXhTjwo3X/RAjFgdvY7XnYd91162m/FJX8lhULSw0GtmCJ1IFAby8qWbMaFq1S1Sgk74ZFeq84J/AEJ0HCwffzQny0Lf4+rwZ27GEMa0v9ojW1LdGdmazNSD4quEaJ5gnIGdiJFFqXHOL7bCmLadZoVC+ppnglr+Q9Z9rsUv1osgCFOIV8t1ne+/HKtqqFHHFG81VYyNMRz5IbSxYWSzNpNXmvYYDqACLVQlIvp0WyPL2kgv6wIblxkfaN8YljAunxcPJX4aSw6kYT2kc0KQfZTWp/SVB5ED3IdZ+IKkwQiQP/64+qFwdSqZC+5auI+cLAUt7TcVWtBZZjVltb0nvhklcsKfLU4uyW8WeIRy8Ufz3PxPOl+y+UPi6WQs6fLR6/VHw23Sp93ymNTUqfU7m+Qfj7SOlUgnUfIRconzapjb4ktQOfwL+N1Eae769S2w+Ih8jXn9lr+4XTTWY9vuWeih3KZxAVXCubsqkCXbnTU/7QkBQ8S8cZ51uOQfKuPh3JLJc1JSTtVrpirt9aOY5ZSQ8bRepxR0Ed3VOe6iD6FxmOzs7diPTeRWdBL4ow6Q3P8bveaIhHozOXxOMR/tk2MQGRJrMFG2ezpWDfL2sonpMUnoNCx/PbhJiqk+G+U4KYlBgXhSqC3aTA+0iKKSCuYfznkgpYoUkM/8WJ4XsIP50ZUUz+pzPDHLa+vtzYb0wGJiavQBdmfVguJhuRSfYRmXCVBNHbghO/ODgDQvz/77L9tYbmqmyPvPE4OD+Le64bjXvREEe9GEEBHwYETssRDqPheFW2KxV5OUTHc6v150+//fXzp9/3UK2d7s0dwgfQb0bWUmRgyHAYB2gUDXtDD497+DwOe2fjgPTGxMd4NIzORv67n1UzwcP9RDDdZ3ifmg6Fhx/0KBZZIoqqmMo3SbFomh1OWfzERFlkut/huU3TREOEkBvHYUi8uMkT0M08tbZO28dIuPiOltZk5sHOLj3w7x2M0hsYTWZI0ZCiIUWDEU0SlkvgaAaGggxlxeMbim8o2FCwoRBDIYYSGArUmDnP8htwhnrY1rTgf68JZlTXGKgSF/S+WMr3aYNEh1L3HTwc4sgPcAy501cU8T71Hny9xkvcDi/awet1eP0dvKjDi3fw+h1esoMXd3iDHbykwxvu4A06vNEO3rDDG+/gjbpYuDuY14AzW8dD4OWdLi2VHqsuxBP7tAX16ZpOrj62J3qoq7qoMnqRD8WN7r+pHmLevMLUHEpEls8ul3ki1Xy9syVD1dfTo8ukKZOrErmanSw/FHl9Oe5UYSjvIPeGifwFFdnZrLdgoVJUF8cpbMMD+2+Lf/S4bPY4ujHBaNPYqzYmkqqRvbV6r3u11PvZAxcvqLiAHRSjWBmW5VCmwVU9QzB3iNf2P0h0t2EwLmAja40+ExnltTMmy9GcCiuBn4H9+dOv9iZU9QHiNaDKH4Mqfwyq/Gmo9BC1cITgfdKFA0UkJIcExy8P4EDRAcCBWjj8Fg7TR+7ggaLgwNMDvVol2yMefosH7uDR9GgPGI8t+eEeAB64xYO0eCCXhPiQ8fjPvw8TDtLCEXTgIB4ODhmOreXqEPAIWjzCDh5x6EVHPP4EPMIWj2jzsHvE44/HI2rxiDt4RFFw4Nv5geIRm4ti52pY9gs5Z2J1UYQvLmvUGuse9t1alvVb5asg2G2JHsKVYvsNzzjh6J/tVy7dSD/65/ErkB96r1QiD81B2+8kXoSi6OigJ24Jeo89OujxY3uI/WONfuocDeoei/RTB9uAhMcivX7S7B4une7fgJzOf0Y//S9QSwMEFAAAAAgAYlwiXhnL8fkNAQAAxgcAACwAAABwcHQvc2xpZGVNYXN0ZXJzL19yZWxzL3NsaWRlTWFzdGVyMS54bWwucmVsc8XVTWvDIBgH8Ps+hXjx1BjTNk1LTS9jUNhpdB9A4pMXlqioLcu3n2wwGiiyw8CL4Mvzf34nn+PpcxrRDawbtOKEZTlBoBotB9Vx8n55WVUEOS+UFKNWwMkMjpzqp+MbjMKHGtcPxqEQohzHvffmQKlrepiEy7QBFW5abSfhw9Z21IjmQ3RAizwvqb3PwPUiE50lx/YsGUaX2cBfsnXbDg086+Y6gfIPWlA3DhJexayvPsQK24HnOMvuzxePWBZaYPpYVqSUFTHZOqVsHZNtUso2Mdk2pWwbk5UpZWVMtksp28VkVUpZFZPtU8r2MRnLk361edSWdgxE5wD710HgQy0sVN8nP+uvgy7Gb/0FUEsDBBQAAAAIAGJcIl5LiVBXwAMAAK0MAAAiAAAAcHB0L3NsaWRlTGF5b3V0cy9zbGlkZUxheW91dDExLnhtbLVX0ZKbNhR971do6IOfWAEGjD3xZgxeOp3ZZHdqJ+8KyGsmAlFJdux0MpPfaj8nX9IrAV7b66T21HkxIK6Ozj3nCl2/er0pGVpTIQtejXvujdNDtMp4XlRP4967eWpHPSQVqXLCeEXHvS2Vvde3v7yqR5Ll92TLVwoBRCVHZGwtlapHGMtsSUsib3hNK3i34KIkCh7FE84F+QTQJcOe44S4JEVltfPFOfP5YlFkdMqzVUkr1YAIyogC+nJZ1LJDq89BqwWVAGNmH1JS25qOLdBFzQvF6KTK5xsLmXixhjeudQsSZDOWo4qUMPAeQouMMGTiEQiG5nSjTJis54JSfVetfxP1rH4UZvbb9aNARa7RWhQLty/aMNxMMjf4aPpTd0tGm4Uo9RXUQZux5Vhoq3+xHgMSKGsGs+fRbPlwIjZb3p2Ixt0CeG9RnVVD7mU6nnVaFHeXXkdc1vc8+yhRxSExrUOT5y6iSV5f62XridJQFuKiAOcai6xOHR2K9znJ0wKFoTf0nSZ1b+CH/ehQK88JBua91iCIAjfwgmMlZLuE2sQ83+rZH+AKCmhGY4uS9y0zMmJSzdSWUfNQ6x9DSkAwI7DPLFrZ72YWkqVKGCXVzg91m7Ai+4gURzQvFHpDpKICGQlgVwKkpqQMMQNJq/yRCPLHEXJDvTa8O764c/D7PvZf+qgVemQko0vOcqDiXcNSLdyRo7D+5nny+c76wcD7gbGh4w6jn2lsrZVfs52D/9Nozdv4LA+Mxt1qB0u6Fy45oxmHzxSja8rOgPcuhJ8vC3E+ev9C9JSvhFqeDe9fCl8sTqJfe4v53RabEkUPdlb/Gjsrh50kP8NRSNii21POjzcVPlX736n2BRx/Oou/gjiZTJ0osO+iSWhHkR/Y8dS/s5PYT5KJEwzTxP/Snao5pKqKkqbF00rQh5U+JM9zxcXeALv9Z0eAwPU9CTpPUs71Ltx3xb+GKwslGlv+XBEBK3TO/Mfn7hJnrqtI2CkyY0VO0dtV+eFIl+AaukBHCdAnpfF+QtEmbpqG08nQdpwI+tzYj+yhB+Ubh4HnDSN/EMXprmilzrwCdufW6revf//67es/V6hVvN9BwolwL1V7h1aigETieBh6SRTbseuntj8dDuxJGgZ2GvR9P4mjSdK/+6I7UdcfZYKadvf3vGuUXf9Fq1wWmeCSL9RNxsu258Y1/0RFzQvTdrtO2yivif54h67nef3BsLMJuHVXwxY3vbIpESbekPphbYqkNOdcYoZq+F/Q1shzCN77n3H7L1BLAwQUAAAACABiXCJegGXhiLcAAAA2AQAALQAAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQxMS54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJeAP3sDSoEAAAFEQAAIQAAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQxLnhtbM1YXY7bNhB+7ykI9cFPCvVDSbQRb2DJq6LAZncRbw7AlWhbCCWqJO3YKQLkWu1xcpJSlGR5f9o6gAP4xaKomeE3882QHL99tysZ2FIhC15NR+4bZwRolfG8qFbT0ceH1MYjIBWpcsJ4RaejPZWjd1e/vK0nkuU3ZM83CmgTlZyQqbVWqp5AKLM1LYl8w2ta6W9LLkqi9KtYwVyQz9p0yaDnOCEsSVFZnb44RZ8vl0VG5zzblLRSrRFBGVEavlwXteyt1adYqwWV2ozRfgpJ7Ws6tVShGLWAERNbPeFaV9rzbMFyUJFSTzw0EmDBipyaT7J+EJQ2o2r7m6gX9b0wGrfbewGKvLHQaVqw+9CJwVbJDOAz9VU/JJPdUpTNUwcC7KaWY4F98wubObpTIGsns2E2W9+9Iputr1+Rhv0C8GjRxqsW3Et3POtJINyDVz1eWd/w7JMEFdf+NO637h0kWp+bZ73uop4pYaxZfSSa7/B4ffl6MEIcYKf10nN9B3nB07hEUeQhp/PXRZHjtBLHXstuCbWLeb5vtB/107BCJkyqhdozal7q5sfAEDoYjOiCsWhlf1xYQJYqYZRUh2irq4QV2SegOKB5ocB7IhUVwOSXLi9tsgGhDBRjklb5PRHkwzPLLdjaIO0Rwp6ff2fJ71labB7bNb1zECU3jy1RepHdoHI6Ya4fuWHHmI9xqAvwKWOhpgsfGIsCL3Re5OlJjJnxlrlaFpRE3Ji0L6pcV78ZEraqTOZZxsDmVm92xkBOlx+6AHFd5WnBmHlpNhWaMAG2hOmNYucaRVVUqp2JAucA9SDcvg124GAfHvB1UL0BKgqiJjIXiNcb8PoD3rGL0GXi9Qe8aMB7SMPLA4wGwMERYOxhfJmAgwFwOAD2PBw6lwk4HABHR4Aj5F9ozUUDYDwAbtBeaNHhAfD4CHAYRBdadOO6Hx+dHmc47mV/+v78Ex/1J/6cKAruGcnomrNcg/DPcfLnSnv9RV+xCVv2p7/z38c//IFb1VLfrxsv/gziZDZ3cGBf41loY4wCO56jazuJUZLMnGCcJuhrf1vPtauqKGlarDaC3m2UdSpbLvQi6PoDIxrA+TkJek5Szpt0OGYFnYOVpS4cQ8sfGyL0Cj0z/3Mx+xFmzhuR8HAvbRoocLspH5/FJTjLPZXl2vSrofF+QtImbpqG89nY1ndX3T/HCNtjT6dvHAaeN8YownF6SFrZeF5pdKfm6vdvf/36/dvfZ8hVeNyu6hv3jVTdCGxEoR2J43HoJTi2YxelNpqPI3uWhoGdBj5CSYxniX/9tWl7XTTJBDVt9O9534C76EULXhaZ4JIv1ZuMl10vD2v+mYqaF6add52uATfbt++G2ImCAPsdTRpb/zRoYduMmxRh4j2p77YmSUqz4SZmqi6qVZcjgwg8+v/i6h9QSwMEFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0MS54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJeAVfoi20DAACWCwAAIQAAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQyLnhtbLVW0XKbOhB9v1+hoQ9+IgIMDvbU6Rgc7tyZtMnU6QcoIIJagXQl2bXb6Ux/q/2cfkklAY6dpjPOlL4gIVZnd88epH35altTsMFCEtbMR/6ZNwK4yVlBmvv56N1t5sYjIBVqCkRZg+ejHZajVxf/vOQzSYsrtGNrBTREI2do7lRK8RmEMq9wjeQZ47jR30omaqT0q7iHhUAfNXRNYeB5E1gj0jjdfnHKflaWJMdLlq9r3KgWRGCKlA5fVoTLHo2fgsYFlhrG7j4OSe04njvs7r0DrJHY6FffudB55ytagAbVeuGWKIqBJgekrFEayRpIfiswNrNm86/gK34j7L43mxsBSGFwuv0O7D50ZrDdZCfw0fb7fopm21LUZtRkgO3c8RywM09o1vBWgbxdzB9W8+r6Cdu8unzCGvYO4IFTk1Ub3K/pBM4RHf4+qz5eya9Y/kGChul8TPptenuLNmcz8qpjXhkop6fBfISHzmVPltomrNgZJ3d6tItoRqVaqR3F9oWbhw1D6Hgp0rp2cOO+WzlA1iqlGDV7QtRFSkn+ASgGcEEUeI2kwgLYYPRfoCENO8pyZCFxU9wggd4+Qm5Z5DboPkLYU/h7Isc9kZ2awA1FOa4YLXQQwZ/RSortg8kAjHKT8obuqftDho1sLcHyiGHYezty6T/T5QrnTP+jFG8wPQE+eCb8bUXE6ejjZ6JnbC1UdTJ8+Fx4Uj6JPrS2w17bS6TwkbDHQ5wXhdLZfdJnPqKl04ndG07tpT7yTRafoyRdLL04ci/jxcSN4zByk2V46aZJmKYLL5pmafilvz4KnaoiNc7I/Vrg67W5Hk6rig+Dc+iPHyqiAxi+JlFfk4wx8xceViUcoiqlEm1Z/l8joT30lRnwHBqWkUnPyIqSAoM36/ruES/RELzo1klDP0lN8BdEm/pZNlkupq7nxbqhS8LYnQZavskkCoJpHJ7HSbYXrTSZNzq6U7X64+u3Fz++fh9Aq/Cwd9I3wpVU3QysBdGJJMl0EqRx4iZ+mLnhcnruLrJJ5GbROAzTJF6k48svpgfzw1kusO3r/iv6jtAPf+kJa5ILJlmpznJWd80l5OwjFpwR21/6XtcRbpC5GiZ+OPbDIIq7MunY+tFGC9v+0EqEiteIX2+sSGp7z6V2iesGuNPIgwk8aKgvfgJQSwMEFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0Mi54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJei2DtWmMEAABYEQAAIQAAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQzLnhtbM1Y227bNhi+31MI6oWvFFISdQrqFJYcbQPSJKjTB2Ak2hZKHUbSrr2hQF9re5w+yUhKshw3ad3OC3IjUtR/+P4D+fPX6zebkhprwnhRV+ORfQZHBqmyOi+qxXj0/i61wpHBBa5yTOuKjEdbwkdvLn553Zxzml/hbb0ShhRR8XM8NpdCNOcA8GxJSszP6oZU8tu8ZiUW8pUtQM7wRym6pMCB0AclLiqz42fH8NfzeZGRaZ2tSlKJVggjFAsJny+LhvfSmmOkNYxwKUZzP4Qktg0Zm5xkvxGcm4YmZGu5ZJsX0vZsRnOjwqVcmJFMsRuKkDD9lTd3jBA1q9a/smbW3DLNdL2+ZUaRKyEdswm6Dx0ZaJn0BBywL/opPt/MWalG6Q1jMzahaWzVE6g1shFG1i5mw2q2vHmENltePkINegVgT6myqgX3tTlOb85dISgx7J1VPV7eXNXZB25UtbRHmd+at6NobVZjs+xcL5Qos3eD+gj2lfPHPRE4jmu72kSEoB/BA6cEQeAg2Blru74DA+/QZN6pEJu4zreK+16O0lRcZctaZqloZVIuZmJLiZ6vqd0oErqoxiY11VpO5u/kEv9TYoFK570OfIalBzClndqOs53vSWzUQ5vIpBCK5XY0SWW9n5kGL0VCCa52YRQXCS2yD4aoDZIXwniLuSDM0C6Um1dKVNKF1qFFkiq/xQy/O5DcImq0F3rrQR/4p8Pv7sKv3HxLcUaWNZWbwXBOkQnK+6ZUtBnIfyohnAj6gZx/IyE8CO0w+OGEuH86IUrMrvTuKqpcnjRqqgWsruVpCg7SxFFpor1U0yJPC0r1izq/SEKZscZUZt/G1jSiqES7EngQ9ht3R9y+DXJAr+lh1umpMyBFXuDAI+Ha4TPCdQa47gA3shE6Gq7/jHDdAS4a4NpuoFEchxc9I1404PX28IZOGL5IvN6A1x/wOk7owxeJ1x/wBnt4A+Qev92eE28w4A0HvArs8fvtOfGGA95oD6/vBS9zv0VP1nyFXhLsivt/vAOoQqevAPzBHeBn6jzq6/wUC/KgzrunqPO5MHUclpjO+3oPv13wwWNl+UEtBju/zuWNXVnxlxcnkykMPesynPhWGCLPiqfo0kpilCQT6EVpgj71HUAuTRVFSdJisWLkZiXMY8NhAycAtjt4XQI4/d3L62OS1rWK935U0CmiMhesDcsfK8ykhj4y37mK/UhkTusRv/fITO4+YlyvyvsDv3in8IvsfqXoR13j/A9Jm9hp6k8nkQVhKHvyGIVW5Mj0jX3PcaIQBWGc7pKWK8srie7YXP3y+e9XXz7/c4JcBfvdrzx7rrjoZsaKFdKQOI58JwljK7ZRaqFpFFiT1Pes1HMRSuJwkriXn1QXbaPzjBHdmv+e9029jb5q68siYzWv5+Isq8vu/wBo6o+ENXWhfxHYsGvq9Xkd+dBHodv1fRpaP2qwoO3udYZQ9hY3N2udI6U+UBO91BTVokuRgQTs/RK5+BdQSwMEFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0My54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJeT8qCHAgEAABoEgAAIQAAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQ0LnhtbO1Y3XLaOBS+36fQuBdcObKNbAxT0sEm3tmZtMkU+gCKLYK3suWVBIHudKavtfs4fZKVhI0hoQW2XOYGC/nTd/6P7fP23aqgYEm4yFk57LhXTgeQMmVZXj4OO5+miR12gJC4zDBlJRl21kR03l3/9rYaCJrd4jVbSKAoSjHAQ2suZTWAUKRzUmBxxSpSqnszxgss1V/+CDOOnxR1QaHnOAEscF5a9Xl+ynk2m+UpGbN0UZBSbkg4oVgq9cU8r0TDVp3CVnEiFI05va+SXFdkaMkndvfwpwUMji/VjmtdK9PTCc1AiQu1MX1iIGalVDTmlqimnBC9Kpe/82pS3XNz4sPynoM80wz1SQvWN2oY3BwyC/js+GOzxIPVjBf6qjwBVkPLscBa/0K9R1YSpJvNtN1N53cHsOn85gAaNgLgjlBt1Ua5l+Z4jTnTXFIC3K1Vjb6iumXpZwFKpuzR5m/M2yI2NutrNW/crqmsxg36JtwVLhpnyVXEsrUW8qCuZhMPqJATuabE/Kn0j1GDK30pVkltkdL+NLGAKGRMCS63DpHXMc3Tz0AyQLJcgvdYSMKBUUaVgKLU3pHGR4aSlNk95vjjM+aNFyujdKMhbFz4Y0d2G0fW2QTuKU7JnNFMKeH9mlvFF1UNmM4sJWnVgn/g2wNZhvyeKg6TPm7gOHq9l3DI6YaBUycS8j2/H3Sfp5OoRfw0ama9pG6tRkZm2r1afy90mgzdAaildwCLdrFei+0ewDq72G6LRS+x7p4OqMX6x7B+iw2OYYMW2zuG7bXY8Bg2bLH9Y9gNAO4HxlRTpdN9Sbdl84vVpTPIFJfYqy7YSNsT6Z4pckJSVmaAkiWhJ9B7Z9JP5zk/nb17JnvCFlzOT6ZH59Lns4Psl+5r6Gd9rXvRvuad39cCFL42ttfG9trYXhvbuY3NbxrbGEuy19XQJV6CM2m9eG9zLvdSPFNfMNqKv/0oHo2d0LdvwlFghyHy7WiMbuw4QnE8cvx+EqOvzQdRpkyVeUGS/HHByd1Cf/OcFhUXej3odtuIKAUuH5OgiUnCmK7C3aj4l4jKTPJNWP5aYK4kNJE58kp9TmQu65Fe45EJzTMCPiyKh2d+CS7hF0EzRX3QNUeeyv8raWM3SYLxqG87TpjYYYRCu++p9I0C3/P6IeqFUbJNWqEtL5V2p+bq92//vPn+7d8L5CrcHQioJ8KtkPUKLHiuDImifuDFYWRHLkpsNO737FES+HbidxGKo3AUd2++6sGCiwYpJ2ZS8UfWzDhc9GLKUeQpZ4LN5FXKinpcAiv2RHjFcjMxcZ16xrHE+tHQCz0PoT7q1WFSujVXoy3cjDtMilD+Hld3S5MkhXnOxWarysvHOkdaCNwZEV3/B1BLAwQUAAAACABiXCJegGXhiLcAAAA2AQAALAAAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQ0LnhtbC5yZWxzjc+9DsIgEAfw3acgLExC62CMKe1iTBxcjD7ABa4tsQXCodG3l9EmDo739fvnmu41T+yJiVzwWtSyEgy9Cdb5QYvb9bjeCUYZvIUpeNTijSS6dtVccIJcbmh0kVhBPGk+5hz3SpEZcQaSIaIvkz6kGXIp06AimDsMqDZVtVXp2+DtwmQnq3k62Zqz6zviP3boe2fwEMxjRp9/RCianMUzUMZUWEgDZs2l/O4vlmpZIrhqG7V4t/0AUEsDBBQAAAAIAGJcIl7ppMSP4wQAADYcAAAhAAAAcHB0L3NsaWRlTGF5b3V0cy9zbGlkZUxheW91dDUueG1s7VndkqI4FL7fp6DYC68YCAQI1thTLd1ubVVPd9foPEAaYssOEDaJts7WVM1r7T7OPMkmCKK22jh6sVXrDcRw8uX8fhzJ+w/zLNVmhPGE5r0OeGd1NJJHNE7y517n82hgoI7GBc5jnNKc9DoLwjsfrn55X3R5Gt/hBZ0KTULkvIt7+kSIomuaPJqQDPN3tCC5fDamLMNC/mTPZszwi4TOUtO2LM/McJLr1XrWZj0dj5OI3NBompFcLEEYSbGQ6vNJUvAarWiDVjDCJUy5elMlsShITxcvdDQfvdCHpz90rRRmMzkN9CtpfzRMYy3HmZwIaVZglnCal094MWKEqFE++40Vw+KRlQvuZ49MS2IFUC3UzepBJWYuF5UDc2v5cz3E3fmYZeouvaHNe7qlawt1NdUcmQstWk5GzWw0edghG01ud0ib9Qbm2qbKqqVyr82xa3NGiUiJBlZW1fry4o5GX7iWU2mPMn9p3kpiabO6F5Pa9QpKr92gHprrm/PaWWLep/FCbfIk7+Uk7qZcDMUiJeV4loJKjZiMPy1duzZtbooX6lJKM2ldimUZ6CQ3Pg91jWciTAnOV+4TV2GaRF80QTUSJ0L7iLkgTCtVl0UjERW6KPcoIUkeP2KGP20hLzUqShNre8za4fvd7qzcrmL+mOKITGgaSw3sc0RA+VOXG80b8T2B2JGS0PVlNZW5BlzHBcDZzE5oQQsgtMw6zwl8z95OPV7tsB1hDefRhEq2eNL3BVvLMLsrkzrJY1ngalgCTO8liZlNLmj8q0xfqDR9qs3cSBk5tBvA2qpWqNZrVLtBdRrUAEDYFhWg16hOgwobVOD4wGsN672GhQ2suwaLbIROgXUbWK+BtW3kWafAeg2svwbrQ6d1xHbB+g0samAVZvuQ7YBFDWywBuu5/kkhC/YymtpECqyo60SGU2VcEhzfYLifYTGor16iuZBWbxCZcxqRKT9NcDquaMw+hcZs4EPkuwdozAlcIIujLY+9/aZq2GkfL+3inH1ss4tJ9nHIrlzbRwwHZbeq/aDsVgkflN2qy4OyW8V2UPa/UUHbW4IjtxySiOaxlpIZSVvA20fCjyYJa4/uHIk+oFMmJq3h4bHwyXgn+rm7M3dvdwbP152pBP5ziplMqYrjnOM5zoOuZbsHezXgS+a79GqXXu3Sq/2fezXvUK/mnt6rbVIZPInK9vVrDZVd+rVLv3bp1y792pLb/JrbbrAgG8TmnaNfi4W+/XcUWKd+3zRX7h2ncWnFX24/vL6xkGvcomvPQAi6Rv8G3hphH4bhteUGgxB+q79vx9JUkWRkkDxPGXmYCr1tVIBp+yZwmohIBc4fE1THZECpqsL1qPjniMpYsF1NNHjjg+cxkTmvR4LaI8M0iYl2P82etvyCzuEXnsYSeqdr3viI8lNJG4LBwLu5DgzLQgMD9SEyAlumb99zbTtA0Ef9wSppubI8l9q1zdUf3//+9cf3f86Qq+b62Y58I9xxUY20KUukIf1+4Nkh6ht9AAcGvAl843rgucbAdSAM++g6dG6/qTMiALsRI+XB0+9xfWQF4KtDqyyJGOV0LN5FNKtOv8yCvhBW0KQ8AANWdWQ1w5Jdg8ACLvIdr4qSVK2+l8qay3OrMkNS9hEXD7MyR7LyNReWU0WSP1cp0oiYawd+V/8CUEsDBBQAAAAIAGJcIl6AZeGItwAAADYBAAAsAAAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDUueG1sLnJlbHONz70OwiAQB/DdpyAsTELrYIwp7WJMHFyMPsAFri2xBcKh0beX0SYOjvf1++ea7jVP7ImJXPBa1LISDL0J1vlBi9v1uN4JRhm8hSl41OKNJLp21VxwglxuaHSRWEE8aT7mHPdKkRlxBpIhoi+TPqQZcinToCKYOwyoNlW1Venb4O3CZCereTrZmrPrO+I/duh7Z/AQzGNGn39EKJqcxTNQxlRYSANmzaX87i+WalkiuGobtXi3/QBQSwMEFAAAAAgAYlwiXi20JvUSAwAAuAgAACEAAABwcHQvc2xpZGVMYXlvdXRzL3NsaWRlTGF5b3V0Ni54bWy1Vt1u2jAUvt9TWNkFV6mTECCgwURCM01qRzXaB/ASA9Ec27MNg02V9lrb4/RJduwQyrpO6gW7iZ3j8/Od7xzn5M3bXc3QlipdCT7uhBdBB1FeiLLiq3Hn7jb3kw7ShvCSMMHpuLOnuvN28uqNHGlWXpG92BgELrgekbG3NkaOMNbFmtZEXwhJOZwthaqJgVe1wqUiX8F1zXAUBH1ck4p7B3v1EnuxXFYFnYliU1NuGieKMmIAvl5XUrfe5Eu8SUU1uHHWf0Iye0nHnqkMo3PO9h5yqmoLwtCbQPbFgpWIkxoEt1YLOTV7ouWtotTu+Padkgt5o5zBh+2NQlVpHRwMPXw4OKjhxsht8BPzVbslo91S1XYFLtBu7AUe2tsntjK6M6hohMWjtFjPn9Et1pfPaOM2AD4JarNqwP2dTuT9wUN4zKrFq+WVKD5rxAXkY9Nv0jtqNDnbVa5PifdaGuwhPg2uW7LMLhXl3gb5BKsTkhHTZmH2jLoXaR8OhgK8jEBbe5T7dwsP6dpkjBJ+JMRMMlYVn5ERiJaVQddEG6qQAwOXAFxadozjyLmkvLwhinx84rlhUTrQLULcUvhvIrstkTNiKLphpKBrwUpAEJ2D09JAyt/gWhC29CAg1D0MzsfxEu6DzeJ7L82msyDp+ZfJtO8nSdzz01l86WdpnGXToDfMs/i+vWElpGqqmubVaqPofGO8l5YqxNEAh93HigCA89ckbmuSC2F74bQq3XNUZWlUU5YvG6IgQluZ8HyVOS8jvZaRBatKij5s6k9PeInPwQtMF3D9LDXRf2jaLMzz/mw69IMggZmXxok/jKB9034vioZJPEjS/Ni02mbOAd1Le/Xhx8/XDz9+naFX8el8gY/9lTaHHdqoChJJ02E/ypLUT8M49+PZcOBP837Pz3vdOM7SZJp1L+/tnArjUaGoG33vy3ZohvFfY7OuCiW0WJqLQtSH+Yul+EqVFJUbwWFwGJpbwsbeIBoE0WBwbGCA1q4OLG5mp+sQpq6JnG9dj9TuY5s5kYRfhEOLPKrgk1+OyW9QSwMEFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0Ni54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJe6xefd+YCAABnBwAAIQAAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQ3LnhtbLVV0W6bMBR931cg9pAnaiAkhahJFUiZJnVttLQf4IJJUMH2bCdLNlXqb22f0y/ZtYE0azupD9kLti/3Xt9zztX12fm2rqwNEbJkdNzzTtyeRWjG8pIux73bm9QJe5ZUmOa4YpSMezsie+eTD2d8JKv8Eu/YWlmQgsoRHtsrpfgIIZmtSI3lCeOEwr+CiRorOIolygX+DqnrCvmuO0Q1Lqndxov3xLOiKDMyY9m6JlQ1SQSpsILy5arkssvG35ONCyIhjYn+uyS142Rs31WY3tuWcRMbMHj2BJBniyq3KK7BEBsPbZT8RhCid3TzSfAFnwvje7WZC6vMdWwbY6P2R+uGmiCzQS/Cl90Wj7aFqPUKFFjbse3a1k5/kbaRrbKyxpg9W7PV9Ru+2eriDW/UXYAOLtWomuJew/E7ODOsiDWvcEZWrMqJsLw9wK50yS9Zdi8tygCaZqJBuvdo4OuVr1rqc2Vb8geIiKvChguhXM+1O4a0MzqsS3Y8qm3M8p2+9A5WY8SjSqqF2lXEHLj+FKCgRvFzECfTmRsOnItwOnTCMBg48Sy4cJI4SJKpO4jSJHjo+iEHqKqsSVou14Jcr5WtcwlgBNpgObYJdW4XUHetkopguqdcTTzknyKvr2lWhmwowAhH8zkW+OuLFI0g3IDsEKFOjX9r0u80SRlToMShKv4xVCmUaGT5tsYCbuiU8Y6nzHEZCTpGFlWZE+tqXd+94KV/DF5gFkLqN6nx/0PTJl6aDmfTyHHdECZ0HIRO5EP7xsOB70dhcBrG6b5ppUZOobr39urT46+PT4+/j9Cr6HAswoy6lKrdWWtRApA4joZ+EsZO7AWpE8yiU2eaDgdOOugHQRKH06R/8aDHqxeMMkHMoP6cdyPeC14N+brMBJOsUCcZq9vXAnH2nQjOSvNgeG474je40vJ4fhRFoRe2MkFt3WqqRc24Ny1SiS+YX29Mk8BlIHJiTBxetLZHnl3QwQs5+QNQSwMEFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0Ny54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJezcqK1bIEAADCEgAAIQAAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQ4LnhtbM1Y3XKjNhi971Mw9MJXBATiL7POjiGh05lskllnH0AB2aYLiEqy125nZ/a12sfZJ6kkwHYcx8aJL3pjZPnoSN93Ph1hffi4LAttgSnLSTUcgAtroOEqJVleTYeDL4+JEQw0xlGVoYJUeDhYYTb4ePXLh/qSFdktWpE51wRFxS7RUJ9xXl+aJktnuETsgtS4Er9NCC0RF1/p1Mwo+iaoy8K0LcszS5RXejue9hlPJpM8xdcknZe44g0JxQXiYvlsltesY6v7sNUUM0GjRj9fEl/VeKiTpz8el7qmYHQhOoB+JSJPx0WmVagUHTGpuGDQvuV8psWolkwKw+pHirFsVYvfaD2uH6gaerd4oFqeSaqWQjfbH1qY2QxSDXNn+LRrosvlhJbyKTKiLYe6pWsr+WnKPrzkWtp0ppvedHa/B5vObvagzW4Cc2tSGVWzuJfh2F04jzkvsAbWUXXrZfUtSb8yrSIiHhl+E94a0cQsn/WsTT+XVHqXBvmjuT05258J6PpCSBWi7TuWu5MTx7ICBzhNrAB4dovYjpi1M/BlRLKVHP0kniJSVKUzIgr1qeEsGB/zVYFVe1GAWkKKaTXUC132ZXjyWXSxv8RSLLmmpy7wNb5pb/HU8kPFRcXQAol9qOPK+DLWNVbyuMCoWmvHr+IiT79qnGg4y7n2CTGOqabyJnatYJTsXM2hKHGVPSCKPu8wNyuqVexdzGan9uuaO/rOLngoUIpnpMjEIuz3VUCeLTeQ/uI7ru9KQV9T3wUA+G5b6W7gOkCUQk/1X5N8R2lHVt+Oxqppv8TawTbW3mCdPVi4jXU2WLgHa21j4QbrHsO6G6x3DOttsP4xrL/BBsewwQYbHsOGr+4huRkFYL1Z3rmnZAWpLcWe7Smzm+3ZlODEKcc4JVWmFXiBix709on0j7Oc9md3TmRPyJyK068vPTyVPp/sZT+3m8H1CSal3rYy5xyHmfQQXRXwDBUTvTE4+z2nG4COC6xDxxv0QmB57zY4rUT0Vr0f5FUmfF421aj5nXgnNHf2J4AH/K+l6qLoxWcf8MiWLwQQ9uazDvhoywccH3h9CcMDXtvxBXYQvIlvx49bPtsOPOtNfDue3fH50OktSHjA11s+SdZbkPCA93d8nuu/TY//x/lwmhO5nRNdI46fORE8hxNl/IUPAeuwEZlH7cJc53Ui/hzJKP52o3h0bQWucROMPCMIoGtE1/DGiCMYxyPLDZMYfu/+amUiVJ6XOMmnc4rv51zvKwcwbd8EzibrYgHnPx28TpOEEKn3tiruOVSZcNrI8uccUTFDp8yRd+BTlDlvRvwuI+Miz7B2Ny+fdvLinSMvrMgE9d7UHDk931S0MUgS73oUGuIcTYwggoER2qJ8I8+17TCAfhAl66JlMvJKrK5vrf788c+vP3/8e4ZaNbevGIT33DLetrQ5zUUgURR6dhxERgRgYsDr0DdGiecaietAGEfBKHZuvsurCgAvU4rVHcjvWXd7AuCL+5MyTylhZMIvUlK2FzFmTb5hWpNc3cUAq709WSD5DhxAy7c91+u8Rayte6rVms1NiiqRgn5C9f1CFUmpHDVWXXVeTdsa2UDMrcunq/8AUEsDBBQAAAAIAGJcIl6AZeGItwAAADYBAAAsAAAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDgueG1sLnJlbHONz70OwiAQB/DdpyAsTELrYIwp7WJMHFyMPsAFri2xBcKh0beX0SYOjvf1++ea7jVP7ImJXPBa1LISDL0J1vlBi9v1uN4JRhm8hSl41OKNJLp21VxwglxuaHSRWEE8aT7mHPdKkRlxBpIhoi+TPqQZcinToCKYOwyoNlW1Venb4O3CZCereTrZmrPrO+I/duh7Z/AQzGNGn39EKJqcxTNQxlRYSANmzaX87i+WalkiuGobtXi3/QBQSwMEFAAAAAgAYlwiXlrTtJJ5BAAAMRIAACEAAABwcHQvc2xpZGVMYXlvdXRzL3NsaWRlTGF5b3V0OS54bWy9WN1ymzgUvt+nYOiFr4j4ESAydToGxzs7kyaZJn0ABWSbKX8ryY69O53pa+0+Tp+kkgBDnKRhXWZvjCyOPp3vnKNPQu8/7PJM2xLK0rKYTqwzc6KRIi6TtFhNJ5/vFwaaaIzjIsFZWZDpZE/Y5MPFb++rc5YlV3hfbrgmIAp2jqf6mvPqHAAWr0mO2VlZkUK8W5Y0x1z8pSuQUPwooPMM2KbpgRynhd6Mp0PGl8tlGpN5GW9yUvAahJIMc+E+W6cVa9GqIWgVJUzAqNFPXeL7ikz1Ko3vd7qmzOhWdFj6hWAe32WJVuBcdNymMd9Qoj2mfK1FuJJIyoZV95QQ2Sq2v9Pqrrqlauj19pZqaSKhGggdNC8aM1APUg1wNHzVNvH5bklz+RQR0XZT3dS1vfwFso/suBbXnXHXG69vXrCN15cvWIN2AtCbVLKqnXtOx27p3Kc8I5p1YNX6y6qrMv7CtKIUfCT9mt7BouYsn9W6CT+XUHobBvkS9CdnL0fC8gPbRkhxhEik1DyKiguRB82Gret5voOOKbNmCr4Ly2QvBz+Ip6CKi3hdikp9qCEzxu/4PiOqvc2sSppkq2KqZ7rsS8jyk+hif4kAmXLKh5b5wb5u93Aq+aOIUTE0w2Ih6qQwPt/pGst5lBFcHJLHL6Isjb9ovNRIknLtI2acUE0FTixbgSjRuZpDQZIiucUUfzpCrj2qFPeWM2jT/XrSHf1oGdxmOCbrMkuEE/YYJSBWoC6m2nXWpxWCZ9m+7/6kDqBlyWIZWgivZj/H9EotpbRIhLTIphq1uRbyCY5qwrEPMx6qQTXtDgq6vrQahGejPp7d4TkdXmBBOBgP9vGcDg92eJbjW95gQLMPCDtAtweIRNJOA3Q7QK8DFEXgmacBeh2g3wP0oTM8J08A/Q4QdYASbXhSngCiDjDoAXquf2JSglc1aVztgIcNQ67HvnA4YwiHXKa6orfG2bLREPuXNMR1xFZR7xWviAgyxT/7/9UQC46rIZY9roZY5sgaEowsIcHIChKMLCDByPoRjCwfwTD1kOjC4HB0+cUTjlx/6oDDnpxwTlEit1WiOeZPjzBwDCVK+DMdssyfCxF4Uy7AIa5L8S0iWfzthtFsbiLXuEQzz0AIukY4h5dGFMIomplusIjg1/bLJhFUeZqTRboS57abDdeHpsMCtg8sp4u6cGD83cFrc7IoS5nvflbcMbKy5LROy58bTMUMbWbeOGb+l8yMGxG/jchdliZEu97kD0dx8caIi/iqF9AvhuaN3fOkoo2sxcKbzwLDNNHCQCFERmCL8g0917YDBH0ULg5FyyTzQng3tFa/f/vn3fdv/45Qq6D/RS+054rxpqVtaCqIhGHg2REKjdCCCwPOA9+YLTzXWLgOhFGIZpFz+VXeDFjwPKZEXTn8kbSXFRZ8dl2RpzEtWbnkZ3GZN/ceoCofCa3KVF19WGZzWbHFQlYdhALb8QInaNIkfGufyltQX1yoEsnoR1zdbFWR5EpRI9VVpcWqqZHOBPTuei5+AFBLAwQUAAAACABiXCJegGXhiLcAAAA2AQAALAAAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQ5LnhtbC5yZWxzjc+9DsIgEAfw3acgLExC62CMKe1iTBxcjD7ABa4tsQXCodG3l9EmDo739fvnmu41T+yJiVzwWtSyEgy9Cdb5QYvb9bjeCUYZvIUpeNTijSS6dtVccIJcbmh0kVhBPGk+5hz3SpEZcQaSIaIvkz6kGXIp06AimDsMqDZVtVXp2+DtwmQnq3k62Zqz6zviP3boe2fwEMxjRp9/RCianMUzUMZUWEgDZs2l/O4vlmpZIrhqG7V4t/0AUEsDBBQAAAAIAGJcIl43xjX4jQMAAM0LAAAiAAAAcHB0L3NsaWRlTGF5b3V0cy9zbGlkZUxheW91dDEwLnhtbLVWwY7bNhC99ysI9eCTlpIse2Uj3sCSV0WBTXZRO70zEr0mQoksSTt2igD5rfZz8iUdUpLX3uwCduteRIoavnnzZijOm7fbiqMNVZqJetILr4IeonUhSlY/TnofFrmf9JA2pC4JFzWd9HZU997e/PRGjjUv78hOrA0CiFqPycRbGSPHGOtiRSuir4SkNXxbClURA6/qEZeKfAboiuMoCIa4Iqz22v3qlP1iuWQFnYliXdHaNCCKcmKAvl4xqTs0eQqaVFQDjNt9TMnsJJ14oItZbD3k7NQGVkLvBkIv5rxENalgYcEMpwj0Qb+DMSsIRwu6Nc5My4Wi1M7qzS9KzuWDcrvfbx4UYqVFa1E83H5ozXCzyU3ws+2P3ZSMt0tV2RFUQduJF3hoZ5/YrgEJVDSLxdNqsbp/wbZY3b5gjTsH+MCpjaoh92M4kXckSriPquOr5Z0oPmlUC4jHht+Et7doYrajXLUpMBbK62SwH/Ghc92JZbapKHfWyUcY3SIZc23mZsepe5H24Wgo4MsJFLhHa//D3EO6MhmnpN4LYm4yzopPyAhES2bQO6INVciRgeMAkFYd4zRykLQuH4givz1DblSUjnTHEHcSvi5kvxPyqKbQAycFXQleApXoEuJaqTwkFIND0FS7B/63T5vPUdz+RQCFEkvae0V/aQXa8L3Q/zEfVhWXDn2UD9x5O3IZnulyTgsB55rTDeUnwEdnwi9WTJ2O3j8TPRdrZVYnw8fnwrPli+iXPglxdxJmxNCjA9C/xAEooeD1F7gqCF92pR9c7m+zhGvCRvHnIM2msyAZ+LfJdOgnSTzw01l862dpnGXTYDDKs/hrd+uUEKphFc3Z41rR+7W9TE7LSoijaxz2nzICBC6fk0GXk1wIewoPsxJfIitLo5q0/LEmCjx0mfk3f6VXMnNZRYadInPOSorer6uPz3QZXEIX6LgA+kVpov+haLMwz4ez6cgPggT6wDRO/FEE5ZsOB1E0SuLrJM33Ratt5DWwO7VWv3/76+fv3/6+QK3iw04LboQ7bdoZWisGgaTpaBhlSeqnYZz78Wx07U/z4cDPB/04ztJkmvVvv9qOLYzHhaKuHfy17BrJMP6hlaxYoYQWS3NViKrtSbEUn6mSgrm2NAzaRnJD7NUwCoNRdD0axm2agFs3Ora46SldiXD1jsj7jSuSyt1zmVuS0De3NfJkgg/68Jt/AFBLAwQUAAAACABiXCJegGXhiLcAAAA2AQAALQAAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQxMC54bWwucmVsc43PvQ7CIBAH8N2nICxMQutgjCntYkwcXIw+wAWuLbEFwqHRt5fRJg6O9/X755ruNU/siYlc8FrUshIMvQnW+UGL2/W43glGGbyFKXjU4o0kunbVXHCCXG5odJFYQTxpPuYc90qRGXEGkiGiL5M+pBlyKdOgIpg7DKg2VbVV6dvg7cJkJ6t5Otmas+s74j926Htn8BDMY0aff0QompzFM1DGVFhIA2bNpfzuL5ZqWSK4ahu1eLf9AFBLAwQUAAAACABiXCJe6ORJ0TkDAACzJAAAKAAAAHBwdC9wcmludGVyU2V0dGluZ3MvcHJpbnRlclNldHRpbmdzMS5iaW7tWc9u2jAYz3orb7BbljsxUFbYlFIxKBoSbaMSKu1UuYnL3IY4cswYe6S93+5zAgETMIQd1iTqoVVw7C+/P/YX+8uJoijv+N/v94piXP6cuOoPRANMvAutqlc0FXk2cbA3vtBGVq/c1C5bJeND97ZjfTOvVN/FAVPN0ZdBv6NqZQDavu8iALpWVzUH/aGl8hgAXN1oqvadMf8zALPZTIdhL90mk7BjAExKfETZfMCDlfkA3WGOxh+ziL4Bh7c62Gat0qnxguYtHmIZzKfYY7oJx6hH6ATyy+uvhOJfxGPQvUOBAcL+fNhy+O7xDNsviOk2RZARGo85NQLGb4+F7s/kcdHXAMt7B0JihiZtSuF8HRSGP8OrNShJjMO0wpEctNtq1AwQXcijLREFDDLUc+FYjMHvozGirYoB4ssIIFjJBmLYq7bDkG8pRhww4zYWx4cdpEQFq5sKZsWKoQ1dLlNxbEgQWi2EagbXwT3PctguWD7aQSrb2SgGXLilICGWtSURTB+txXN8yN/7D9h7Ig+xZru8MK9Ns2uGfTvEQTdwgtZSrfQ5xrW0th3pm2ic6NxBFgKiAWIM0Q0Qx3slNUtwS7BL9HCF1KLQC9zo9TaMsETQcy1+CkoCvNFQzYYZFiZjmHP1JRwEPB4suxmQe2+CbTvP04AhJ2y8QzbLoxf/RjARdY/K+28tdgVndfFNFDd/bJxvNAsmZXYe8Ald8ImQZLg9EyLLytXmLk8lzY3G7hnwqZ7lGcCl6PO9Cpcn19n4OGJ5SNFr/CMPFjJHp2L4lqQlOhUqS6ej+Jamdd93ipuqZeQEoFk4vUie1Db794uy/lYlpVLRa5W0tRM299FWBKloVtKs/XUKKVYZ1LRI5UDjHVgSaQzUANE3kVbpRFGUP6UCfLHpEns6Qd6ScVjP9QlxFyrkujKXhpiwWMOh2I5qE8B3njZX7SsWTsP/Q55IOJaAk+gQH+e9eL2Xkqhehj7hbGOed4jr8mcWzYskr3Aoo1MEsuZBD9OAhSm7UA5sscrHghjAAnqRJCUqWKvWG/Xm2Xm9kVlPovMp9Apmyhar5ElLulrSmCeepF7Pyf+/8xVFPrj5/QtQSwMEFAAAAAgAYlwiXv+Vg2jhAwAAsBkAABUAAABwcHQvc2xpZGVzL3NsaWRlMS54bWztWUuS2zYQ3ecUKG60ypDgn6qhXONJyRsncUnjA2BIUGKZBFAARpayyh1ymOxzlJwk+FDSiJFmNJbsFTcESXS/Rvdr8KGk23frtgErzEVNST6CN94IYFLQsiaLfPT5YfpzOgJCIlKihhKcjzZYjN5NfrplY9GUQDkTMUa5s5SSjV1XFEvcInFDGSZqrqK8RVI98oVbcvRVgbaN63te7LaoJk7nz87xZxwLTCSSaqHHQPg5ILSq6gL/QounVmFZEI4bAyqWNRPORGVWzJtSj48Le/3EJ7doLGhTl9O6acwDXzzeNxysUJM7vgdhEDju5NbtmeGqwoX8KKSe20K5W2TBHjjG+o6sPnA2Z3pWhf9t9YmDuswd6ACCWpw7GttMdGaudTI3bs998cxEMGv4f2h/C/1QywYDuItgTVUe7CMtvghAqMLWS7GhdhY2vh7ZEsgNU1BSQznbJXWp7oOLDnld8VaPigywzp04jVLPc8Amd6IsDGJPI6jSrSUo9HToeWa+UAZeV2QL4W4x2Viu39Nyo/0e1WiyR+NGyLncNNg8MHOxKyhxNVN1EH/kTqixX6Z3ejdNp+ExenXjEJN8hQpVgDsmqegMbQxz20U1FzmZS8wJJgQVS6lnpbHpLE1S22TcLYGnaQx2NKp6vadr4B8QCTTUumPvsGPOZwXGYZT5PVrCKFG7p6PFcnTAjcqFC/kB0xbom9zhaiOYQqNVtx/2Jvo1obqq7ousgq8cqV4k6ktkOWN3T1L5dXDW6FzmzfJ/KPPQu/n3z7+gfwPmmEncPmIOfM9PwD9/qxF8XvKL+yHs90Nw/X7wkzBQxRv64dJ+mHJcS7S4mPSoT3p4JdKzJA01kSdZh0EC44H1t30FfO9ixuMt4zP6REpcgpmqKyILpeTRAfdvZdyPYk/RbBlPg1Bx2tvnQZpBv2M88GAS+a8wrlc4e4X2F4o/vfMSeLT45LBh7JtnfSM099ZyhitVN7MHTAR9QsS7GKgo1GlwG8RYa6tKAe8cg9cdO/v9uW/n7L/uvPMwkSnZO7c1ofwYQLOPbO1t9jbrI9uGy+aeNvoQBRApllSdmAvJndNHJYCaBdkZfUufJv0vU3x9OQqSOAn8dJCjiw+mqBXXkKO0T3ryHeToKOuDHH2DHKWXy1F2Wo7Sq8lRoLZ8EvcYj6M0iNNBjgY5OqdPodf/NGXX16MwyWAYxYMeXaxHlJBr6BGEfdah9x0U6SjvgyK9nffsckGC/mlFgvBqkhSmqZ9mPcoDP4OqKwZJGiSp61R3/1O/u/93oWj4r4j9vjJN1iIhMb83r1hNFrYZn5m45g+XyX9QSwMEFAAAAAgAYlwiXkHfSPy3AAAANgEAACAAAABwcHQvc2xpZGVzL19yZWxzL3NsaWRlMS54bWwucmVsc43PvQrCMBAH8N2nCFkymVQHEWnaRQTBSfQBjuTaBtsk5KLYtzejBQfH+/r9ubp9TyN7YSIXvBYbWQmG3gTrfK/F/XZa7wWjDN7CGDxqMSOJtlnVVxwhlxsaXCRWEE+aDznHg1JkBpyAZIjoy6QLaYJcytSrCOYBPaptVe1U+jZ4szDZ2WqeznbD2W2O+I8dus4ZPAbznNDnHxGKRmfxAnN45sJC6jFrLuV3f7G0kyWCq6ZWi3ebD1BLAwQUAAAACABiXCJeWqAOraMFAADjDwAAFwAAAGRvY1Byb3BzL3RodW1ibmFpbC5qcGVn7VZrcBNVFD67ezcpbc0QKC0UB8K7MsCkLUIrAiZp2qaUNqQtr3GGSZNNE5omYXfTlk6dkfpA/SMP338sBRUdZxxUtKCOrSKgowOIBQoMYxG1+Boeiq+BeO5uXkAQlL+9O3vvl3O+e+75zr1zN5Fjka9heEWprRQYhoFyfCByWttts1hW2R3VpbZKKzoAtNudoZCfNQA0BWTRUWY2LF+x0qDtBxbGQAbkQobTJYVMdnslYKNcuK5dOgIMHQ/PTO3/15bhFiQXAJOGOOiWXE2IWwF4vyskygCaM2gvapFDiLV3Is4SMUHERoobVFxCcb2KlyucWocFMc1F5/I63YjbEc+oT7I3JGE1B6VllQkBQfS5DLQWdjHo8fmFpHRv4r7F1uQPx9Ybh2+m1FizCMc8qt0rljuiuNPltNYgnox4f0g2U/tUxD+FG+tMiKcDsCM8YmmdymfvbfPWLkOcjdjtk221UXtboL6qWp3LdjUGFzminP0uyYI1g4mIT3kFW6WaDwduocRK64V4nDdcHo3PVUjNNdZYnDavpUqNw4mrnRV2xLmIHxODjmo1Z65L8Jc51Pjc3pBsj+bADQb8VZVqTKITJEWjYpe9teXqXDJHxk1U55KVHl+pLcpvD/mVs4i5kW1i2FEX5Rx0itYyNQ65IATqojH50W5nCa3tLMQLYCnjBAGCUI+9CwJwGQzggDIw4xgCET0e8IEfLQJ6BbT4mDugEW2peXaFo+IEo0GZPUhn4yqpOeoKZ6OcIMkhRlKI7zxSSeaTIlIMBrKQ3EcWkBK0FpN58bn2pPXpWmfjcdZAGKNS3lIwb8gN5yXW6xBX+VwHnjx31ezgdTkLsXySKwASViDGnJmsf1/7+6MTMfpI9/2HM/e1Q/XN6suf4Qf5Puz7+ZMJBn+CP4lPP5gwN7+SURO+PiUPKSmDZA29+MrgxH4AecEk3lUregIbchMeWglhfdWlKuiYkbAajxp/NvYZtxi3GX+8psopq8Rt5nZyH3C7uN3c52Dgerhe7kNuL/cG917SXt34fMT3XtEbU0s9qWotgF9n1o3VTdKV6MbrpugqE/F0Obp8XbluGnrGxvcteb1kLT5YgX2sqqnXUnl16PVBi6JAUiocgLXXnP/obDKO5BPbNae2iJ7lGENj1ZRoTGDQTNcUa/I1FRTH8tNMQ18x9tarTp3rBgqEJFayzpnKqaNnlc5uVnwSCLLQKtOL1hIMrRV9DV7ZUGA0zjWY8FMlGGwB16wZBqffb1BckkEUJEFsFtyzgH4H1Sv6okP5vjHZBxI2eTHA/F/wzjqYsK0MA7wuAeTMTtjy8E4c9SJA9xxXWGyO3vkM8wWA5CksUH9lmvFuOhWJXMT7SrsJ4PLGSOTvrkjk8laMfxKgxx8ZANna6vMALF5Mb31IA8LkAk9n47uAGRvHpUweXuAUswDrfUCi9qro2uXR3+rIdrIxBgOdXJzdQ6mRE2Ch/x5uq9EgtxuDifSAPg16GOAYPbB6htMzkT0wHnPlVULsw8qwHOE12rRh6RlI2DkcWIbjWMLxPEFpzAPoB6LnR0zIN2lGLnFqJ67JKli3cUvaJPOO3lGOQ+cmF9aLHcPSs3NGj8mdMnVa3l3TZ989Z25R8T2WEmtpWbmtoqa2buky3F6XW/A0eH2rJTnc3NK6tu2hhx95dP1jjz+xafNTTz/z7HPPv9C1ddtLL7+y/dXX3nzr7Z3vvNu9a/dHH+/5ZO++/Z9+9uXhr/qOHD3Wf3zg9Ddnvv3u+8GzP5y/cPHX3y79/seff1FdVGespdSFRWBYQjiipboYtoUS9ISfkK8ZYVqida4ZObFgXVqWeeOWHb3DJhU6zo2qFw+lZ0+ePTDlPJWmKLs1YR3/S1lcWELXccjk8MDpOT0shCtX8qCTfTAdhoahYWgYGoaG/zhE+v8BUEsBAhQDFAAAAAgAYlwiXsavxGe0AQAAugwAABMAAAAAAAAAAAAAAIABAAAAAFtDb250ZW50X1R5cGVzXS54bWxQSwECFAMUAAAACABiXCJe8Q037AABAADhAgAACwAAAAAAAAAAAAAAgAHlAQAAX3JlbHMvLnJlbHNQSwECFAMUAAAACABiXCJeixT843kBAADbAgAAEQAAAAAAAAAAAAAAgAEOAwAAZG9jUHJvcHMvY29yZS54bWxQSwECFAMUAAAACABiXCJentCOee8BAABtBAAAEAAAAAAAAAAAAAAAgAG2BAAAZG9jUHJvcHMvYXBwLnhtbFBLAQIUAxQAAAAIAGJcIl7n44hsQAIAALUMAAAUAAAAAAAAAAAAAACAAdMGAABwcHQvcHJlc2VudGF0aW9uLnhtbFBLAQIUAxQAAAAIAGJcIl5SnFDJHAEAAHEEAAAfAAAAAAAAAAAAAACAAUUJAABwcHQvX3JlbHMvcHJlc2VudGF0aW9uLnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXlycRxREAQAAiQIAABEAAAAAAAAAAAAAAIABngoAAHBwdC9wcmVzUHJvcHMueG1sUEsBAhQDFAAAAAgAYlwiXmczJo2bAQAAggMAABEAAAAAAAAAAAAAAIABEQwAAHBwdC92aWV3UHJvcHMueG1sUEsBAhQDFAAAAAgAYlwiXpMKbXUhBgAA5x0AABQAAAAAAAAAAAAAAIAB2w0AAHBwdC90aGVtZS90aGVtZTEueG1sUEsBAhQDFAAAAAgAYlwiXtj9jY+lAAAAtgAAABMAAAAAAAAAAAAAAIABLhQAAHBwdC90YWJsZVN0eWxlcy54bWxQSwECFAMUAAAACABiXCJepi2iNe4GAADSLgAAIQAAAAAAAAAAAAAAgAEEFQAAcHB0L3NsaWRlTWFzdGVycy9zbGlkZU1hc3RlcjEueG1sUEsBAhQDFAAAAAgAYlwiXhnL8fkNAQAAxgcAACwAAAAAAAAAAAAAAIABMRwAAHBwdC9zbGlkZU1hc3RlcnMvX3JlbHMvc2xpZGVNYXN0ZXIxLnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXkuJUFfAAwAArQwAACIAAAAAAAAAAAAAAIABiB0AAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQxMS54bWxQSwECFAMUAAAACABiXCJegGXhiLcAAAA2AQAALQAAAAAAAAAAAAAAgAGIIQAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDExLnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXgD97A0qBAAABREAACEAAAAAAAAAAAAAAIABiiIAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQxLnhtbFBLAQIUAxQAAAAIAGJcIl6AZeGItwAAADYBAAAsAAAAAAAAAAAAAACAAfMmAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0MS54bWwucmVsc1BLAQIUAxQAAAAIAGJcIl4BV+iLbQMAAJYLAAAhAAAAAAAAAAAAAACAAfQnAABwcHQvc2xpZGVMYXlvdXRzL3NsaWRlTGF5b3V0Mi54bWxQSwECFAMUAAAACABiXCJegGXhiLcAAAA2AQAALAAAAAAAAAAAAAAAgAGgKwAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDIueG1sLnJlbHNQSwECFAMUAAAACABiXCJei2DtWmMEAABYEQAAIQAAAAAAAAAAAAAAgAGhLAAAcHB0L3NsaWRlTGF5b3V0cy9zbGlkZUxheW91dDMueG1sUEsBAhQDFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAAAAAAAAAAAAAIABQzEAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQzLnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXk/KghwIBAAAaBIAACEAAAAAAAAAAAAAAIABRDIAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQ0LnhtbFBLAQIUAxQAAAAIAGJcIl6AZeGItwAAADYBAAAsAAAAAAAAAAAAAACAAYs2AABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0NC54bWwucmVsc1BLAQIUAxQAAAAIAGJcIl7ppMSP4wQAADYcAAAhAAAAAAAAAAAAAACAAYw3AABwcHQvc2xpZGVMYXlvdXRzL3NsaWRlTGF5b3V0NS54bWxQSwECFAMUAAAACABiXCJegGXhiLcAAAA2AQAALAAAAAAAAAAAAAAAgAGuPAAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDUueG1sLnJlbHNQSwECFAMUAAAACABiXCJeLbQm9RIDAAC4CAAAIQAAAAAAAAAAAAAAgAGvPQAAcHB0L3NsaWRlTGF5b3V0cy9zbGlkZUxheW91dDYueG1sUEsBAhQDFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAAAAAAAAAAAAAIABAEEAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQ2LnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXusXn3fmAgAAZwcAACEAAAAAAAAAAAAAAIABAUIAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQ3LnhtbFBLAQIUAxQAAAAIAGJcIl6AZeGItwAAADYBAAAsAAAAAAAAAAAAAACAASZFAABwcHQvc2xpZGVMYXlvdXRzL19yZWxzL3NsaWRlTGF5b3V0Ny54bWwucmVsc1BLAQIUAxQAAAAIAGJcIl7NyorVsgQAAMISAAAhAAAAAAAAAAAAAACAASdGAABwcHQvc2xpZGVMYXlvdXRzL3NsaWRlTGF5b3V0OC54bWxQSwECFAMUAAAACABiXCJegGXhiLcAAAA2AQAALAAAAAAAAAAAAAAAgAEYSwAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDgueG1sLnJlbHNQSwECFAMUAAAACABiXCJeWtO0knkEAAAxEgAAIQAAAAAAAAAAAAAAgAEZTAAAcHB0L3NsaWRlTGF5b3V0cy9zbGlkZUxheW91dDkueG1sUEsBAhQDFAAAAAgAYlwiXoBl4Yi3AAAANgEAACwAAAAAAAAAAAAAAIAB0VAAAHBwdC9zbGlkZUxheW91dHMvX3JlbHMvc2xpZGVMYXlvdXQ5LnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXjfGNfiNAwAAzQsAACIAAAAAAAAAAAAAAIAB0lEAAHBwdC9zbGlkZUxheW91dHMvc2xpZGVMYXlvdXQxMC54bWxQSwECFAMUAAAACABiXCJegGXhiLcAAAA2AQAALQAAAAAAAAAAAAAAgAGfVQAAcHB0L3NsaWRlTGF5b3V0cy9fcmVscy9zbGlkZUxheW91dDEwLnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXujkSdE5AwAAsyQAACgAAAAAAAAAAAAAAIABoVYAAHBwdC9wcmludGVyU2V0dGluZ3MvcHJpbnRlclNldHRpbmdzMS5iaW5QSwECFAMUAAAACABiXCJe/5WDaOEDAACwGQAAFQAAAAAAAAAAAAAAgAEgWgAAcHB0L3NsaWRlcy9zbGlkZTEueG1sUEsBAhQDFAAAAAgAYlwiXkHfSPy3AAAANgEAACAAAAAAAAAAAAAAAIABNF4AAHBwdC9zbGlkZXMvX3JlbHMvc2xpZGUxLnhtbC5yZWxzUEsBAhQDFAAAAAgAYlwiXlqgDq2jBQAA4w8AABcAAAAAAAAAAAAAAIABKV8AAGRvY1Byb3BzL3RodW1ibmFpbC5qcGVnUEsFBgAAAAAmACYAowsAAAFlAAAAAA==">PowerPoint-Beispiel laden</a>
        <a href="#diagramm">${icon('grid')}Verknüpfungen ausprobieren</a>
        <a href="#marke" hidden>${icon('colors')}Eigene Vorlage gestalten</a>
      </nav>
    </div>
  </section>`;
}

// The PDF generator imports these same pages. Preserve the correspondence even
// when a page has been inserted between matching paragraphs.
export function pdfSheets110(revised) {
  function sheet(number,title,paragraphs,note='') {
    return `<article class="sheet110">
      <header>Sternwarte <span>${revised?'Fassung B':'Fassung A'} · ${number}</span></header>
      <h3>${title}</h3>
      ${paragraphs.map(p=>`<p>${p}</p>`).join('')}
      ${note?`<footer>¹ ${note}</footer>`:''}
    </article>`;
  }
  const access = 'Der stufenlose Weg führt über die Rampe am Westtor.';
  const invitation = sheet(1,'Sternennacht',[
    'Am 12. September öffnen wir um 20 Uhr die Kuppel. Durch das große Teleskop sehen wir uns die Ringe des Saturn an.',
    'Wir treffen uns am Haupteingang der Sternwarte.'+(revised?'':'¹')
  ],revised?'':access);
  const directions = revised ? sheet(2,'Der Weg zur Kuppel',[
    'Vom Westtor¹ führt ein beleuchteter Weg zum Aufzug. Er hält direkt vor dem Eingang zur Kuppel.',
    'Wer mit dem Bus kommt, steigt an der Haltestelle „Sternwarte“ aus. Von dort sind es 150 Meter bis zum Westtor.'
  ],access) : null;
  const programme = sheet(revised?3:2,'Am Teleskop',[
    'Zuerst stellen wir das Okular für deine Augen ein. Warte einen Moment, bis sich deine Augen an die Dunkelheit gewöhnt haben.',
    'Bei bewölktem Himmel zeigen wir im Vortragssaal, wie die letzten Aufnahmen des Saturn entstanden sind.'
  ]);
  return [invitation,directions,programme];
}

function compare128(revision) {
  return `<div class="spotlight-page" aria-label="Quelle nachschlagen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="wechsel128" aria-labelledby="wechsel-title128" data-private>
      <h2 class="section-title" id="wechsel-title128">Wie lange war es noch mal?</h2>
      <p class="section-lead">Schau in der Quelle nach und ersetze die Lücke im Text durch den richtigen Zeitraum.</p>
      <noscript>Aktiviere JavaScript, um die Quelle einzublenden.</noscript>
      <div class="desk128" hidden>
        <div class="bar128">
          <strong><img alt="" width="32" height="32" src="${assetRoot}apps/write.svg?v=${revision}" loading="lazy">Write</strong>
          <strong hidden><img alt="" width="32" height="32" src="${assetRoot}apps/references.svg?v=${revision}" loading="lazy">References</strong>
          <button type="button" aria-controls="source128" aria-expanded="false" aria-describedby="keys128" aria-keyshortcuts="F9">Quelle</button>
        </div>
        <textarea aria-label="Beispieltext in Write" aria-describedby="keys128" spellcheck="false" autocomplete="off">Was bleibt vom Lesen?

Eine Gruppe las den Text mehrmals. Eine andere Gruppe versuchte, den Inhalt aus dem Gedächtnis wiederzugeben.

Nach […] erinnerte sich die zweite Gruppe an mehr Inhalte als die erste.

(Roediger &amp; Karpicke, 2006)</textarea>
        <article id="source128" tabindex="0" hidden aria-label="Quelle in References" aria-live="polite"></article>
        <p id="keys128">Halte „Quelle“ oder <kbd>F9</kbd> gedrückt. Lass los, um weiterzuschreiben. Ein kurzer Tipp oder die Eingabetaste beim Halten wechselt dauerhaft.</p>
      </div>
    </section>
  </div>`;
}

function practice117() {
  const groups=[
    ['Schule',[
      ['projekte97','Klassenbesuch planen',['Wähle „Schule“.','Lade die Klasse 8b zum Nordtor ein.','Lade die Einladung als TXT herunter.']],
      ['ausschnitt113','Ein Plakat gestalten',['Tippe auf den Mond, um ihn in den Mittelpunkt zu rücken.','Lade das Hochformat herunter.']],
      ['zeitsteuerung','Ein Referat proben',['Wähle „Ruhig“.','Starte die Probe mit „Vorführen“.','Halte die Probe an. Bei reduzierter Bewegung kannst du die Balken einzeln einblenden.']]
    ]],
    ['Studium',[
      ['projekte97','Eine Lesekarte schreiben',['Wähle „Studium“.','Formuliere eine Frage zu Platon.','Lade die Karte als Markdown herunter.']],
      ['arbeit91','Quellen prüfen',['Verknüpfe die Quelle von Roediger und Karpicke.','Ersetze den Platzhalter durch „eine Woche“.','Zitiere die bislang ungenutzte Quelle.']],
      ['vergleich110','Eine Fußnote finden',['Vergleiche die PDF-Fassungen.','Auf welcher Seite steht jetzt der Hinweis zum Westtor?']]
    ]],
    ['Verwaltung',[
      ['protokoll114','Aufgaben verteilen',['Lege drei Karten an.','Verschiebe die Adressprüfung vor den Versand.','Gib die Liste in Flow aus.']],
      ['abschlag111','Eine Rechnung prüfen',['Erstelle den Entwurf.','Ändere den Stückpreis der Einladungen auf 1,50 €.','Prüfe den neuen Abschlag.']],
      ['sicherung115','Einen Ordner retten',['Öffne das Testarchiv.','Stelle die Einladungen als Kopie wieder her.','Prüfe, ob der Termin am Südtor erhalten bleibt.']]
    ]]
  ];
  // Historical measurements from toolkit/verification/108.md through 116.md.
  const timings=[
    ['0.108 · Zehn Tabs','Eingabe nach 307,5 ms, zweites Bild nach 351,5 ms. Ziel für den Wechsel sind 100 ms.'],
    ['0.109 · Write','Bei 150 Seiten und 300 Quellen dauerte die Eingabe 41,4 ms und der Sprung zum Zitat 389,8 ms. Ziele sind 50 und 100 ms.'],
    ['0.110 · PDF','Bei 300 Seiten und 200 % Zoom vergingen in beiden Richtungen 33,4 ms pro Bild. Ziel sind 32 ms.'],
    ['0.111 · Data','Bei 100.000 Zeilen benötigte der Filterwechsel 138,5 ms. Ziel sind 100 ms.'],
    ['0.112 · Present','Bei zehn parallelen Effekten lag der Start auf der Bühne zwischen 54,9 und 77,8 ms, beim Publikum zwischen 43,3 und 68,6 ms. Ziel sind 50 ms.'],
    ['0.113 · Design','Beim Verschieben lagen 83,4 ms und beim Skalieren 116,8 ms zwischen zwei Bildern. Ziel sind 32 ms.'],
    ['0.114 · Boards','Bei 2.000 Karten dauerten Schwenken, Ziehen und Zoomen je 50 ms pro Bild. Ziel sind 32 ms.'],
    ['0.115 · Documents','Der Abbruch einer Prüfung von 500 MiB dauerte 3,9 ms, unter paralleler Last 140,9 ms. Ziel sind weniger als 100 ms.']
  ];
  return `<div class="spotlight-page" aria-label="Übungsplan" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="praxis117" aria-labelledby="practice-title117" data-private>
      <h2 class="section-title" id="practice-title117">Dein Übungsplan</h2>
      <p class="section-lead">Wähle einen Bereich und probiere drei Aufgaben aus. Du kannst jederzeit zum Übungsplan zurückkehren.</p>
      <div class="continue127" hidden>
        <div class="actions127">
          <button type="button" class="portal-link portal-link--primary" data-resume127 hidden>${icon('play')}<span></span></button>
          <button type="button" class="portal-link portal-link--quiet" data-forget127 hidden>${icon('clear')}Position löschen</button>
          <button type="button" class="portal-link portal-link--quiet" data-mode127 aria-pressed="false">${icon('forms')}Schritt für Schritt</button>
        </div>
        <p>Dieser Tab merkt sich Aufgabe, Schritt und Ansicht. Beim Neuladen gehen Eingaben in den Übungen verloren.</p>
      </div>
      <template>
        <aside class="guide127" data-private aria-label="Aufgabe aus dem Übungsplan">
          <strong></strong><p role="status" aria-atomic="true"></p>
          <div class="actions127">
            <button type="button" class="portal-link portal-link--quiet" data-prev127>${icon('previous')}Zurück</button>
            <button type="button" class="portal-link portal-link--primary" data-next127>${icon('next')}<span>Nächster Schritt</span></button>
            <button type="button" class="portal-link portal-link--quiet" data-view127>${icon('forms')}<span></span></button>
          </div>
        </aside>
      </template>
      ${groups.map(([group,tasks],index)=>`<details class="practice117-group" name="practice117" ${index?'':'open'}>
        <summary>${group}</summary>
        <ol>${tasks.map(([target,title,instruction])=>`<li>
          <div><a href="#${target}" data-task117>${title}${icon('arrow')}</a><p>${instruction.map(step=>`<span>${step}</span>`).join(' ')}</p></div>
          <label hidden>Meine Einschätzung
            <select autocomplete="off" aria-label="Meine Einschätzung für „${title}“">
              <option value="open">Noch offen</option>
              <option value="alone">Ohne Hilfe geschafft</option>
              <option value="help">Mit Hilfe geschafft</option>
              <option value="stuck">Nicht geschafft</option>
            </select>
          </label>
        </li>`).join('')}</ol>
      </details>`).join('')}
      <div class="practice117-progress" hidden>
        <label><input type="checkbox" autocomplete="off">Meine Einschätzung in diesem Tab festhalten</label>
        <p>Freiwillig. Deaktiviere die Auswahl oder lade die Seite neu, um deine Angaben zu löschen. Die Seite sendet deine Antworten an niemanden.</p>
        <output aria-live="polite"></output>
      </div>
      <noscript>Mit der Zurück-Taste des Browsers gelangst du wieder zu diesem Plan. Für interaktive Aufgaben brauchst du JavaScript.</noscript>
      <details class="practice117-report">
        <summary>Prüfstand und offene Ziele</summary>
        <h3>Freiwillige Tests</h3>
        <p>Für Schule, Studium und Verwaltung sind jeweils fünf Personen vorgesehen. Für jede Gruppe sind bisher 0 von 5 Teilnahmen dokumentiert. Vor jedem Test ist die Einwilligung der Person nötig. Das Ziel von vier selbstständigen Abschlüssen pro Gruppe ist noch ungeprüft. Deine eigene Einschätzung fließt hier nicht ein.</p>
        <h3>Technische Messungen</h3>
        <p>Die Werte stammen aus automatisierten Chromium-Tests der genannten Versionen. Beim 95. Perzentil lagen 95 % der gemessenen Zeiten höchstens beim angegebenen Wert. Bei PDF und Design steht hier der mittlere der drei Durchlaufwerte. Die Last war unterschiedlich.</p>
        <dl>${timings.map(([label,value])=>`<dt>${label}</dt><dd>${value}</dd>`).join('')}</dl>
        <p><strong>Browserstart mit leerem Profil</strong> · Ein einzelner Durchlauf dauerte bei 0.107 rund 2,39 Sekunden, bei 0.115 rund 3,38 und bei 0.116 rund 3,15 Sekunden. Bei einer neuen Messung lag der Median aus drei Durchläufen bei 3,00 Sekunden für 0.117 und 3,84 Sekunden für 0.126. Der Wiederanlauf dauerte 5,07 und 4,69 Sekunden.</p>
        <p>Der Vergleich auf zwei physischen Windows-Geräten einschließlich Kaltstart, erster Eingabe, langer Einzelbilder und Speicher nach einer Stunde steht noch aus.</p>
      </details>
    </section>
  </div>`;
}

function materials126(revision) {
  return `<div class="spotlight-page" aria-label="Materialliste vergleichen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="material126" aria-labelledby="material-title126" data-private>
      <h2 class="section-title" id="material-title126">Zwei Stative, eine Kamera</h2>
      <p class="section-lead">Für die Sternennacht braucht ihr beide Stative. Die Kamera steht versehentlich zweimal auf der Liste. Sortiere die Notiz mit Flow und verwirf nur die Löschung des zweiten Stativs.</p>
      <noscript>Aktiviere JavaScript, um die Liste zu vergleichen.</noscript>
      <div class="materials126" hidden>
        <div>
          <h3><img src="${assetRoot}apps/notes.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Notes</h3>
          <textarea aria-label="Materialliste der Sternwarte" rows="7" maxlength="1500" autocomplete="off" spellcheck="false">Stativ
Kamera
Akku
Stativ
Kamera
Ladekabel</textarea>
        </div>
        <div>
          <h3><img src="${assetRoot}apps/flow.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Flow</h3>
          <p>Sortiere alphabetisch und prüfe gleiche Einträge.</p>
          <button type="button" class="portal-link portal-link--primary" data-start126>${icon('flow')}Liste sortieren</button>
          <div class="duplicates126" hidden></div>
          <template><div><b></b><small></small>
            <button type="button" class="portal-link portal-link--quiet">${icon('reset')}<span></span></button>
          </div></template>
        </div>
        <div>
          <h3><img src="${assetRoot}apps/code.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Code</h3>
          <ol aria-label="Vorschau der sortierten Liste"></ol>
          <p class="empty126">Hier erscheint dein Vorschlag.</p>
        </div>
      </div>
      <p role="status"></p>
      <div class="restore115-actions">
        <button type="button" class="portal-link portal-link--primary" data-apply126 hidden>${icon('enter')}In Notes übernehmen</button>
        <button type="button" class="portal-link portal-link--quiet" data-cancel126 hidden>${icon('clear')}Abbrechen</button>
        <button type="button" class="portal-link portal-link--quiet" data-reset126 hidden>${icon('reset')}Zurücksetzen</button>
      </div>
    </section>
  </div>`;
}

function formats125(revision) {
  const layouts=[['design','Design',1000,1000],['present','Present',1440,810],['rechnungen','Rechnungen',880,1244]];
  return `<div class="spotlight-page" aria-label="Vorlagen vergleichen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="vorlagen125" aria-labelledby="formats-title125" data-private>
      <h2 class="section-title" id="formats-title125">Ein Titel in drei Formaten</h2>
      <p class="section-lead">Ändere Schrift und Farbe für Plakat, Folie und Rechnung. Probiere einen langen Titel aus und prüfe, ob er überall Platz hat.</p>
      <noscript>Aktiviere JavaScript, um die Vorlagen anzupassen.</noscript>
      <div class="style125" hidden>
        <label>Titel<input value="Sternennacht" maxlength="160" autocomplete="off"></label>
        <label>Schrift<select>
          <option value="800 1px Kulinna">Montserrat ExtraBold</option>
          <option value="700 1px Inter">Inter Bold</option>
          <option value="700 1px Georgia, serif">Georgia</option>
        </select></label>
        <fieldset><legend>Akzentfarbe</legend>
          ${[['#fb0c7f','Pink'],['#0c7ffb','Blau'],['#04dea6','Mint']].map(([value,label],i)=>`<label><input type="radio" name="accent125" value="${value}" ${i?'':'checked'}>${label}</label>`).join('')}
        </fieldset>
        <button type="button" class="portal-link portal-link--quiet">${icon('reset')}Zurücksetzen</button>
      </div>
      <div class="layouts125" hidden>
        ${layouts.map(([asset,name,width,height])=>`<section>
          <h3><img src="${assetRoot}apps/${asset}.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">${name}</h3>
          <div><canvas data-width="${width}" data-height="${height}" role="img"></canvas></div>
          <p></p><button type="button" class="portal-link portal-link--quiet" disabled aria-label="${name} als PNG herunterladen">${icon('download')}PNG herunterladen</button>
        </section>`).join('')}
      </div>
      <p role="status"></p>
    </section>
  </div>`;
}

function rehearse124(revision) {
  return `<div class="spotlight-page" aria-label="Präsentation proben" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="probe124" aria-labelledby="probe-title124" data-private>
      <h2 class="section-title" id="probe-title124">Zwei Klicks auf der Bühne</h2>
      <p class="section-lead">Klicke zweimal schnell auf die Folie. Sieh in der Zeitleiste, wie lange beide Bewegungen gleichzeitig laufen. Probe dann den zweiten Abschnitt.</p>
      <noscript>Aktiviere JavaScript, um den Ablauf zu proben.</noscript>
      <div class="rehearse124" hidden>
        <div>
          <h3><img src="${assetRoot}apps/present.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Present</h3>
          <button type="button" class="stage124" aria-describedby="probe-state124">
            <span class="star124">Sternwarte</span><i class="moon124" aria-hidden="true"></i>
            <b>Sternennacht</b><span class="date124">11. September 2027</span><span class="place124">18 Uhr · Südtor</span>
          </button>
          <p role="status" id="probe-state124"></p>
        </div>
        <div>
          <h3><img src="${assetRoot}apps/motion.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Motion</h3>
          <div class="parts124" role="group" aria-label="Abschnitt wählen">
            <button type="button" aria-pressed="true">1 · Auftakt</button>
            <button type="button" aria-pressed="false">2 · Termin</button>
          </div>
          <div class="tracks124">
            <p><span></span><i></i></p>
            <p><span></span><i></i></p>
          </div>
          <p class="result124"></p>
          <div class="restore115-actions">
            <button type="button" class="portal-link portal-link--primary" data-arm124>${icon('reset')}Neu proben</button>
            <button type="button" class="portal-link portal-link--quiet" data-play124>${icon('play')}Abspielen</button>
          </div>
          <label><input type="checkbox" autocomplete="off">Ohne Bewegung</label>
        </div>
      </div>
    </section>
  </div>`;
}

function prices123(revision) {
  const rows=[['Plakate',20,'2,50'],['Einladungen',120,'1,35']];
  return `<div class="spotlight-page" aria-label="Preise in den Entwurf übernehmen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="preise123" aria-labelledby="prices-title123" data-private>
      <h2 class="section-title" id="prices-title123">Welche Preise gelten?</h2>
      <p class="section-lead">Die Druckerei hat zwei Preise geändert. Für die Einladungen gilt noch das alte Angebot. Übernimm nur den neuen Plakatpreis.</p>
      <noscript>Aktiviere JavaScript, um die Preise abzugleichen.</noscript>
      <div class="prices123" hidden>
        <div>
          <h3><img src="${assetRoot}apps/data.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Data</h3>
          <p>Netto je Stück in Euro</p>
          ${rows.map(([name,count,unit],i)=>`<div class="item123" data-units="${count}">
            <label for="price123-${i}">${count} ${name}<small></small></label>
            <input id="price123-${i}" value="${unit}" inputmode="decimal" autocomplete="off" required aria-label="${name} · Nettopreis je Stück in Euro" aria-describedby="hint123">
            <label><input type="checkbox" autocomplete="off" disabled aria-label="${name} in die Vorschau übernehmen">Übernehmen</label>
          </div>`).join('')}
          <button type="button" class="portal-link portal-link--quiet" data-propose123>${icon('grid')}Neue Preise einsetzen</button>
        </div>
        <div>
          <h3><img src="${assetRoot}apps/rechnungen.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Rechnungen</h3>
          <article>
            <h4>Sternennacht</h4>
            <p>Druckauftrag · Entwurf</p>
            <table aria-label="Beträge in Euro vor und nach der Auswahl">
              <thead><tr><th>Posten</th><th>Bisher</th><th>Vorschau</th></tr></thead>
              <tbody>${['Plakate','Einladungen','Netto','USt. 19 %','Brutto'].map(title=>`<tr><th scope="row">${title}</th><td></td><td></td></tr>`).join('')}</tbody>
            </table>
          </article>
        </div>
      </div>
      <p role="status" id="hint123"></p>
      <div class="restore115-actions">
        <button type="button" class="portal-link portal-link--primary" data-save123 hidden>${icon('enter')}Auswahl übernehmen</button>
        <button type="button" class="portal-link portal-link--quiet" data-undo123 hidden>${icon('reset')}Rückgängig</button>
        <button type="button" class="portal-link portal-link--quiet" data-reset123 hidden>${icon('reset')}Zurücksetzen</button>
      </div>
      <p class="note123">In Rechnungen findest du „Data abgleichen“ unter „Positionen“. Ausgestellte Rechnungen bleiben unverändert.</p>
    </section>
  </div>`;
}

function transfer122(revision) {
  return `<div class="spotlight-page" aria-label="PDF-Kommentare übertragen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="kommentare122" aria-labelledby="review-title122" data-private>
      <h2 class="section-title" id="review-title122">Wohin gehört die Frage?</h2>
      <p class="section-lead">Der Rundgang im Programm der Sternwarte ist nach hinten gerückt. Zwei Gruppen treffen sich jetzt am selben Ort. Ordne die Frage zur Abholung einer Gruppe zu.</p>
      <noscript>Aktiviere JavaScript, um die Kommentare zu übertragen.</noscript>
      <div class="review122" hidden>
        <div>
          <h3>${icon('comment')}Kommentare der ersten Fassung</h3>
          <p>Rundgang · bisher an erster Stelle</p>
          <blockquote>„Ist die Kuppel stufenlos erreichbar?“</blockquote>
          <p class="reply122">${icon('enter')}Ja, mit dem Aufzug.</p>
          <p>Südtor · zwei Fundstellen</p>
          <blockquote>„Wer holt die Gruppe ab?“</blockquote>
          <fieldset>
            <legend>Die Frage gehört zur …</legend>
            ${['Schulgruppe','Abendgruppe'].map((name,i)=>`<label><input name="destination122" type="radio" autocomplete="off" value="${i}">${name}</label>`).join('')}
          </fieldset>
        </div>
        <div>
          <h3><img src="${assetRoot}apps/pdf.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Neue PDF-Fassung</h3>
          <article>
            <h4>Sternennacht</h4>
            <time datetime="2027-09-11">Samstag, 11. September 2027</time>
            <p><b>18 Uhr · Schulgruppe</b><span>Bitte am Südtor warten.</span></p>
            <p><b>19 Uhr · Rundgang</b><mark>Der Rundgang beginnt in der Kuppel.</mark></p>
            <p><b>21 Uhr · Abendgruppe</b><span>Bitte am Südtor warten.</span></p>
          </article>
        </div>
      </div>
      <p role="status"></p>
      <div class="restore115-actions">
        <button type="button" class="portal-link portal-link--primary" data-save122 hidden>${icon('download')}PDF mit Kommentaren</button>
        <button type="button" class="portal-link portal-link--quiet" data-reset122 hidden>${icon('reset')}Zurücksetzen</button>
      </div>
      <p class="note122">Die PDF enthält zwei Kommentare und eine Antwort. Öffne sie in einem PDF-Reader mit Kommentarliste, um den Gesprächsverlauf zu sehen.</p>
    </section>
  </div>`;
}

function excerpt121(revision) {
  const sources=researchPapers.slice(0,2);
  return `<div class="spotlight-page" aria-label="Absatz mit Quellen exportieren" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="auszug121" aria-labelledby="excerpt-title121" data-private>
      <h2 class="section-title" id="excerpt-title121">Der richtige Beleg</h2>
      <p class="section-lead">Im Absatz ist die falsche Studie zitiert. Wähle in References den Artikel von 2006 und prüfe, was im Auszug steht.</p>
      <noscript>Aktiviere JavaScript, um den Beleg zu korrigieren.</noscript>
      <div class="proof121" hidden>
        <div>
          <h3><img src="${assetRoot}apps/write.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">Write</h3>
          <article>
            <h4>Was bleibt nach einer Woche?</h4>
            <p>${sources[0].finding} <strong data-cite121></strong>.<sup>1</sup></p>
            <p class="note121"><sup>1</sup> Mit „Abruf“ ist das Erinnern ohne Blick in die Vorlage gemeint.</p>
          </article>
        </div>
        <div>
          <h3><img src="${assetRoot}apps/references.svg?v=${revision}" alt="" width="34" height="34" loading="lazy">References</h3>
          <fieldset>
            <legend>Welche Studie belegt den Absatz?</legend>
            ${sources.map((source,i)=>`<label>
              <input type="radio" name="source121" value="${i}" autocomplete="off" ${i?'checked':''}>
              <span><b>${source.short}</b><small>${source.title}</small></span>
            </label>`).join('')}
          </fieldset>
          <h4>Quelle im Auszug</h4>
          ${sources.map(source=>`<p class="source121" hidden>
            <b>${source.short}</b> · ${source.journal}, ${source.volume}(${source.issue}), S. ${source.pages.join('–')}
            <a href="https://doi.org/${source.doi}" target="_blank" rel="noopener noreferrer">${source.doi}${icon('external')}</a>
          </p>`).join('')}
        </div>
      </div>
      <p role="status"></p>
      <div class="restore115-actions">
        <button type="button" class="portal-link portal-link--primary" data-save121 hidden>${icon('download')}Auszug als HTML</button>
        <button type="button" class="portal-link portal-link--quiet" data-reset121 hidden>${icon('reset')}Zurücksetzen</button>
      </div>
      <p class="note121">In Write findest du „Auszug exportieren“ unter „Datei“. Dort kannst du auch DOCX wählen oder den Auszug als PDF drucken.</p>
    </section>
  </div>`;
}

function singleFile120() {
  return `<div class="spotlight-page" aria-label="Einzelne Dateien wiederherstellen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="einzeldatei120" aria-labelledby="file-title120">
      <h2 class="section-title" id="file-title120">Eine Datei zurückholen</h2>
      <p class="section-lead">In der Anfahrt fehlt die Buslinie. Wähle nur „Anfahrt.txt“ aus dem Testarchiv. Der neue Treffpunkt am Südtor soll bleiben.</p>
      <p class="path120">${icon('file')}Documents / Einladungen</p>
      <noscript>Aktiviere JavaScript, um die Dateien im Testarchiv zu vergleichen.</noscript>
      <fieldset hidden>
        <legend>Dateien für die Wiederherstellung auswählen</legend>
      </fieldset>
      <p role="status" aria-atomic="true"></p>
      <div class="restore115-actions">
        <button type="button" class="portal-link portal-link--primary" data-create120 hidden>${icon('enter')}Als Kopie wiederherstellen</button>
        <button type="button" class="portal-link portal-link--quiet" data-reset120 hidden>${icon('reset')}Zurücksetzen</button>
      </div>
      <p class="note120">Die Übung ändert nur die Beispieldaten in diesem Tab. <a href="#sicherung115">Einen ganzen Ordner zurückholen</a></p>
    </section>
  </div>`;
}

function restoreExample115() {
  return `<div class="spotlight-page" aria-label="Wiederherstellung üben" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="sicherung115" aria-labelledby="restore-title115">
      <h2 class="section-title" id="restore-title115">Ein Ordner aus der Sicherung</h2>
      <p class="section-lead">Im Ordner „Einladungen“ fehlt die Kontaktliste. Hole sie zurück, ohne den neuen Treffpunkt zu verlieren. Die Übung läuft nur mit Beispieldaten in diesem Tab.</p>
      <button type="button" class="portal-link portal-link--primary" data-open115 hidden>${icon('file')}Testarchiv öffnen</button>
      <noscript>Aktiviere JavaScript, um die Wiederherstellung zu üben.</noscript>
      <div data-restore115 hidden>
        <div class="restore115-controls">
          <fieldset data-folder115><legend>Ordner im Testarchiv</legend></fieldset>
          <label>Bei gleichen Namen<select data-rule115>
            <option value="rename">Kopien umbenennen</option><option value="skip">Betroffene Dateien und Ordner überspringen</option>
          </select></label>
        </div>
        <div class="restore115-columns">
          <div><h3>Vorher</h3><ul data-before115></ul></div>
          <div><h3>Nachher <span>· Vorschau</span></h3><ul data-after115></ul></div>
        </div>
        <p data-unchanged115></p>
      </div>
      <p data-status115 aria-live="polite" aria-atomic="true"></p>
      <div class="restore115-actions">
        <button type="button" class="portal-link portal-link--primary" data-copy115 hidden>${icon('enter')}Als Kopie wiederherstellen</button>
        <button type="button" class="portal-link portal-link--quiet" data-cancel115 hidden>${icon('clear')}Abbrechen</button>
        <button type="button" class="portal-link portal-link--quiet" data-again115 hidden>${icon('reset')}Erneut üben</button>
      </div>
      <details>
        <summary>In Documents üben</summary>
        <p>Öffne das Testarchiv ausschließlich in Documents über „Sicherung durchsuchen“. Wähle einen Ordner und dann „Als Kopie wiederherstellen“. Die vollständige Wiederherstellung in den Einstellungen würde dein Profil ersetzen.</p>
        <a href="/muster/sternwarte.ktransfer" download="Sternwarte-Testarchiv.ktransfer">${icon('download')}Testarchiv herunterladen (.ktransfer)</a>
      </details>
    </section>
  </div>`;
}

function orderExample114() {
  const notes = [
    ['Nora','will bis Mittwoch','den Lageplan prüfen'],
    ['Ali','kann am Freitag','die Einladungen verschicken'],
    ['Lou','soll vorher noch','die Adresse bestätigen']
  ];
  return `<div class="spotlight-page" aria-label="Aufgaben aus einer Notiz" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="protokoll114" aria-labelledby="order-title114">
      <h2 class="section-title" id="order-title114">Was kommt zuerst?</h2>
      <p class="section-lead">Das Team der Sternwarte plant die offene Nacht. Ordne die Aufgaben so, dass die Adresse vor dem Versand feststeht.</p>
      <div class="order114-grid">
        <div>
          <h3>${icon('notes')}Notes · Sitzungsprotokoll</h3>
          ${notes.map(([who,when,what])=>`<p data-source114 tabindex="-1"><b>${who}</b> ${when} <strong>${what}</strong>.</p>`).join('')}
          <button type="button" class="order114-action" data-create114 hidden>${icon('boards')}Drei Karten anlegen</button>
          <button type="button" data-reset114 hidden>${icon('reset')}Zurücksetzen</button>
          <noscript>Aktiviere JavaScript, um die Aufgaben in Boards neu zu ordnen.</noscript>
        </div>
        <div data-board114 hidden>
          <h3>${icon('boards')}Boards · Reihenfolge</h3>
          <ol></ol>
          <template>
            <li>
              <button type="button" data-origin114></button>
              <button type="button" data-move114="-1">${icon('previous')}</button>
              <button type="button" data-move114="1">${icon('next')}</button>
            </li>
          </template>
          <p>Verschiebe die Karten mit den Pfeilen oder den Pfeiltasten. Ein Klick auf die Aufgabe zeigt die Textstelle in Notes.</p>
          <button type="button" class="order114-action" data-run114>${icon('flow')}In Flow ausgeben</button>
        </div>
      </div>
      <p role="status" aria-atomic="true"></p>
      <div data-result114 hidden>
        <h3 tabindex="-1">${icon('flow')}Flow · Aufgabenliste</h3>
        <ol></ol>
        <button type="button" class="order114-action" data-save114>${icon('download')}Als TXT herunterladen</button>
      </div>
    </section>
  </div>`;
}

function focalExample113() {
  const formats=[['Querformat',1920,1080],['Quadrat',1080,1080],['Hochformat',1080,1350]];
  return `<div class="spotlight-page" aria-label="Bildausschnitt wählen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="ausschnitt113" aria-labelledby="focal-title113">
      <div class="focal113-top">
        <div>
          <h2 class="section-title" id="focal-title113">Was bleibt im Bild?</h2>
          <p class="section-lead">Tippe auf den Mond oder die Kuppel. Alle drei Ausschnitte richten sich nach diesem Punkt.</p>
          <div class="focal113-controls" hidden>
            <p>Ziehe eine Zahl nach links oder rechts, oder gib den Wert direkt ein.</p>
            <label>Horizontal<input type="number" inputmode="numeric" min="0" max="100" value="79" required>%</label>
            <label>Vertikal<input type="number" inputmode="numeric" min="0" max="100" value="57" required>%</label>
            <label>Zoom<input type="number" inputmode="numeric" min="100" max="225" value="115" required>%</label>
            <button type="button">${icon('reset')}Zurücksetzen</button>
          </div>
          <p role="status"></p>
          <noscript>Aktiviere JavaScript, um den Bildausschnitt zu wählen. <a href="/muster/sternenhimmel.svg">Original öffnen</a></noscript>
        </div>
        <div class="focal113-image">
          <img width="3840" height="2160" loading="lazy" decoding="async" draggable="false" src="/muster/sternenhimmel.svg" alt="Vollmond über der Kuppel der Sternwarte">
          <i hidden aria-hidden="true"></i>
        </div>
      </div>
      <div class="focal113-formats" hidden>
        ${formats.map(([name,width,height])=>`<figure>
          <canvas width="${width/3}" height="${height/3}" role="img" aria-label="Sternwarte im Format ${width} × ${height}"></canvas>
          <figcaption>
            <button type="button" data-focal113="${name}" aria-label="${name} als PNG herunterladen">${icon('download')}${name}</button>
            <small>${width} × ${height} px</small>
          </figcaption>
        </figure>`).join('')}
      </div>
    </section>
  </div>`;
}

function invoiceExample111() {
  const rows = [['Plakate',20,'2,50'],['Einladungen',120,'1,35'],['Programme',80,'0,85']];
  return `<div class="spotlight-page" aria-label="Abschlagsrechnung erstellen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="abschlag111" aria-labelledby="invoice-title111">
      <h2 class="section-title" id="invoice-title111">Vom Preis zum Abschlag</h2>
      <p class="section-lead">Die Druckerei berechnet für die Sternennacht vorab 50 % des Auftrags. Erstelle den Entwurf und ändere dann einen Preis in Data.</p>
      <div class="invoice111-layout">
        <form hidden>
          <h3>Data · Druckauftrag</h3>
          <table aria-label="Druckauftrag für die Sternennacht">
            <thead><tr><th>Position</th><th>Stück</th><th>Netto je Stück</th></tr></thead>
            <tbody>${rows.map(([name,count,unit],i)=>`<tr>
              <th scope="row"><label for="price111-${i}">${name}</label></th><td>${count}</td>
              <td><input id="price111-${i}" value="${unit}" aria-describedby="hint111" inputmode="decimal" autocomplete="off" maxlength="7" required> €</td>
            </tr>`).join('')}</tbody>
          </table>
          <p id="hint111">Preise in Euro, höchstens zwei Nachkommastellen.</p>
          <div class="invoice111-actions">
            <button type="submit">${icon('file')}Entwurf erstellen</button>
            <button type="reset">${icon('reset')}Zurücksetzen</button>
          </div>
        </form>
        <div>
          <h3>Rechnungen · Entwurf</h3>
          <article hidden aria-label="Abschlagsrechnung, Beispiel">
            <h4>Abschlagsrechnung</h4>
            <p>Sternennacht · Druckauftrag</p>
            <dl>
              <div><dt>Auftrag netto</dt><dd></dd></div>
              <div><dt>50 % Abschlag</dt><dd></dd></div>
              <div><dt>19 % Umsatzsteuer</dt><dd></dd></div>
              <div><dt>Jetzt fällig</dt><dd></dd></div>
            </dl>
          </article>
          <noscript>Für 280,00 € netto beträgt der Abschlag 140,00 €. Mit 19 % Umsatzsteuer sind das 166,60 €. Aktiviere JavaScript, um die Preise selbst zu ändern.</noscript>
          <div role="status" aria-atomic="true"></div>
          <div class="invoice111-actions" data-review hidden>
            <button type="button" data-approve111>${icon('enter')}Übernehmen</button>
            <button type="button" data-revert>Preise zurücksetzen</button>
          </div>
        </div>
      </div>
    </section>
  </div>`;
}

function pdfCompare110() {
  const a=pdfSheets110(false), b=pdfSheets110(true);
  const steps=[
    ['Einladung','Die Fußnote zum stufenlosen Weg stand in Fassung A auf Seite 1. In Fassung B fehlt sie hier.'],
    ['Neue Seite','Fassung B hat eine neue Seite zur Anreise. Hier steht jetzt die Fußnote zum Westtor.'],
    ['Programm','Der Abschnitt „Am Teleskop“ steht jetzt auf Seite 3. Sein Text ist gleich geblieben.']
  ];
  return `<div class="spotlight-page" aria-label="PDF-Fassungen vergleichen" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section id="vergleich110" aria-labelledby="compare-title110">
      <h2 class="section-title" id="compare-title110">Wo ist die Fußnote?</h2>
      <p class="section-lead">Vergleiche die beiden Fassungen der Einladung. Wähle einen Abschnitt, um in beiden PDFs zur passenden Stelle zu springen.</p>
      <fieldset>
        <legend>Abschnitt vergleichen</legend>
        ${steps.map(([title],index)=>`<label><input type="radio" name="page110" value="${index}"${index===0?' checked':''}>${title}</label>`).join('')}
      </fieldset>
      ${steps.map(([title,note],index)=>`<div class="spread110" data-page110="${index}" role="group" aria-label="${title}">
        ${a[index]||'<p class="blank110">Fassung A hat hier keine eigene Seite.</p>'}
        ${b[index]}
        <p class="change110">${note}</p>
      </div>`).join('')}
      <nav aria-label="Beide Fassungen einzeln herunterladen">
        ${link('/muster/sternennacht-a.pdf','PDF A · 2 Seiten','download','secondary',' download')}
        ${link('/muster/sternennacht-b.pdf','PDF B · 3 Seiten','download','secondary',' download')}
      </nav>
    </section>
  </div>`;
}

function documentPairDemo(revision, back) {
  return `<div class="spotlight-page" role="region" aria-label="Dokumentenpaar">
    <a class="spotlight-back" href="#${back}">${icon('arrow')}Zur Übersicht</a>
    <section id="dokumentenpaar" aria-labelledby="pair-title">
      <h2 class="section-title" id="pair-title">Drei Dokumente, ein Projekt.</h2>
      <p class="section-lead">Ändere die Uhrzeit in der Einladung, im Code und in der Notiz. Springe zurück zu deiner letzten Änderung.</p>
      <div class="pair-switch" role="group" aria-label="Dokument auswählen" hidden>
        <button type="button" aria-controls="invite108" aria-pressed="true"><img src="${assetRoot}apps/write.svg?v=${revision}" alt="" width="28" height="28">Write</button>
        <button type="button" aria-controls="web108" aria-pressed="false"><img src="${assetRoot}apps/code.svg?v=${revision}" alt="" width="28" height="28">Code</button>
        <button type="button" aria-controls="notes118" aria-pressed="false"><img src="${assetRoot}apps/notes.svg?v=${revision}" alt="" width="28" height="28">Notes</button>
        <span><kbd>F8</kbd> zum Wechseln</span>
      </div>
      <textarea id="invite108" rows="7" aria-label="Write · Einladung" autocomplete="off" spellcheck="false">Ein Abend in der Sternwarte

Am 12. September öffnen wir um 20 Uhr die Kuppel. Gemeinsam suchen wir den Ringnebel im Sternbild Leier.

Treffpunkt ist der Haupteingang.</textarea>
      <textarea id="web108" rows="7" aria-label="Code · Einladung für die Website" autocomplete="off" spellcheck="false">&lt;article&gt;
  &lt;h1&gt;Ein Abend in der Sternwarte&lt;/h1&gt;
  &lt;p&gt;12. September um 20 Uhr&lt;/p&gt;
  &lt;p&gt;Treffpunkt am Haupteingang&lt;/p&gt;
&lt;/article&gt;</textarea>
      <textarea id="notes118" rows="7" aria-label="Notes · Ablauf" autocomplete="off" spellcheck="false">Sternennacht

19 Uhr · Teleskop einrichten
20 Uhr · Kuppel öffnen
21 Uhr · Fragen aus dem Publikum</textarea>
      <div class="back118" hidden>
        <button type="button" disabled>${icon('arrow')}<span>Zur letzten Änderung</span></button>
        <output aria-live="polite">Tippe nach dem Wechsel ein Zeichen ein.</output>
      </div>
      <p class="pair-info">Die Übung speichert keine Dateien und führt keinen Code aus. Beim Neuladen gehen Änderungen verloren.</p>
      <details>
        <summary>Wie schnell kann ich weiterschreiben?</summary>
        <p>Die <b>Ladezeit</b> reicht vom Öffnen eines Dokuments bis zur Anzeige seines Inhalts. Die <b>Zeit bis zur ersten sichtbaren Eingabe</b> beschreibt hier die Reaktion des ausgewählten Feldes auf das erste getippte Zeichen.</p>
        <p>Die Messung hier beginnt mit der ersten Eingabe nach einem Wechsel und endet beim zweiten Bildschirmtakt des Browsers. Sie bleibt lokal und beschreibt nur die drei Textfelder dieser Übung. Die vollständigen Editoren laden separat.</p>
      </details>
    </section>
  </div>`;
}

function portalContent(request, { browser, windows }, assetRevision, captureVersion, key) {
  const [current] = portalReleases(browser, windows);
  const planning = supportsPlanning(browser);
  const research = supportsResearch(browser);
  const gallery = supportsGallery(browser);
  const flow = supportsFlow(browser);
  const team = supportsTeam(browser);
  const forms = supportsForms(browser);
  const tools = [
    ['/colors/', 'Colors', 'Farbharmonien entwickeln und Kontraste prüfen.', 'colors'],
    ['/studio/type.html', 'Typostudio', 'Schriftgrößen und Zeilenabstände im Satzbild vergleichen.', 'type'],
    ['/studio/grid.html', 'Rasterstudio', 'Spalten, Stege und Ränder für das Layout abstimmen.', 'grid'],
  ];
  // Compose only the sections needed by this route. Keep the original root
  // fragments available for bookmarks and links from released applications.
  const back = {apps:'werkzeuge',tour:'chapters',help:'hilfe'}[key] ?? 'entdecken';
  const homeIntro = () => `
  <section class="portal-hero" aria-labelledby="toolkit-title">
    <div class="portal-hero-heading">
      <h1 id="toolkit-title">Kulinna <em>Toolkit</em></h1>
      <p class="toolkit-intro">Texte, Tabellen und Präsentationen an einem Ort.</p>
    </div>
    <div class="portal-actions">
      ${launchLink()}
      ${windows ? windowsLink(request, windows) : link(updateRoot,'Downloads','download','secondary')}
    </div>
    <div class="product-stage">
      ${supportsToolkitPreview(browser) && supportsOriginalPreview(browser) ? `<div class="stage-picker" role="group" aria-label="App im Titelbild auswählen" hidden>
        ${portalApps.filter(({area})=>['writer','slides','data','references'].includes(area)).map(({area,name,asset,screenshot,task})=>
          `<button type="button" aria-label="${name}" aria-pressed="${area==='slides'}" data-cover="${area}" data-srcset="${previewSet(asset, assetRevision)}" data-cover-src="${assetRoot}apps/${asset}.webp?v=${assetRevision}" data-alt="${screenshot}">
            <img src="${assetRoot}apps/${asset}.svg?v=${assetRevision}" width="52" height="52" alt=""><strong>${name}</strong><small>${task}</small>
          </button>`).join('')}
      </div><p class="cover-feedback" role="status"></p>` : ''}
      <a class="stage-demo" href="${supportsToolkitPreview(browser) ? '#vorschau' : '#werkzeuge'}" data-portal-demo-nav>
        <img sizes="${coverSizes}" srcset="${previewSet('present',assetRevision)}" src="${assetRoot}apps/present.webp?v=${assetRevision}" width="1920" height="1080" alt="Present mit der Präsentation Raumzeichen" fetchpriority="high">
        <span class="stage-play">${icon('play')}Demo starten</span>
      </a>
    </div>
  </section>
  ${tour()}
  ${security()}
  ${repairNotice(windows)}`;
  const finder = () => toolFinder(assetRevision, captureVersion, planning, flow, forms, key==='apps');
  const demo = () => `
  <div class="spotlight-page" aria-label="Live-Demo" role="region">
    <a class="spotlight-back" href="#${key==='tour'?'chapters':'content'}">${icon('arrow')}Zur Übersicht</a>
    ${productPreview(browser, assetRevision)}
  </div>`;
  const tour = () => `
  <div class="observatory-tour">
  ${connectedExample(assetRevision)}
  </div>`;
  const security = () => `
  <section id="sicherheit" aria-labelledby="local-title">
    <h2 id="local-title" class="section-title">
      <svg viewBox="0 0 96 100" aria-hidden="true" fill="none" stroke="url(#lock-color)" stroke-width="6">
        <defs><linearGradient id="lock-color" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffab98"/><stop offset=".48" stop-color="#fa5caf"/><stop offset="1" stop-color="#9a87ff"/></linearGradient></defs>
        <path d="M27 44V29a21 21 0 0 1 42 0v15"/><rect x="14" y="44" width="68" height="48" rx="11"/><path d="M48 64v10" stroke-linecap="round"/>
      </svg>Sicherheit
    </h2>
    <div>
      <h3>Lokal speichern</h3>
      <p>Im Browser bleiben deine Dokumente im aktuellen Browserprofil. Sichere sie auf deinem Gerät, bevor du die Websitedaten löschst.</p>
      ${link('/toolkit/hilfe/#starthilfe','Dateien speichern','arrow')}
    </div>
    <div>
      <h3>Sicherungen schützen</h3>
      <p>Eine vollständige Sicherung enthält Dokumente und Einstellungen. Bewahre sie geschützt auf, denn Toolkit verschlüsselt die Sicherungsdatei nicht.</p>
      ${link('#umzug106','Daten übertragen','arrow')}
    </div>
  </section>`;
  const samples = () => `
  <section id="entdecken" aria-labelledby="${key==='home'?'showcase-title':'page-title'}">
    ${key==='home' ? `<h2 class="section-title" id="showcase-title">Toolkit ausprobieren</h2>
    <p class="section-lead">Arbeite mit Beispieldateien und probiere die Werkzeuge im Browser aus.</p>` : ''}
    <div class="stories">
      <a href="#projekte97">
        <span>Schule, Studium &amp; Büro</span><strong>Ein Dokument<br>erstellen</strong>
        <div aria-hidden="true" class="story-art story-paper"><i></i><i></i><i></i></div>${icon('arrow')}
      </a>
      <a href="#${flow?'sternwarte94':'vorlage95'}">
        <span>Projekt Sternwarte</span><strong>Eine Einladung<br>gestalten</strong>
        <div aria-hidden="true" class="story-art story-sky"><i></i><i></i><i></i></div>${icon('arrow')}
      </a>
      <a href="#zeitsteuerung">
        <span>Present</span><strong>Eine Folie<br>animieren</strong>
        <div aria-hidden="true" class="story-art story-rings"><i></i><i></i><i></i><i></i></div>${icon('arrow')}
      </a>
    </div>
    <nav class="story-links" aria-label="Alle Beispiele">
      ${link('#kalkulation93','Druckkosten berechnen','grid')}
      ${link('#kommentare92','PDF kommentieren','file')}
      ${link('#arbeit91','Quellen zitieren','write')}
      ${key==='home' ? link('#beispiele','Weitere Beispiele','arrow') : link('#formate96','Dateiformate vergleichen','file')}
    </nav>
  </section>`;
  const exercises = () => `
  <div class="spotlight-page" aria-label="Übungsprojekte" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    ${projects97()}
  </div>`;
  const transfer = () => `
  <div class="spotlight-page" aria-label="Daten übertragen" role="region">
    <a class="spotlight-back" href="#${key==='examples'?'entdecken':'hilfe'}">${icon('arrow')}Zur Übersicht</a>
    ${move106()}
  </div>`;
  const projects = () => `
  <div class="spotlight-page" aria-label="Projekt Sternwarte" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    ${team ? teamSection() : ''}
  ${flow ? `<section class="portal-lessons" id="sternwarte94" aria-labelledby="project-title94">
    <h2 id="project-title94">Ein Abend in der Sternwarte</h2>
    <nav class="steps95" aria-label="Stationen des Sternwarte-Beispiels">
      <a href="#notiz94">Planung</a><a href="#vorlage95">Gestaltung</a>
      <a href="#kalkulation93">Druckkosten</a><a href="#kommentare92">Korrektur</a>
    </nav>
    <p>Ändere die Aufgabe in Notes. Vergleiche die verknüpfte Karte mit der Kopie vom Entwurf. Hier siehst du die Änderung sofort. In der App entscheidest du vor der Übernahme, welche Felder sich ändern.</p>
    <ol class="project94">
      <li id="notiz94">
        <h3>01 · Notes</h3>
        <label for="text94">Was fehlt auf der Einladung?</label>
        <textarea id="text94" rows="2" maxlength="120" readonly>Den stufenlosen Weg zum Eingang einzeichnen</textarea>
        ${link('/toolkit/studio/#app=notes','Notes öffnen','notes','quiet')}
      </li>
      <li id="karte94">
        <h3>02 · Boards</h3>
        <span>Aufgabe vor dem Druck</span>
        <strong data-card94>Den stufenlosen Weg zum Eingang einzeichnen</strong>
        ${link('/toolkit/studio/#app=boards','Boards öffnen','boards','quiet')}
      </li>
      <li id="ablauf94">
        <h3>03 · Flow</h3>
        <span>Nach der Textprüfung</span>
        <strong data-step94>Den stufenlosen Weg zum Eingang einzeichnen</strong>
        ${link('/toolkit/studio/#app=flow','Flow öffnen','flow','quiet')}
      </li>
    </ol>
    <div class="compare105" hidden>
      <div><span>Gespeicherte Kopie</span><strong data-copy105></strong></div>
      <div><span data-mode105>Verknüpfte Karte</span><strong data-linked105></strong></div>
    </div>
    <div class="project-controls94" hidden>
      <button type="button" class="portal-link portal-link--quiet" data-edit105>${icon('write')}Beispiel ändern</button>
      <button type="button" class="portal-link portal-link--quiet" data-freeze105>${icon('file')}Kopie ersetzen</button>
      <label><input id="linked94" type="checkbox" checked> Mit der Notiz verknüpfen</label>
      <button type="button" class="portal-link portal-link--quiet" data-reset94>${icon('reset')}Zurücksetzen</button>
    </div>
    <p role="status">Die Beispiele bleiben auf dieser Seite. Die Links öffnen jeweils die App.</p>
  </section>` : ''}
  </div>
  <div class="spotlight-page" aria-label="Ein Motiv, drei Formate" role="region">
    <a class="spotlight-back" href="#${flow?'sternwarte94':'entdecken'}">${icon('arrow')}${flow?'Zur Sternwarte':'Zur Übersicht'}</a>
  <section class="portal-lessons" id="vorlage95" aria-labelledby="format-title95">
    <div>
      <h2 id="format-title95">Ein Motiv, drei Formate</h2>
      <p>Vergleiche die Einladung der Sternwarte als Folie, Brief und Animation. Die Druckansicht zeigt, wie das Motiv auf Papier wirkt.</p>
      <div role="group" aria-label="Format der Vorschau" hidden>
        <button type="button" aria-pressed="true" aria-controls="slide95">${icon('browser')}Folie</button>
        <button type="button" aria-pressed="false" aria-controls="letter95">${icon('file')}Brief</button>
        <button type="button" aria-pressed="false" aria-controls="film95">${icon('play')}Animation</button>
      </div>
      <div role="group" aria-label="Ansicht" data-surfaces hidden>
        <button type="button" data-surface="dark" aria-pressed="true">${icon('moon')}Dunkel</button>
        <button type="button" data-surface="light" aria-pressed="false">${icon('sun')}Hell</button>
        <button type="button" data-surface="print" aria-pressed="false">${icon('print')}Druck</button>
      </div>
    </div>
    <div class="stage95" data-current="slide95" data-surface="dark">
      ${observatory95(false)}
      <svg id="letter95" viewBox="0 0 960 1358" role="img" aria-label="Einladung zur offenen Nacht am 12. September 2026 um 20 Uhr am Eingang der Sternwarte">
        <path fill="#fff" d="M0 0H960V1358H0Z"/>
        ${observatory95(false,'letterHead103')}
        <g transform="translate(64 670)" font-family="Inter,sans-serif" fill="#0f1728">
          <text font-size="54" font-weight="700">Einladung zur offenen Nacht</text>
          <text font-size="38" y="106">Liebe Sternfreunde,</text>
          <text font-size="38" y="178">wir öffnen die Kuppel und zeigen euch</text>
          <text font-size="38" y="232">den Nachthimmel durch unser Teleskop.</text>
          <text font-size="38" y="340" font-weight="700">12. September 2026, 20 Uhr</text>
          <text font-size="38" y="394">Treffpunkt am Eingang der Sternwarte</text>
          <text font-size="38" y="534">Euer Team der Sternwarte</text>
        </g>
      </svg>
      ${observatory95(true)}
    </div>
  </section>
  </div>
  <div class="spotlight-page" aria-label="Druckkosten" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section class="portal-lessons" id="kalkulation93" aria-labelledby="calc93-heading">
    <div>
      <h2 id="calc93-heading">Was kostet der Druck?</h2>
      <p>Die Sternwarte verkauft gedruckte Karten. Ändere Auflage und Stückpreise. Wie viel bleibt nach dem Druck, wenn alle Karten verkauft werden?</p>
      <p>In Data kannst du auch größere Aufträge vergleichen. Die Beispieltabelle enthält 100.000 Positionen mit Mengen, Preisen und Steuerbeträgen.</p>
      ${link('/muster/druckauftraege.csv','Testtabelle herunterladen (CSV)','download','secondary')}
    </div>
    <div class="calc93-sheet">
      <div class="calc93-fields">
        <label>Stückzahl<input id="count93" inputmode="numeric" value="120" aria-describedby="error93" autocomplete="off"></label>
        <label>Druck netto je Karte in €<input id="price93" inputmode="decimal" value="1,35" aria-describedby="error93" autocomplete="off"></label>
        <label class="sale102">Verkauf netto je Karte in €
        <input id="sale102" inputmode="decimal" value="2,00" aria-describedby="error93" autocomplete="off">
      </label>
        <label>Umsatzsteuer<select id="rate93"><option value="19">19 %</option><option value="7">7 %</option><option value="0">0 %</option></select></label>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <p id="error93" hidden></p>
        <dl id="totals93">
          <div><dt>120 × 1,35 €</dt><dd>162,00 €</dd></div>
          <div><dt>19 % auf 162,00 €</dt><dd>30,78 €</dd></div>
          <div><dt>Druckkosten brutto</dt><dd>192,78 €</dd></div>
        </dl>
      </div>
      <section id="compare102" hidden aria-labelledby="breakdown102">
        <h3 id="breakdown102">Was bleibt vom Verkauf?</h3>
        <dl>
          <div><dt>Einnahmen netto</dt><dd id="sales102"></dd></div>
          <div><dt>Druckkosten netto</dt><dd id="cost102"></dd></div>
          <div><dt>Überschuss vor weiteren Kosten</dt><dd id="delta102"></dd></div>
        </dl>
        <p id="round102"></p>
        <button type="button" id="save102">${icon('download')}Korrigierte CSV herunterladen</button>
      </section>
      <small>Die Umsatzsteuer wird je Position auf volle Cent gerundet.</small>
    </div>
  </section>
  </div>
  <div class="spotlight-page" aria-label="PDF kommentieren" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section class="portal-lessons" id="kommentare92" aria-labelledby="review-title92">
    <div class="review-page100">
      <img width="1080" height="1320" src="/muster/sternwarte-1.webp" loading="lazy" decoding="async" alt="Seite 1 von 2. Einladung „Unter den Sternen“ am 12. September 2026.">
      <a id="treffpunkt100" href="#frage100" aria-label="Haupteingang der Sternwarte · Zum Kommentar auf Seite 1">
        <span>Haupteingang der Sternwarte</span>
        <i aria-hidden="true">${icon('comment')}</i>
      </a>
    </div>
    <div class="review-intro100">
      <h2 id="review-title92">Eine Frage zum Treffpunkt</h2>
      <p>Wähle die blaue Markierung auf der Einladung. Sie führt dich zum Kommentar und von dort zurück zur Textstelle.</p>
    </div>
    <div class="review-body100">
      <a id="frage100" href="#treffpunkt100">
        <span>${icon('comment')} Kulinna Toolkit · Seite 1</span>
        <blockquote>Ist der Haupteingang stufenlos erreichbar? Bitte den barrierefreien Weg ergänzen.</blockquote>
        <span>${icon('enter')} Zur Markierung</span>
      </a>
      <p>Die PDF enthält beide Seiten und den Kommentar.</p>
      <div class="review-actions92">
        ${link('/muster/sternwarte.pdf', 'PDF ansehen', 'arrow', 'primary')}
        ${link('/muster/sternwarte.pdf?download=1', 'PDF herunterladen', 'download', 'secondary')}
      </div>
    </div>
  </section>
  </div>`;
  const formats = () => `
  <div class="spotlight-page" aria-label="Dateiformate" role="region">
    <a class="spotlight-back" href="#${key==='examples'?'entdecken':'hilfe'}">${icon('arrow')}Zur Übersicht</a>
    ${formatGuide96()}
  </div>`;
  const paper = () => `
  <div class="spotlight-page" aria-label="Wissenschaftliche Arbeit" role="region">
    <a class="spotlight-back" href="#entdecken">${icon('arrow')}Zur Übersicht</a>
    <section class="portal-lessons" id="arbeit91" aria-labelledby="arbeit-title91">
    <h2 id="arbeit-title91">Vom Zitat zur fertigen Arbeit</h2>
    <article class="paper101">
      <h3>Was bleibt nach einer Woche?</h3>
      <form class="proof109" hidden>
        <p>Im Auszug fehlen eine Quelle und eine Zeitangabe. Eine Studie steht in der Literaturliste, kommt im Text aber noch nicht vor.</p>
        <p><span data-proof="0">[Quelle fehlt]</span> ließen Studierende kurze Sachtexte lesen. Nach <span data-proof="1">[Zeitraum]</span> erinnerten sich diejenigen an mehr Inhalte, die den Text aus dem Gedächtnis wiedergegeben hatten.</p>
        <p><span data-proof="2">[Studie ergänzen]</span> verglichen Abrufübungen mit dem Erstellen von Begriffsnetzen.</p>
        <fieldset>
          <legend>Vor der Abgabe</legend>
          <label><input type="checkbox" value="0"> Quelle verknüpfen · Roediger und Karpicke (2006)</label>
          <label><input type="checkbox" value="1"> Platzhalter ersetzen · eine Woche</label>
          <label><input type="checkbox" value="2"> Ungenutzte Quelle zitieren · Karpicke und Blunt (2011)</label>
        </fieldset>
        <footer><output aria-live="polite">0 von 3 erledigt</output><button type="reset">Zurücksetzen</button></footer>
      </form>
      <p>Vergleiche die korrigierte Arbeit in Word und als PDF. Achte auf Seitenumbrüche und prüfe, ob beide Studien im Literaturverzeichnis stehen.</p>
      <div>
        <a href="/muster/lernen.docx">Word-Datei <small>DOCX</small><span>Formuliere die Lernübung um. Der Seitenumbruch kann sich dabei verschieben.</span></a>
        <a href="/muster/lernen.pdf">Fertige Arbeit <small>PDF</small><span>Vergleiche den festen Umbruch. Beide Literaturangaben stehen auf derselben Seite wie der Text.</span></a>
        <a href="/muster/lernen.ris">Quellenliste <small>RIS</small><span>Öffne beide Studien in References. Hier findest du die DOI und die Zeitschrift zu jeder Quelle.</span></a>
      </div>
    </article>
    <details class="portal-help"><summary>Platons Höhlengleichnis · zwei Seiten mit Fußnoten</summary>
      <p>Importiere die Quelle in References. Füge in Write ein Zitat ein und gib als Fundstelle Buch VII, 514a–516b an. Ergänze das Literaturverzeichnis und wähle „Abgabe prüfen“. Kontrolliere vor dem Export, ob die Fundstelle deine Aussage tatsächlich stützt.</p>
      <p><a href="/muster/platon.ris">Quelle für References</a> · <a href="/muster/platon.docx">Word-Datei</a> · <a href="/muster/platon.pdf">PDF</a></p>
      <p>Vergleiche die Fußnoten beider Seiten. „Der Weg ins Freie“ beginnt nach dem manuellen Seitenumbruch auf Seite zwei.</p>
    </details>
  </section>
  </div>`;
  const timing = () => `
  <div class="spotlight-page" aria-label="Folien animieren" role="region">
    <a class="spotlight-back" href="#${back}">${icon('arrow')}Zur Übersicht</a>
    <section class="timing-demo" id="zeitsteuerung" aria-labelledby="timing-title">
    <div>
      <h2 id="timing-title">Eine Folie, zwei Tempi</h2>
      <p>Wähle den Abstand zwischen zwei Klicks und starte die Probe mit „Vorführen“. Bei der schnellen Probe wächst der Balken für Mai noch, wenn Juni erscheint.</p>
      <div class="tempo112" role="group" aria-label="Abstand zwischen zwei Klicks" hidden>
        <button type="button" aria-pressed="true" data-gap112="300">Schnell <span>0,3 s</span></button>
        <button type="button" aria-pressed="false" data-gap112="1800">Ruhig <span>1,8 s</span></button>
      </div>
      <div class="cue-actions104" hidden>
        <button type="button" data-auto104 aria-controls="cue104">
          <span>${icon('play')}Vorführen</span>
          <span hidden>${icon('pause')}Anhalten</span>
          <span hidden>${icon('play')}Fortsetzen</span>
        </button>
        <button type="button" data-replay>${icon('reset')}Neu starten</button>
      </div>
      <label class="cue-setting104" hidden><input type="checkbox" data-still104> Ohne Bewegung</label>
      <p role="status" aria-atomic="true">0 von 2</p>
      <p class="manual112">Für dein eigenes Tempo klicke direkt auf die Folie oder drücke dort die Leertaste.</p>
      <noscript>Aktiviere JavaScript für die Probe. Die Folie zeigt im Mai 56.000 € und im Juni 68.000 €.</noscript>
      <a href="#pptx104">${icon('file')}Was bleibt in PowerPoint?</a>
    </div>
    <button class="timing-slide" id="cue104" type="button" aria-label="Beispielfolie Umsatz, nächste Klickgruppe">
      <strong>Umsatz im Frühjahr ${icon('play')}</strong>
      <span>April · 42.000 €</span><span hidden>Mai · 56.000 €</span><span hidden>Juni · 68.000 €</span>
    </button>
  </section>
  </div>`;
  const lessons = () => `
  <div class="spotlight-page" aria-label="Weitere Beispiele" role="region">
    <a class="spotlight-back" href="#${back}">${icon('arrow')}Zur Übersicht</a>
    <section class="portal-lessons" id="beispiele" aria-labelledby="lessons-title">
    <h2 id="lessons-title">Beispiele zum Ausprobieren</h2>
    ${gallery ? lesson('play','Animationen vergleichen', animationGallery(assetRevision)) : ''}
    ${lesson('grid','Diagramm mit einer Tabelle verbinden', linkedChart(assetRevision))}
    ${lesson('colors','Vorlage an deine Marke anpassen', brandPreview())}
    ${research ? lesson('write','Hausarbeit mit Quellen verfassen', researchGuide()) : ''}
    ${planning ? lesson('boards','Aufgaben auf einem Mini-Board planen', miniBoard()) : ''}
    ${flow ? lesson('flow','Listen mit Flow aufbereiten', flowTemplates(forms)) : ''}
  </section>
  </div>`;
  const start = () => `
  <section id="starten" aria-labelledby="start-title">
    <img src="${assetRoot}apps/documents.svg?v=${assetRevision}" loading="lazy" width="96" height="96" alt="">
    <h2 id="start-title">Mit Toolkit starten</h2>
    <p>Öffne Toolkit direkt im Browser oder arbeite mit der Windows-App offline.</p>
    <div class="portal-actions">
      ${launchLink()}
      ${windows ? windowsLink(request, windows) : link(updateRoot,'Downloads','download','secondary')}
    </div>
    ${link(updateRoot,'Alle Downloads und Systemhinweise','arrow')}
  </section>`;
  const support = () => `
  <div class="support-area" id="hilfe">
    <section class="help89" aria-label="Toolkit-Hilfe">
    <h2>Fragen zu Toolkit</h2>
    <label for="help-query89" hidden>Hilfe und Beispiele durchsuchen</label>
    <input id="help-query89" type="search" aria-label="Hilfe und Beispiele durchsuchen" placeholder="Hilfe durchsuchen" hidden>
    <div id="help-results89" role="status"></div>
    ${supportsStarterHelp(browser) ? starterHelp() : ''}
    <details class="portal-help" id="geraetewechsel"><summary>Wie übertrage ich meine Daten?</summary>
      <p>Für ein einzelnes Projekt öffne Documents → Projekte → Projektpaket exportieren. Über „Projektpaket importieren“ legst du am Ziel eine neue Kopie an. Externe Originale bleiben auf dem Quellgerät.</p>
      <p>Für das ganze Profil öffne Einstellungen → Konto und Updates → Gerätewechsel. „Direkttransfer (offline)“ erstellt eine .ktransfer-Datei. „ALLE Appdaten Exportieren“ erstellt eine ZIP mit zusätzlichem Windows-Setup. Bewahre beide Formate geschützt auf, sie sind unverschlüsselt.</p>
      <p>Schließe am Zielgerät weitere Toolkit-Fenster. Wähle „Sicherung öffnen“ und die unveränderte .ktransfer-Datei oder ZIP und prüfe vor dem Ersetzen, ob du das richtige Archiv ausgewählt hast. Ab 0.89 kannst du den vorherigen Stand bis zum nächsten Import zurückholen.</p>
    </details>
    <details class="portal-help" id="setup96"><summary>Wann brauche ich das Windows-Setup?</summary>
      <p>Mit dem Windows-Setup installierst du Toolkit auf einem neuen PC oder erneuerst die Programmdateien für Fenster und Taskleiste. Das unsignierte Setup kann eine Windows-Warnung auslösen.</p>
      <p>Ist Toolkit bereits installiert, wähle in den Einstellungen „Nach Updates suchen“. Auf kompatiblen Installationen lädt „Alles speichern und aktualisieren“ die neue Oberfläche. Ältere Windows-Versionen von Toolkit können dafür einmal das Setup brauchen. Im Browser genügt ein Neuladen nach dem Speichern.</p>
    </details>
    <details class="portal-help" id="bildfluss"><summary>Was hilft, wenn die App ruckelt?</summary><p>Unter Einstellungen → Oberfläche → Leistung kannst du ab 0.89 den Bildfluss messen. Wechsle zehn Sekunden zwischen Apps. Vergleiche die Werte auf beiden Geräten bei gleicher Fenstergröße und mit denselben Dokumenten.</p></details>
  </section>
    <nav class="support-links" aria-label="Weitere Hilfe">
      ${key==='home' ? link('#umzug106','Daten übertragen','download')+link('#formate96','Dateiformate vergleichen','file') : ''}
      ${current ? link(updateRoot + '#neu', 'Was ist neu in Toolkit ' + current + '?', 'arrow') : ''}
    </nav>
  </div>`;
  const directory = () => `
  <div class="portal-product-directory">
    <h2 id="artistic-title">Weitere Werkzeuge</h2>
    <nav aria-labelledby="artistic-title">
      ${tools.map(([href,name,description,symbol])=>link(href,name,symbol,'quiet',` title="${description}"`)).join('')}
      ${link('#marke','Markenprofil','colors','quiet',' data-brand-nav hidden')}
    </nav>
  </div>`;
  const heading = (title, copy) => `<header class="section-intro">
    <p class="portal-eyebrow"><a href="/">${icon('arrow')}Zur Übersicht</a></p>
    <h1 id="page-title">${title}</h1>
    <p>${copy}</p>
  </header>`;
  const chapters = () => `<nav id="chapters" aria-label="Kapitel">
    ${portalApps.filter(app=>['writer','slides','data','references'].includes(app.area)).map(({asset,name})=>
      `<a href="#tour-${asset}"><img width="34" height="34" alt="" src="${assetRoot}apps/${asset}.svg?v=${assetRevision}">${name}</a>`).join('')}
    ${link('#zusammenspiel','Zusammenspiel','grid')}
    ${link('#gestaltung','Gestaltung','colors')}
    ${link('#dokumentenpaar','Dokumentwechsel','write')}
  </nav>`;
  const lessonIndex = () => `<section class="lesson-index">
    <div class="lesson-heading">
      <h2>Weitere Übungen</h2>
      <div role="search" aria-label="Übungen" hidden>
        ${icon('search')}
        <input type="search" aria-label="Übungen durchsuchen" placeholder="Übungen durchsuchen"
          aria-controls="lesson-links" autocomplete="off" enterkeyhint="go">
        <button type="button" aria-label="Suche löschen" hidden>${icon('clear')}</button>
      </div>
    </div>
    <div role="status"></div>
    <nav id="lesson-links" aria-label="Übung auswählen">
      ${link('#wechsel128','Beim Schreiben eine Quelle prüfen','write')}
      ${link('#praxis117','Übungsplan für den Alltag','play')}
      ${link('#material126','Eine Materialliste mit Flow sortieren','flow')}
      ${link('#vorlagen125','Drei Vorlagen vergleichen','colors')}
      ${link('#probe124','Einen Abschnitt erneut proben','play')}
      ${link('#preise123','Preise aus Data abgleichen','grid')}
      ${link('#kommentare122','PDF-Kommentare zuordnen','comment')}
      ${link('#auszug121','Einen Absatz mit Quellen exportieren','write')}
      ${link('#einzeldatei120','Eine Datei aus einer Sicherung holen','file')}
      ${link('#sicherung115','Einen Ordner wiederherstellen','file')}
      ${link('#protokoll114','Aufgaben aus einem Protokoll übernehmen','boards')}
      ${link('#ausschnitt113','Ein Bild für drei Formate zuschneiden','colors')}
      ${link('#abschlag111','Eine Abschlagsrechnung erstellen','grid')}
      ${link('#vergleich110','Zwei PDF-Fassungen vergleichen','file')}
      ${link('#arbeit91','Eine Arbeit vor der Abgabe prüfen','file')}
      ${link('#dokumentenpaar','Zwischen Write, Code und Notes wechseln','write')}
      ${gallery ? link('#animationen','Animationen vergleichen','play') : ''}
      ${link('#diagramm','Ein Diagramm verknüpfen','grid')}
      ${link('#marke','Farben und Schrift anpassen','colors')}
      ${research ? link('#hausarbeit','Eine Hausarbeit planen','write') : ''}
      ${planning ? link('#mini-board','Aufgaben organisieren','boards') : ''}
      ${flow ? link('#ablaeufe','Eine Liste bereinigen','flow') : ''}
    </nav>
  </section>`;
  const helpLinks = () => `<nav class="help-shortcuts" aria-label="Häufige Aufgaben">
    ${link('/toolkit/beispiele/#praxis117','Übungsplan öffnen','play')}
    ${link('#umzug106','Daten übertragen','download')}
    ${link('#formate96','Dateiformate vergleichen','file')}
    ${link(updateRoot,'Toolkit aktualisieren','reset')}
  </nav>`;

  const views = {
    home: () => [homeIntro(),finder(),demo(),samples(),exercises(),transfer(),
      projects(),formats(),paper(),timing(),lessons(),start(),support(),directory()],
    apps: () => [heading('Apps','Finde die passende App für deine Aufgabe. Such zum Beispiel nach „Brief“ oder „Budget“.'),
      finder(),demo(),directory(),lessons()],
    tour: () => [heading('Rundgang','Schreib einen Bericht, prüfe die Quellen und zeige die wichtigsten Zahlen auf einer Folie.'),
      chapters(),productTour(assetRevision),tour(),documentPairDemo(assetRevision,back),demo(),lessons(),start()],
    examples: () => [heading('Beispiele','Wähle ein Projekt oder suche weiter unten nach einer einzelnen Übung.'),
      samples(),lessonIndex(),compare128(assetRevision),practice117(),materials126(assetRevision),formats125(assetRevision),rehearse124(assetRevision),prices123(assetRevision),transfer122(assetRevision),excerpt121(assetRevision),singleFile120(),restoreExample115(),orderExample114(),focalExample113(),invoiceExample111(),pdfCompare110(),documentPairDemo(assetRevision,back),exercises(),projects(),formats(),paper(),timing(),lessons()],
    help: () => [heading('Hilfe','Hier findest du Antworten zu Dateien, Gerätewechsel und Updates.'),helpLinks(),support(),transfer(),formats(),timing(),lessons()]
  };
  return page(request, key, views[key]().join('\n'), assetRevision);

}

function portalReleaseNotes(version, index, browser, windows) {
  const platforms = [browser === version && 'Browser', windows === version && 'Windows'].filter(Boolean).join(' und ');
  const id = index === 0 ? 'neu' : 'neu-' + version.replaceAll('.','');
  if (!releaseNotes[version]) return `<section aria-labelledby="${id}">
    <h2 id="${id}">Toolkit ${version} für ${platforms}</h2>
    <p>Der Werkzeugfinder versteht jetzt auch Begriffe wie „Aktenvermerk“ und „Lernzettel“. Eine Starthilfe erklärt, wo du Dateien öffnest und wie du eine Word-Datei speicherst.</p>
    <a href="/#werkzeuge">Passende App finden</a>
  </section>`;
  return `<section aria-labelledby="${id}">
    <h2 id="${id}">Neu in Toolkit ${version} für ${platforms}</h2>${releaseNotes[version](windows,browser)}
  </section>`;
}

// Installer facts apply to these exact releases only. The site switches its
// Windows and browser feeds independently, including during a staged rollout.
const installerFacts = new Map([
  ['0.131.0', {signed:false, bridge:5, publisher:null}],
  ['0.130.0', {signed:false, bridge:5, publisher:null}],
  ['0.129.1', {signed:false, bridge:5, publisher:null}],
  ['0.129.0', {signed:false, bridge:5, publisher:null}],
  ['0.128.0', {signed:false, bridge:5, publisher:null}],
  ['0.127.0', {signed:false, bridge:5, publisher:null}],
  ['0.126.0', {signed:false, bridge:5, publisher:null}],
  ['0.125.0', {signed:false, bridge:5, publisher:null}],
  ['0.124.0', {signed:false, bridge:5, publisher:null}],
  ['0.123.0', {signed:false, bridge:5, publisher:null}],
  ['0.122.0', {signed:false, bridge:5, publisher:null}],
  ['0.121.0', {signed:false, bridge:5, publisher:null}],
  ['0.120.0', {signed:false, bridge:5, publisher:null}],
  ['0.119.0', {signed:false, bridge:5, publisher:null}],
  ['0.118.0', {signed:false, bridge:5, publisher:null}],
  ['0.117.0', {signed:false, bridge:5, publisher:null}],
  ['0.116.0', {signed:false, bridge:5, publisher:null}],
  ['0.115.0', {signed:false, bridge:5, publisher:null}],
  ['0.114.0', {signed:false, bridge:5, publisher:null}],
  ['0.113.0', {signed:false, bridge:5, publisher:null}],
  ['0.112.0', {signed:false, bridge:5, publisher:null}],
  ['0.111.0', {signed:false, bridge:5, publisher:null}],
  ['0.110.0', {signed:false, bridge:5, publisher:null}],
  ['0.109.0', {signed:false, bridge:5, publisher:null}],
  ['0.108.0', {signed:false, bridge:5, publisher:null}],
  ['0.107.0', {signed:false, bridge:5, publisher:null}],
  ['0.106.0', {signed:false, bridge:5, publisher:null}],
  ['0.105.0', {signed:false, bridge:5, publisher:null}],
  ['0.104.0', {signed:false, bridge:5, publisher:null}],
  ['0.103.0', {signed:false, bridge:5, publisher:null}],
  ['0.102.0', {signed:false, bridge:5, publisher:null}],
  ['0.101.0', {signed:false, bridge:5, publisher:null}],
  ['0.100.0', {signed:false, bridge:5, publisher:null}],
  ['0.99.0', {signed:false, bridge:5, publisher:null}],
]);

async function updatePackageInfo(base, env, version) {
  const facts = installerFacts.get(version);
  if (!facts) return null;
  try {
    const response = await base.fetch(new Request(canonical + '/toolkit/components/v' + version + '/manifest.json'), env);
    if (!response.ok) return null;
    const m = await response.json();
    const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
    const size = value => Number.isSafeInteger(value) && value > 0;
    if (m.version !== version || m.bridge !== facts.bridge || !Array.isArray(m.patches) ||
        !hash(m.htmlSha) || !hash(m.fullSha) || !size(m.fullSize) || m.fullSize > 40 * 1024 ** 2 ||
        !size(m.htmlSize) || m.htmlSize > 80 * 1024 ** 2) return null;
    const sources = new Set();
    for (const patch of m.patches) {
      if (!releaseVersion.test(patch.from) || !hash(patch.sha) || !hash(patch.baseSha) ||
          !size(patch.size) || patch.size >= m.fullSize || sources.has(patch.from)) return null;
      sources.add(patch.from);
    }
    // A missing patch anywhere in this release must not be presented as coverage.
    const expected = ['0.89.1', ...Array.from({length:Number(version.split('.')[1])-81},(_,i) => '0.' + (81+i) + '.0')];
    if (sources.size !== expected.length || !expected.every(v => sources.has(v))) return null;
    if(!facts.signed && m.nativeSetup) return null;
    const patches=m.patches.map(({from,size})=>({from,size})).sort((a,b)=>b.from.localeCompare(a.from,'en',{numeric:true}));
    return {count:sources.size, bridge:m.bridge, patches, fullSize:m.fullSize};
  } catch {
    // Keep both downloads usable when the manifest is temporarily unavailable.
    return null;
  }
}

function recovery119(info) {
  return `<details id="recovery119" hidden>
    <summary>Ausprobieren · Download unterbrochen oder Datei fehlt</summary>
    <p>Hier übst du mit Beispielen. Das ändert keine Dateien und startet keinen Download.</p>
    ${info?`<div data-package119 data-full="${info.fullSize.toLocaleString('de-DE')} Byte">
      <h4>Download unterbrochen</h4>
      <p>Wähle oben deine Version und die installierte Windows-App.</p>
      <progress max="100" value="60" aria-label="Download im Beispiel"></progress>
      <div class="actions119">
        <button type="button" data-retry119>${icon('play')}Download erneut versuchen</button>
        <button type="button" data-broken119>${icon('file')}Beschädigten Patch testen</button>
      </div>
      <p role="status" data-step119></p>
    </div>`:''}
    <h4>Das Laufwerk ist getrennt</h4>
    <p>Die Originaldatei liegt auf dem USB-Laufwerk „Projekt“. Deine lokale Sicherung bleibt auf diesem Gerät.</p>
    <div class="actions119"><button type="button" data-drive129>${icon('reset')}Laufwerk verbinden</button></div>
    <p role="status" data-drive-status129>Original nicht erreichbar. Die Sicherung bleibt erhalten.</p>
    <h4>Beim Öffnen fehlt eine Datei</h4>
    <ul>
      <li>${icon('check')}Einladung und Budget sind geöffnet.</li>
      <li data-file119>${icon('file')}<span>Programm.pdf fehlt im Ordner „Entwurf“.</span></li>
    </ul>
    <div class="actions119">
      <button type="button" data-again119>${icon('reset')}Erneut versuchen</button>
      <button type="button" data-locate119>${icon('file')}Speicherort suchen</button>
    </div>
    <div data-pick119 class="actions119" hidden>
      <button type="button" data-match119>${icon('file')}Archiv / Programm.pdf</button>
      <button type="button" data-other119>${icon('file')}Archiv / Plan.pdf</button>
    </div>
    <p role="status" data-state119></p>
    <button type="button" data-reset119>${icon('reset')}Beispiele zurücksetzen</button>
  </details>`;
}

function updatePaths116(info,version,installer) {
  const size=bytes=>bytes.toLocaleString('de-DE')+' Byte';
  const signature=installer.signed?'Das Windows-Setup ist signiert.':'Das Windows-Setup ist nicht signiert. Windows kann einen unbekannten Herausgeber melden.';
  return `<div id="updatewege116">
    <h3>Welches Update passt?</h3>
    <p>Öffne in Toolkit „Einstellungen“ und dann „Updates“. Im Updatebericht findest du die Version der Oberfläche und die Kennung der Windows-App. Wähle beide unten aus.</p>
    <p>„Speichern &amp; updaten“ aktualisiert die Oberfläche. Für die Windows-Integration mit Taskleiste und Explorer brauchst du das vollständige Setup ${version}. Deine Dokumente bleiben beim Update erhalten.</p>
    ${info?`<div class="paths116-controls" hidden>
      <label>Version der Oberfläche
        <select data-from116>
          ${info.patches.map(p=>`<option value="${p.from}" data-bytes="${size(p.size)}">${p.from}</option>`).join('')}
          <option value="current">${version} · aktuell</option>
          <option value="earlier">0.80 oder älter</option>
        </select>
      </label>
      <label>Installierte Windows-App
        <select data-host116>
          <option value="unknown">Weiß ich nicht</option>
          <option value="supported">Bridge ${info.bridge}</option>
          ${Number(version.split('.')[1])>=119?`<option value="resume">Bridge ${info.bridge} · Host ab 0.116</option>`:''}
          <option value="older">Ältere Bridge</option>
        </select>
      </label>
    </div>
    <p data-result116 aria-live="polite" aria-atomic="true" data-target="${version}" data-bridge="${info.bridge}"></p>
    <details>
      <summary>Bridge ${info.bridge} · ${info.count} Versionen ab 0.81 im Vergleich</summary>
      <table>
        <caption>Geprüfte Oberflächenupdates auf ${version}</caption>
        <thead><tr><th scope="col">Ausgangsversion</th><th scope="col">Updategröße</th></tr></thead>
        <tbody>${info.patches.map(p=>`<tr><th scope="row">${p.from}</th><td>${size(p.size)}</td></tr>`).join('')}</tbody>
      </table>
    </details>
    <p>Fehlt ein passender Patch oder schlägt die Prüfung fehl, lädt Toolkit mit Bridge ${info.bridge} die vollständige Oberfläche als Ersatzpaket (${size(info.fullSize)}).</p>`
       : '<p>Die Freigabedaten sind gerade nicht vollständig prüfbar. Versuche es später erneut oder verwende das vollständige Windows-Setup.</p>'}
    ${Number(version.split('.')[1])>=119?recovery119(info):''}
    <p><strong>Wann brauche ich das Setup?</strong> Für neue Windows-Dateien oder bei einer alten Bridge installiere das Setup ${version} oben auf dieser Seite. ${signature}</p>
    <details>
      <summary>Bridge und Sonderfälle</summary>
      <p>Die Bridge ist die Kennung des installierten Windows-Programms. Ein Update der Oberfläche ändert sie nicht. Du findest sie ab 0.116 im lokalen Updatebericht.</p>
      <p>Das Setup 0.81.0 enthält Bridge 5. Wer 0.81 über eine ältere Installation erhalten hat, kann noch Bridge 4 verwenden. Auch für das Sonder-Setup 0.66.0 und bei einem Absturz vor der Updatesuche empfehlen wir das aktuelle Setup.</p>
    </details>
  </div>`;
}

function updateGuide(info,version,installer) {
  const legacy=info ? `<p>Mit Bridge ${info.bridge} kannst du von ${info.count} Versionen ab 0.81 direkt aktualisieren. Bei einem beschädigten Update lädt Toolkit das vollständige Ersatzpaket.</p>`
       : '<p>Welche Versionen sich direkt aktualisieren lassen, können wir gerade nicht prüfen.</p>';
  return `<section class="update-guide" aria-labelledby="update-heading">
    <h2 id="update-heading">Toolkit schon installiert?</h2>
    <p>Öffne in den Einstellungen „Konto und Updates“.</p>
    <ol class="update-route">
      <li><span>Nach Updates suchen</span>${icon('arrow')}</li>
      <li><span>Speichern &amp; Updaten</span>${icon('arrow')}</li>
      <li><span>Weiterarbeiten</span></li>
    </ol>
    ${Number(version.split('.')[1])>=116 ? updatePaths116(info,version,installer) : `${legacy}
    <p>Verlangt Toolkit ein Setup? Dann braucht deine Windows-App einmalig das neue Setup, auch wenn die Oberfläche schon aktuell ist.</p>`}
  </section>`;
}

function portalUpdates(request, { browser, windows }, assetRevision, info) {
  const installer = installerFacts.get(windows);
  const winDetails = installer
    ? `<p>Windows x64 · Version ${windows}</p>
       <p>Signatur · ${installer.signed ? 'Signiert' : 'Nicht signiert'}</p>
       <p>Herausgeber · ${installer.publisher || 'Für Windows unbekannt'}</p>`
    : repairNotice(windows) || '<p>Setup für Windows mit x64-Prozessor. Für ein Oberflächenupdate wähle in „Konto und Updates“ zuerst „Nach Updates suchen“, dann „Speichern &amp; Updaten“. Das Setup brauchst du für die erste Installation und neue Windows-Funktionen. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>';
  const entries = [
    windows && `<li><div><h2>Windows</h2>${winDetails}</div>${windowsLink(request, windows, 'primary')}</li>`,
    browser && `<li><div><h2>Browser</h2><p>Öffne das Toolkit direkt im Browser. Für eine lokale Kopie lade die HTML-Datei herunter.</p></div>
      <div class="portal-actions">${launchLink()}${link(toolkitAsset(browser, 'kulinna-toolkit.html'), 'HTML-Datei ' + browser, 'file', 'secondary', ' download')}</div></li>`,
  ].filter(Boolean);
  return page(request, 'updates', `<section class="portal-downloads">
    <div class="downloads-title">
      <p class="portal-eyebrow"><a href="/">${icon('arrow')}Zur Übersicht</a></p>
      <h1>Downloads</h1>
      ${portalReleases(browser,windows).length ? link('#neu','Was ist neu?', 'arrow') : ''}</div>
    ${entries.length ? `<ul class="portal-release-list">${entries.join('')}</ul>` : '<p role="status">Die Downloads sind gerade nicht erreichbar.</p>'}
    ${installer ? updateGuide(info,windows,installer) : ''}
    ${link('/#formate96','Dateiformate vergleichen','file','quiet')}
    ${supportsStarterHelp(browser) ? starterHelp() : ''}
    ${portalReleases(browser, windows).map((version,index)=>portalReleaseNotes(version,index,browser,windows)).join('')}
  </section>`, assetRevision, entries.length ? 200 : 503);
}

function portalAsset(request, path, assets) {
  const font = /^(inter400|inter700|montserrat400|brand800)\.woff2$/.exec(path.slice(assetRoot.length));
  if (font && assets[font[1]]) {
    return result(request, Uint8Array.from(atob(assets[font[1]]), c=>c.charCodeAt(0)), 'font/woff2');
  }
  const galleryRoot = assetRoot + 'galerie/';
  if (path.startsWith(galleryRoot)) return galleryAsset(request,path.slice(galleryRoot.length));
  if (path === assetRoot + 'Lernforschung.ris') return researchLibrary(request);
  if (path === assetRoot + 'portal.css') return result(request, assets.css, 'text/css; charset=utf-8');
  if (path === assetRoot + 'motion.mjs') return result(request, assets.motion, 'text/javascript; charset=utf-8');
  if (path === assetRoot + 'toolkit-logo.svg') return result(request, assets.logo, 'image/svg+xml; charset=utf-8');
  if (path === assetRoot + 'write.webp') {
    const bytes = Uint8Array.from(atob(assets.showcase?.write?.screenshot ?? assets.previewBase64), char => char.charCodeAt(0));
    return result(request, bytes, 'image/webp');
  }
  if (path.startsWith(assetRoot + 'apps/')) {
    const app = /^([a-z-]+?)(?:-(768|1440)(?=\.webp))?\.(webp|svg)$/.exec(path.slice((assetRoot + 'apps/').length));
    if (app && Object.hasOwn(assets.showcase ?? {}, app[1])) {
      const capture = assets.showcase[app[1]];
      const cache = assets.revision && new URL(request.url).searchParams.get('v') === assets.revision
        ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
      if (app[3] === 'svg') return result(request, capture.icon, 'image/svg+xml; charset=utf-8', 200, cache);
      const source = capture[app[2]] || capture.screenshot;
      const bytes = request.method === 'HEAD' ? null : Uint8Array.fromBase64
        ? Uint8Array.fromBase64(source) : Uint8Array.from(atob(source), char => char.charCodeAt(0));
      return result(request, bytes, 'image/webp', 200, cache);
    }
  }
  return result(request, null, 'text/plain; charset=utf-8', 404);
}

async function currentVersion(loadRelease, env, name) {
  try {
    const response = await loadRelease(new Request(canonical + updateRoot + name + '.json'), env);
    if (!response.ok) return null;
    const { version } = await response.json();
    return typeof version === 'string' && releaseVersion.test(version) ? version : null;
  } catch {
    return null;
  }
}

async function serveToolkitPreview(request, env, version, loadRelease, assets) {
  if (!supportsToolkitPreview(version) || version !== await currentVersion(loadRelease, env, 'browser')) {
    return result(request, 'Vorschau nicht verfügbar.', 'text/plain; charset=utf-8', 404, 'no-store');
  }
  if (supportsOriginalPreview(version)) return serveOriginalPreview(request, env, version, loadRelease, assets);
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-cache',
    'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; frame-src about:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; sandbox allow-scripts",
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const fixtures = assets.previewModels.replace(/</g, "\\u003c");
  const script = assets.preview.replace(/<\/script/gi, "<\\/script");
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kulinna Toolkit · Vorschau</title><style>${assets.previewStyles}</style></head>
<body><main id="preview-app"></main>
<script type="application/json" id="preview-models">${fixtures}</script>
<script>${script}</script></body></html>`;
  return new Response(html, {headers});
}

async function serveOriginalPreview(request, env, version, loadRelease, assets) {
  // Only a pristine release + revisioned bridge is cached. loadRelease below
  // receives no visitor credentials. Each sandbox creates a new in-memory DB.
  const revision = new URL(request.url).searchParams.get('v');
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': revision && revision === assets.revision ? 'private, max-age=86400, immutable' : 'no-cache',
    'content-security-policy': "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; connect-src blob: data:; font-src blob: data:; img-src blob: data:; media-src blob: data:; worker-src blob:; frame-src blob: about:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; sandbox allow-scripts allow-forms",
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  };
  const source = await Promise.resolve().then(() => loadRelease(
    new Request(canonical + toolkitAsset(version, 'kulinna-toolkit.html'), {method:request.method}), env,
  )).catch(() => null);
  const type = source?.headers.get('content-type')?.split(';',1)[0];
  if (!source?.ok || !['text/html','application/octet-stream'].includes(type)) {
    return result(request,'Vorschau gerade nicht verfügbar.','text/plain; charset=utf-8',503,'no-store');
  }
  if (request.method === 'HEAD') return new Response(null,{headers});
  const prelude = `<script>${assets.previewIndexedDB.replace(/<\/script/gi,"<\\/script")}</script>`;
  return new HTMLRewriter()
    .on('html',{element(el){ el.setAttribute('data-toolkit-website-preview',''); el.setAttribute('data-portal-visuals',''); }})
    .on('head',{element(el){
      el.prepend(prelude + '<script>' + assets.previewBridge + '</script>',{html:true});
      el.append(`<style>${assets.originalPreviewStyles}</style>`,{html:true});
    }})
    .on('[autofocus]',{element(el){ el.removeAttribute('autofocus'); }})
    .on('meta[http-equiv="Content-Security-Policy"]',{element(el){ el.remove(); }})
    .transform(new Response(source.body,{headers}));
}

function websiteSubpage(path) {
  return /^\/(?:login|konto(?:\/|$)|artistic-tools(?:\/|$)|colors(?:\/|$)|studio(?:\/|$)|toolkit\/(?:einstellungen|verbinden))/.test(path);
}

async function addVersionNote(response, env, loadRelease, pathname) {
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
  if (/^\/konto\/?$/.test(pathname) && supportsTeam(version)) {
    marked = marked.replace('<h2 id="devices-heading">Verbundene Geräte</h2>',
      '$&<p class="form-help">Das Trennen einer Anmeldung ändert keine lokalen Projektfreigaben. <a href="/#team">Gerät und Freigaben in Team prüfen</a></p>');
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(marked, { status: response.status, headers });
}

function observatory95(moving, header, artOnly=false) {
  const width = moving ? 540 : 960;
  const name = header || (moving ? 'film95' : 'slide95');
  const background = artOnly ? 'xmlns="http://www.w3.org/2000/svg" width="3840" height="2160"' : '';
  return `<svg id="${name}" ${background || (header?'width="960" height="540"':'')} viewBox="0 0 ${width} 540" role="img" aria-label="${artOnly?'':'Unter den Sternen. Offene Nacht der Sternwarte am 12. September 2026. '}Über der Kuppel steht der Mond.">
    <defs>
      <linearGradient id="sky-${name}" x1=".2" y1=".1" x2=".8" y2="1">
        <stop stop-color="#0e1626"/><stop offset=".44" stop-color="#3d2862"/><stop offset=".79" stop-color="#96225f"/><stop offset="1" stop-color="#ee697b"/>
      </linearGradient>
      <pattern id="stars-${name}" width="256" height="210" patternUnits="userSpaceOnUse">
        <path stroke="#ffdef8" stroke-linecap="round" stroke-width="2.4" d="M37 38h0M122 28h0M212 8h0M179 121h0M59 139h0M94 192h0"/>
        <path stroke="white" stroke-linecap="round" d="M70 46h0M141 107h0M181 76h0M102 95h0M148 33h0M217 203h0M211 31h0M20 78h0M139 13h0M6 197h0M208 68h0"/>
      </pattern>
    </defs>
    <path fill="url(#sky-${name})" d="M0 0H960V540H0Z"/>
    <path data-drift95="" fill="url(#stars-${name})" d="M-70 0H960V540H-70Z"/>
    <g transform="translate(${width-150} ${moving?285:159})">
      <g data-rise95="" fill="#fff9f6">
        <circle r="102" opacity=".09"/><circle r="75" opacity=".15"/><circle r="52"/>
      </g>
    </g>
    ${artOnly ? '<path stroke="#ffdef8" stroke-linecap="round" stroke-width="2.4" d="M296 100l-92 60m450 104-50 33" />' : `<g data-heading103 fill="#fff" font-family="Inter,sans-serif" transform="translate(${moving?32:64} ${moving?48:82})">
      <text fill="#ffd7f1" font-size="${moving?16:21}" letter-spacing="1.5" font-weight="700">STERNWARTE / OFFENE NACHT</text>
      <g data-title95 font-family="Kulinna,Inter,sans-serif" font-size="${moving?60:92}" font-weight="800" letter-spacing=".005em">
        <text y="${moving?72:120}">Unter den</text><text y="${moving?133:213}">Sternen</text>
      </g>
      <text y="${moving?188:279}" font-size="${moving?21:28}">12. September 2026</text>
    </g>`}
    <g transform="translate(${width-540} 0)">
      <path fill="#44214f" d="M-420 458L-200 407 20 443 150 416 320 468 540 387V540H-420Z"/>
      <path fill="#221a3e" d="M-420 408L-190 482 46 450 75 464 209 436 337 459 540 426V540H-420Z"/>
      <g fill="#0e1626">
        <path d="M-420 472Q-60 512 135 488T540 451V540H-420Z"/>
        <path d="M249 490V416A66 66 0 0 1 381 416V490ZM241 415H389V424H241Z"/>
        <path d="M301 380l61-51 9 10-63 54zM355 331l11-9 12 15-10 9z"/>
      </g>
      <path stroke="#ffc2be" stroke-width="6" d="M265 432v11M279 432v11M293 432v11"/>
      <path stroke="#733f6d" stroke-width="2" fill="none" d="M248 414h135M269 414Q269 358 312 351"/>
    </g>
  </svg>`;
}

function formatGuide96(){
  const rows=[
    ['PDF','PDF','Einladung freigeben','Öffne die PDF und kommentiere den Treffpunkt.','Exportiere die PDF mit Kommentaren. Die Seite bleibt fest, Text fließt beim Bearbeiten nicht wie in Write um.','/muster/sternwarte.pdf?download=1','Einladung','/muster/platon.pdf','Musterarbeit'],
    ['TXT','Code','Programm kopieren','Öffne den Programmtext und passe die Uhrzeiten an.','Speichere die Textdatei. Farben, Bilder und Kommentare aus der Einladung fehlen im reinen Text.','/muster/programm.txt','Programm'],
    ['CSV','Data','Zeiten sortieren','Importiere die Tabelle mit Semikolon als Trennzeichen. Ändere im Editor eine Zeit oder sortiere die Programmpunkte.','Exportiere die Werte als CSV. Formeln, Zellfarben und weitere Tabellenblätter gehen verloren.','/muster/programm.csv','Programm'],
    ['DOCX','Write','Musterarbeit überarbeiten','Öffne die Word-Datei und bearbeite den Text.','Exportiere als DOCX. Andere Schriften können Zeilen und Seiten verschieben. Vergleiche die Seiten mit der PDF.','/muster/platon.docx','Musterarbeit','/muster/platon.pdf','PDF zum Vergleich'],
    ['RIS','References','Quellen austauschen','Importiere die Platon-Quelle und ergänze ihre Angaben.','Exportiere die Quellen als RIS. Die Gestaltung des Literaturverzeichnisses und die Position der Zitate im Text fehlen.','/muster/platon.ris','Platon-Quelle']
  ];
  return `<section class="portal-lessons" id="formate96" aria-labelledby="format-title96">
    <h2 id="format-title96">Welches Dateiformat passt?</h2>
    <p>Vergleiche das Programm der Sternwarte als PDF, Text und Tabelle. Bei der Musterarbeit kannst du die Word-Datei und die fertige PDF nebeneinander öffnen.</p>
    <div class="filter96" hidden>
      <label for="search96">Format, App oder Aufgabe</label>
      <input id="search96" type="search" autocomplete="off" placeholder="z. B. .csv, Write oder Quellen">
      <span role="status"></span>
    </div>
    ${rows.map(([ext,app,action,edit,save,url,label,extra,name],i)=>`<details ${i?'':'open'}>
      <summary><b>${ext}</b> <span>${action}</span> <small>${app}</small>${icon('add')}${icon('minus')}</summary>
      <div><p><strong>Import und Bearbeitung</strong>${edit}</p><p><strong>Export und Grenzen</strong>${save}</p></div>
      <footer><a href="${url}">${label} (${ext}) ${icon('download')}</a>${extra?`<a href="${extra}">${name}${ext==='PDF'?' (PDF)':''} ${icon('download')}</a>`:''}</footer>
    </details>`).join('')}
    <article id="pptx104" tabindex="-1">
      <h3>PPTX · Present und PowerPoint</h3>
      <p>Beim Export nach PowerPoint bleiben die Folienübergänge Überblenden und Schieben erhalten. Fehlt die Unterstützung für Morph, wird die Folie überblendet.</p>
      <p>In der PPTX stehen die drei Balken der Beispielfolie von Anfang an fest. Objektanimationen, einzelne Buchstabeneffekte und ihre Klickzeiten entfallen. Behalte die .kpresent-Datei, wenn du diese Effekte weiter bearbeiten möchtest.</p>
      <a href="#zeitsteuerung">${icon('play')}Klickfolge ausprobieren</a>
    </article>
  </section>`;
}

const schedule96 = [
  ['20.00 Uhr','Einführung unter der Kuppel'],
  ['20.30 Uhr','Sternbilder im Herbsthimmel'],
  ['21.00 Uhr','Blick durch das Teleskop']
];

// Only allocate rows on download. The example uses German decimal separators.
function printOrders93() {
  let index = 0;
  const encoder = new TextEncoder();
  const money = cents => (cents / 100).toFixed(2).replace('.', ',');
  return new ReadableStream({
    pull(controller) {
      let chunk = index ? '' : '\uFEFFAuftrag;Stückzahl;Einzelpreis;Netto;USt (%);USt;Brutto\r\n';
      const end = Math.min(index + 500, 100000);
      while (index < end) {
        const quantity = 120 + index % 151;
        const unit = 135 - index % 41;
        const net = quantity * unit;
        const tax = Math.floor((net * 19 + 50) / 100);
        chunk += [++index, quantity, money(unit), money(net), 19, money(tax), money(net + tax)].join(';') + '\r\n';
      }
      controller.enqueue(encoder.encode(chunk));
      if (index === 100000) controller.close();
    }
  });
}

export function withToolsSite(base, assets, {
  loadRelease = (request, env) => base.fetch(request, env),
} = {}) {
  return { async fetch(request, env, ctx) {
    const { pathname, search } = new URL(request.url);
    const read = request.method === 'GET' || request.method === 'HEAD';
    if (read && pathname === '/muster/sternwarte.ktransfer') {
      if(!assets.sample115) return new Response(null,{status:404});
      const data=request.method==='HEAD'?null:Uint8Array.from(atob(assets.sample115),c=>c.charCodeAt(0));
      const response=result(request,data,'application/octet-stream');
      response.headers.set('content-disposition','attachment; filename="Sternwarte-Testarchiv.ktransfer"');
      return response;
    }
    if (read && (pathname === '/muster/sternwarte-defekt.kproject' || pathname === '/muster/sternwarte-intakt.kproject')) {
      const file = await sample106(pathname.endsWith('-defekt.kproject'));
      return new Response(request.method==='HEAD'?null:file,{headers:{
        'Content-Type':file.type,'Content-Length':String(file.size),'X-Content-Type-Options':'nosniff',
        'Content-Disposition':'attachment; filename="'+pathname.slice(8)+'"'
      }});
    }
    if (read && (pathname === '/muster/programm.csv' || pathname === '/muster/programm.txt')) {
      const csv = pathname.endsWith('.csv');
      const body = (csv ? '\uFEFFBeginn;Programmpunkt' : 'Sternwarte · Samstag, 12. September 2026')+'\r\n'
        + schedule96.map(row=>row.join(csv?';':' · ')).join('\r\n')+'\r\n';
      return new Response(request.method==='HEAD' ? null : body,{headers:{
        'Content-Type':(csv?'text/csv':'text/plain')+'; charset=utf-8',
        'Content-Disposition':'attachment; filename="'+pathname.slice(8)+'"',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    if (read && pathname === '/muster/sternenhimmel.svg') {
      return result(request, observatory95(false, null, true),'image/svg+xml; charset=utf-8');
    }
    if (read && pathname === '/muster/druckauftraege.csv') {
      return new Response(request.method==='HEAD' ? null : printOrders93(),{headers:{
        'Content-Type':'text/csv; charset=utf-8',
        'Content-Disposition':'attachment; filename="Druckauftraege.csv"',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    if (read && (pathname === '/muster/sternwarte.pdf' || pathname === '/muster/sternwarte-1.webp')) {
      const pdf = pathname.endsWith('.pdf');
      const disposition = pdf && new URLSearchParams(search).get('download') === '1' ? 'attachment' : 'inline';
      const encoded = assets[pdf ? 'review92' : 'firstPage92'];
      if (!encoded) return new Response(null, {status:404});
      return new Response(request.method==='HEAD' ? null : Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),{headers:{
        'Content-Type':pdf ? 'application/pdf' : 'image/webp',
        'Content-Disposition':disposition+'; filename="'+pathname.slice(8)+'"',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    const version110 = read && /^\/muster\/sternennacht-([ab])\.pdf$/.exec(pathname);
    if (version110) {
      const encoded=assets['compare110'+version110[1]];
      if (!encoded) return new Response(null,{status:404});
      const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      const response=result(request,bytes,'application/pdf');
      response.headers.set('content-disposition','attachment; filename="Sternennacht-'+version110[1].toUpperCase()+'.pdf"');
      return response;
    }
    if (read && pathname==='/muster/quelle-128.json') {
      const {title,journal,volume,issue,pages,doi,finding}=researchPapers[0];
      return result(request,JSON.stringify({title,journal,volume,issue,pages,doi,finding}),'application/json; charset=utf-8');
    }
    const work101 = read && /^\/muster\/lernen\.(docx|pdf|ris)$/.exec(pathname);
    if (work101) {
      const ext=work101[1];
      if (ext==='ris') {
        const res=researchLibrary(request,researchPapers.slice(0,2));
        res.headers.set('content-disposition','attachment; filename="Lernen.ris"');
        return res;
      }
      const type=ext==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(assets[ext+'101']),c=>c.charCodeAt(0)),{headers:{
        'Content-Type':type, 'Content-Disposition':'attachment; filename="Lernen.'+ext+'"'
      }});
    }
    const sample = read && /^\/muster\/platon\.(docx|pdf|ris)$/.exec(pathname);
    if (sample) {
      const ext=sample[1];
      const types={docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pdf:'application/pdf',ris:'application/x-research-info-systems'};
      const data=ext==='ris'?'TY  - BOOK\r\nAU  - Platon\r\nTI  - Politeia\r\nN1  - Buch VII, 514a–516b\r\nER  - \r\n':Uint8Array.from(atob(assets[ext+'91']),c=>c.charCodeAt(0));
      return new Response(request.method==='HEAD'?null:data,{headers:{'Content-Type':types[ext],'Content-Disposition':'attachment; filename="Platon.'+ext+'"'}});
    }
    if (read && pathname === '/favicon.ico') return portalAsset(request, assetRoot + 'toolkit-logo.svg', assets);
    if (read && pathname.startsWith(assetRoot)) return portalAsset(request, pathname, assets);
    if (read && pathname.startsWith(previewRoot)) {
      const match = /^v([^/]+)\/$/.exec(pathname.slice(previewRoot.length));
      return serveToolkitPreview(request, env, match?.[1] ?? '', loadRelease, assets);
    }
    const route = navigation.find(([,path])=>pathname===path || pathname===path.slice(0,-1));
    if (read && route && pathname!==route[1]) return Response.redirect(canonical + route[1] + search, 308);
    const home = pathname === '/' || pathname === '/index.html';
    if (!read || (!home && !route)) {
      const response = await base.fetch(request, env, ctx);
      return request.method === 'GET' && websiteSubpage(pathname) ? addVersionNote(response, env, loadRelease, pathname) : response;
    }
    const [browser, windows] = await Promise.all([
      currentVersion(loadRelease, env, 'browser'),
      currentVersion(loadRelease, env, 'windows'),
    ]);
    if (pathname === updateRoot) return portalUpdates(request, { browser, windows }, assets.revision, await updatePackageInfo(base, env, windows));
    return portalContent(request, { browser, windows }, assets.revision, assets.captureVersion, home ? 'home' : route[0]);
  } };
}
