const svg = paths => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const icon = {
  arrow: svg('<path d="M5 12h14m-7-7 7 7-7 7"/>'),
  enter: svg('<path d="M10 17l5-5-5-5m5 5H3m10-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>'),
  exit: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m5 14 5-5-5-5m5 5H9"/>'),
  save: svg('<path d="m5 12 4 4L19 6"/>'),
  lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  device: svg('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>'),
  close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
};

export function accountEscape(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
const styles = `
@font-face{font-family:Montserrat;src:url('/assets/fonts/kulinna-extrabold.woff2') format('woff2');font-weight:800;font-display:swap}
:root{color-scheme:light dark;--ink:#0f1728;--paper:#f8fafb;--muted:#515d70;--accent:#a80052;--accent-ink:#fff;
--glass:#f8fafbb3;--line:#cbd2dc;--input:#fff;--hover:#a8005214;--focus:#a80052;--radius:.85rem;font:1rem/1.5 system-ui,sans-serif}
*,*::before,*::after{box-sizing:border-box}body{margin:0;min-block-size:100svh;color:var(--ink);background:var(--paper)}
:focus-visible{outline:2px solid var(--focus);outline-offset:3px}a{color:inherit;text-underline-offset:.2em}
.account-header{position:sticky;inset-block-start:0;z-index:1;background:var(--paper);border-block-end:1px solid var(--line)}
@supports(backdrop-filter:blur(1px)){@media(prefers-reduced-transparency:no-preference){.account-header{background:var(--glass);backdrop-filter:blur(20px)}}}
.rail,main,footer{width:min(calc(100% - 2rem),72rem);margin-inline:auto}
.rail{display:flex;align-items:center;justify-content:space-between;gap:.8rem;min-block-size:3.75rem}
.brand{text-decoration:none;font:800 1.15rem/1.2 Montserrat,system-ui,sans-serif;white-space:nowrap}.brand span,footer .brand-suffix{color:#fb0c7f}
main{padding-block:clamp(2rem,7vw,5.25rem) 4rem;animation:account-enter .24s cubic-bezier(.18,.7,.25,1) both}
@keyframes account-enter{from{opacity:0;translate:0 6px}to{opacity:1;translate:0 0}}
.compact{max-inline-size:28rem}.account-summary{max-inline-size:46rem}
h1,h2,h3{font-family:Montserrat,system-ui,sans-serif;text-wrap:balance;line-height:1.13}
h1{font-size:clamp(2.15rem,6vw,4.35rem);letter-spacing:-.04em;margin:0 0 1.5rem;overflow-wrap:anywhere}
h2{font-size:clamp(1.35rem,3vw,2.1rem);margin:0 0 1rem}h3{font-size:1.1rem;margin:0 0 .45rem;overflow-wrap:anywhere}
p{margin:.5rem 0 1rem}.muted{color:var(--muted)}footer{font-size:.875rem;padding-block:0 1.5rem}
.field{display:grid;gap:.35rem;font-weight:650;margin-block:.65rem}
input:not([type=checkbox]){background:var(--input);color:var(--ink);border:1px solid var(--line);border-radius:.5rem;padding:.65rem .75rem;min-block-size:2.9rem;min-inline-size:0;width:100%;font:inherit}
input[type=checkbox]{accent-color:var(--focus);inline-size:1.15rem;block-size:1.15rem}
label:has(input[type=checkbox]){display:flex;align-items:center;gap:.5rem;min-block-size:2.2rem}
fieldset{border:0;padding:0;margin:1rem 0 0;min-inline-size:0}legend{font-weight:650}
.action{display:inline-flex;align-items:center;gap:.45rem;min-block-size:2.75rem;border-radius:.6rem;padding:.475rem .8rem;
border:1px solid transparent;text-decoration:none;background:transparent;color:inherit;font:inherit;font-weight:650;
cursor:pointer;translate:var(--cursor-x,0) var(--cursor-y,0);transition:background .16s ease,color .16s ease,translate .16s ease}
.action:hover{background:var(--hover)}.action:active{translate:0 0}.action svg{flex:none}
.primary{color:var(--accent-ink);background:var(--accent)}.primary:hover{color:var(--accent-ink);background:#801344}
.actions{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-block-start:1rem}
.actions form{margin:0}.section{margin-block:2.5rem}.note{font-weight:600;margin-block:1rem;color:var(--accent)}
.products{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.75rem}
.product{padding:1rem 1.025rem;border-radius:var(--radius);background:var(--hover);display:grid;gap:.3rem}
.product .action{justify-self:start;margin-inline-start:-.8rem}
.accounts,.devices{list-style:none;padding:0;margin:0}.account-row{display:grid;grid-template-columns:minmax(8rem,.8fr) minmax(0,1.2fr);gap:1rem 2rem;padding-block:1rem;border-block-end:1px solid var(--line)}
.account-row details summary{cursor:pointer;min-block-size:2rem;font-weight:650}.device-row{display:grid;grid-template-columns:minmax(0,1fr) max-content;gap:1rem;align-items:center;padding-block:.55rem;border-block-end:1px solid var(--line)}
.device-row strong{display:flex;align-items:center;gap:.5rem}.device-row p{margin:0}.id{font-variant-numeric:tabular-nums}.pair-code{letter-spacing:.18em;font:800 1.6rem/1.4 Montserrat,system-ui,sans-serif}
@media(max-width:39rem){.account-row{grid-template-columns:1fr;gap:.25rem}.rail{min-block-size:3.25rem}.rail .action{padding-inline:.25rem}}
@media(prefers-color-scheme:dark){:root{--ink:#f8fafb;--paper:#0f1728;--muted:#b7c3d6;--accent:#ff8cc4;--accent-ink:#0f1728;--glass:#0f1728b3;--line:#4e5e77;--input:#18263c;--hover:#ff8cc419;--focus:#ff8cc4}.primary:hover{background:#ffb6d7}}
@media(prefers-reduced-motion:reduce){main{animation:none}.action{transition:none}.action:hover{translate:none}}
@media(forced-colors:active){.action,.product{border:1px solid ButtonText}.account-header{background:Canvas;backdrop-filter:none}}
`;
export const accountPublic = Object.freeze({"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","referrer-policy":"same-origin","x-content-type-options":"nosniff","x-frame-options":"DENY","content-security-policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});

export function accountPage(request, title, markup, { status = 200, account = null, wide = false } = {}) {
  const panel = account ? `<form method="post" action="/logout"><button class="action" data-cursor-link type="submit">${icon.exit} Abmelden</button></form>`
    : new URL(request.url).pathname === "/login" ? "" : '<a class="action" data-cursor-link href="/login">Anmelden</a>';
  const safeTitle = accountEscape(title);
  return new Response(request.method === "HEAD" ? null : `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safeTitle} · Kulinna Tools</title><style>${styles}</style><script type="module" src="/assets/tools-portal/motion.mjs"></script></head>
<body><header class="account-header"><div class="rail"><a class="brand" href="/">kulinna<span>.art</span></a>${panel}</div></header>
<main class="${wide ? "" : "compact"}"><h1>${safeTitle}</h1>${markup}</main>
<footer><a href="/">Kulinna Tools</a> <span aria-hidden="true">·</span> <a href="https://kulinna.art">kulinna<span class="brand-suffix">.art</span></a></footer></body></html>`, {status, headers: accountPublic});
}

function note(message, error = false) {
  return message ? `<p class="note" role="${error ? "alert" : "status"}">${accountEscape(message)}</p>` : "";
}
function input(label, name, { value = "", type = "text", autocomplete, max = 64, min, required = true } = {}) {
  return `<label class="field">${label}<input name="${name}" type="${type}" value="${accountEscape(value)}" maxlength="${max}"${min ? ` minlength="${min}"` : ""}${autocomplete ? ` autocomplete="${autocomplete}"` : ""}${required ? " required" : ""}${type === "text" ? ' autocapitalize="off" spellcheck="false"' : ""}></label>`;
}
const passwordInput = (label, name = "password", isNew = false, required = true) => input(label, name, {type:"password",autocomplete:isNew ? "new-password" : "current-password", max:160, min:isNew ? 14 : 1, required});
const call = (label, graphic, primary = true) => `<button class="action${primary ? " primary" : ""}" data-cursor-link type="submit">${icon[graphic]} ${label}</button>`;
const choice = (label, name, checked = false) => `<label><input type="checkbox" name="${name}" value="1"${checked ? " checked" : ""}> ${label}</label>`;
const products = grants => `<fieldset><legend>Produktzugang</legend>${choice("Kulinna Toolkit","toolkit",grants & 1)}${choice("Kulinna Artistic Tools","artistic",grants & 2)}</fieldset>`;
export const accountLabels = {owner:"Inhaber",admin:"Admin",member:"Mitglied"};

export function loginView(request, {next = "/konto/", username = "", note: message, status = 200} = {}) {
  return accountPage(request, "Anmelden", `<form method="post" action="/login">
  <input type="hidden" name="next" value="${accountEscape(next)}">
  ${input("Nutzername","username",{value:username,autocomplete:"username",max:40})}
  ${passwordInput("Passwort")}${note(message,true)}
  <div class="actions">${call("Anmelden","enter")}</div></form>`, {status});
}

export function setupView(request, {note: message, status = 200} = {}) {
  return accountPage(request, "Inhaberkonto einrichten", `<p class="muted">Das erste Konto heißt richardkulinna. Verwende ein neues Passwort mit mindestens 14 Zeichen.</p>
    <form method="post" action="/konto/einrichten/">
    ${input("Einrichtungscode","setup",{type:"password",autocomplete:"off",max:43})}
    ${passwordInput("Neues Passwort","password",true)}
    ${passwordInput("Neues Passwort wiederholen","confirmation",true)}
    ${note(message,true)}<div class="actions">${call("Konto einrichten","lock")}</div></form>`, {status});
}

export function pairingView(request,{account, code, status = 200, completed = false, message} = {}) {
  const title = completed ? "Toolkit verbunden" : "Toolkit verbinden";
  return accountPage(request,title,message ? `<p>${accountEscape(message)}</p>` : completed ?
    '<p>Du kannst dieses Browserfenster schließen und im Toolkit weiterarbeiten.</p>' :
    `<p>Bestätige die Verbindung, wenn du die Anmeldung gerade selbst im Toolkit gestartet hast.</p><p class="pair-code">${accountEscape(code)}</p>
    <form method="post" action="/toolkit/verbinden?code=${accountEscape(code)}"><div class="actions">${call("Toolkit verbinden","device")}</div></form>`,{account,status});
}

function grantNames(grants) {
  return [grants & 1 && "Toolkit", grants & 2 && "Artistic Tools"].filter(Boolean).join(" · ") || "Kein Produktzugang";
}
function accountRow(row, current) {
  const mutable = row.username !== current.username && row.role !== "owner" && (current.role === "owner" || row.role === "member");
  return `<li class="account-row"><div><h3>${accountEscape(row.username)}</h3><span class="muted">${accountLabels[row.role]} · ${grantNames(row.products)}${!row.active ? " · Pausiert" : ""}</span></div>
  ${mutable ? `<details><summary>Konto bearbeiten</summary><form method="post" action="/konto/">
  <input type="hidden" name="action" value="update"><input type="hidden" name="username" value="${accountEscape(row.username)}">
  ${products(row.products)}${current.role === "owner" ? choice("Adminrechte","admin",row.role === "admin") : ""}
  ${choice("Konto aktiv","active",row.active === 1)}
  ${passwordInput("Neues temporäres Passwort (optional)","password",true,false)}
  <div class="actions">${call("Änderungen speichern","save")}</div></form></details>` : ""}</li>`;
}

function userDevices(devices, account) {
  return `<section class="section" aria-labelledby="devices-heading"><h2 id="devices-heading">Verbundene Geräte</h2><ul class="devices">${devices.map(device =>
    `<li class="device-row"><div><strong>${icon.device} ${device.kind === "browser" ? "Browser" : "Toolkit"}${device.id === account.sessionId ? " · Dieses Gerät" : ""}</strong>
    <p class="muted id">Verbunden am ${new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"Europe/Berlin"}).format(new Date(device.created_at * 1000))}</p></div>
    ${device.id !== account.sessionId ? `<form method="post" action="/konto/"><input type="hidden" name="action" value="revoke">
    <input type="hidden" name="session" value="${accountEscape(device.id)}">${call("Trennen","close",false)}</form>` : ""}</li>`).join("")}</ul></section>`;
}
function adminAccounts(rows, account, page, hasMore) {
  return `<section class="section" id="admin" aria-labelledby="admin-heading"><h2 id="admin-heading">Konten und Freigaben</h2>
  <details><summary>Konto anlegen</summary><form method="post" action="/konto/"><input type="hidden" name="action" value="create">
  ${input("Nutzername","username",{autocomplete:"off",max:40})}
  ${passwordInput("Temporäres Passwort","password",true)}
  ${products(0)}${account.role === "owner" ? choice("Adminrechte","admin") : ""}
  <div class="actions">${call("Konto anlegen","plus")}</div></form></details>
  <ul class="accounts">${rows.map(row => accountRow(row,account)).join("")}</ul>
  ${page > 1 || hasMore ? `<nav class="actions" aria-label="Kontenseiten">${page > 1 ? `<a class="action" data-cursor-link href="/konto/?seite=${page-1}">Vorherige</a>` : ""}${hasMore ? `<a class="action" data-cursor-link href="/konto/?seite=${page+1}">Nächste ${icon.arrow}</a>` : ""}</nav>` : ""}</section>`;
}
export function dashboardView(request,{account, accounts:rows = [], devices = [], page = 1, hasMore = false,
    note:message,status = 200,next = "/konto/"} = {}) {
  const admin = account.role !== "member" && !account.must_change;
  const title = account.must_change ? "Passwort festlegen" : "Mein Konto";
  const main = account.must_change ? '<p>Lege ein persönliches Passwort fest, um deine Produkte zu öffnen.</p>' :
    `<p class="account-summary muted">${accountEscape(account.username)} · ${accountLabels[account.role]}</p>${admin ? '<a href="#admin" class="action" data-cursor-link>Konten verwalten ' + icon.arrow + '</a>' : ""}${account.products ?
    `<section class="section"><h2>Deine Produkte</h2><div class="products">
    ${account.products & 1 ? `<article class="product"><h3>Kulinna Toolkit</h3><a class="action" data-cursor-link href="/toolkit/studio/">Im Browser öffnen ${icon.arrow}</a><a class="action" data-cursor-link href="/toolkit/updates/">Windows herunterladen ${icon.arrow}</a><a class="action" data-cursor-link href="/toolkit/einstellungen/api/">Quellenfinder einstellen ${icon.arrow}</a></article>` : ""}
    ${account.products & 2 ? `<article class="product"><h3>Kulinna Artistic Tools</h3><a class="action" data-cursor-link href="/artistic-tools/">Werkzeuge öffnen ${icon.arrow}</a></article>` : ""}
    </div></section>` : '<p>Für dieses Konto ist aktuell kein Produkt freigegeben.</p>'}`;
  return accountPage(request,title,`${main}${note(message,status >= 400)}
    ${admin ? adminAccounts(rows,account,page,hasMore) : ""}
    ${account.must_change ? "" : userDevices(devices,account)}
    <section class="section account-summary" aria-labelledby="password-heading"><h2 id="password-heading" ${account.must_change ? "hidden" : ""}>Passwort ändern</h2>
    <form method="post" action="/konto/"><input type="hidden" name="action" value="password"><input type="hidden" name="next" value="${accountEscape(next)}">
      ${passwordInput("Aktuelles Passwort","current")}
      ${passwordInput("Neues Passwort","password",true)}
      ${passwordInput("Neues Passwort wiederholen","confirmation",true)}
      <div class="actions">${call("Passwort speichern","lock")}</div></form></section>`,{account,status,wide:true});
}
