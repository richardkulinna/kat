const svg = paths => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const icon = {
  arrow: svg('<path d="M5 12h14m-7-7 7 7-7 7"/>'),
  enter: svg('<path d="M10 17l5-5-5-5m5 5H3m10-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>'),
  exit: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m5 14 5-5-5-5m5 5H9"/>'),
  save: svg('<path d="m5 12 4 4L19 6"/>'),
  lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  search: svg('<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>'),
  products: svg('<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/>'),
  people: svg('<circle cx="9" cy="7" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>'),
  settings: svg('<path d="M4 7h3m4 0h9M4 17h9m4 0h3"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>'),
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
input:not([type=checkbox]),.filter-select{background:var(--input);color:var(--ink);border:1px solid var(--line);border-radius:.5rem;padding:.65rem .75rem;min-block-size:2.9rem;min-inline-size:0;width:100%;font:inherit}
@supports(appearance:base-select) and selector(::picker(select)){.filter-select,.filter-select::picker(select){appearance:base-select}
  .filter-select::picker(select){background:var(--paper);color:var(--ink);border:0;border-radius:.5rem;box-shadow:0 .5rem 1.75rem #0003}
  .filter-select option{padding:.35rem .65rem}.filter-select option:hover{background:var(--hover)}
  @media(prefers-reduced-transparency:no-preference){.filter-select::picker(select){background:var(--glass);backdrop-filter:blur(20px)}}}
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
.section-nav{display:flex;flex-wrap:wrap;gap:.25rem .4rem;margin-block:1rem 2rem;padding-block:.3rem;border-block:1px solid var(--line)}
.section-nav .action{padding-inline:.65rem}.section-nav [aria-current=page]{color:var(--accent);box-shadow:inset 0 -2px var(--accent)}
.account-access{margin-block:1.15rem}
.access-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:.75rem 1.25rem}
.grant-product{min-inline-size:0;margin-block:.6rem 0;border-block-start:1px solid var(--line);padding-block:.6rem .15rem}
.grant-product > label{font-weight:650;min-block-size:2.75rem}
.grant-product > label input,.grant-settings input,.grant-apps input{flex:none;margin:0}
.grant-product:not(:has(> label input:checked)) .grant-app-list{display:none}
.grant-app-list{padding-block-end:.45rem}
.grant-app-header{display:flex;flex-wrap:wrap;align-items:center;gap:0 .4rem;color:var(--muted);font-size:.875rem}
.grant-app-header output{margin-inline-end:auto}
.grant-app-header .action{min-block-size:2.25rem;padding:.2rem .45rem}
.grant-app-header .action[hidden]{display:none}
.grant-apps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7.3rem),1fr));gap:.25rem .4rem}
.grant-apps label{align-items:center;min-block-size:2.65rem;overflow-wrap:anywhere}
.grant-settings{margin-block-start:.8rem}
.account-access:not(:has([name=toolkit]:checked)) .grant-options{display:none}
.grant-options label{min-block-size:2.75rem}
.grant-options:has([name=managed_reference_ai]:disabled) label:last-of-type{color:var(--muted)}
.grant-help{font-size:.875rem;color:var(--muted);margin:0 0 .45rem}
.admin-toolbar{margin-block:1rem}
.admin-search{display:grid;grid-template-columns:minmax(0,1fr) max-content;gap:0 .65rem;align-items:center;max-inline-size:42rem}
.admin-search .actions{margin:0;align-self:end;margin-block-end:.65rem}
.admin-toolbar summary{cursor:pointer;min-block-size:2.75rem;width:fit-content;padding:.6rem 0;font-weight:650}
.admin-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12.5rem),1fr));gap:0 .8rem;max-inline-size:52rem}
.admin-toolbar .field{font-size:.875rem}
.account-grants{display:flex;flex-wrap:wrap;gap:.22rem .65rem;margin:.25rem 0 0;padding:0;list-style:none;color:var(--muted);font-size:.875rem}
.account-grants li{min-inline-size:0}
.account-row form > details{margin-block:.65rem .15rem;border-block-start:1px solid var(--line)}
.product-apps{display:flex;flex-wrap:wrap;gap:.22rem .6rem;line-height:1.55;font-size:.875rem;margin:.2rem 0 .45rem;padding:0;list-style:none}
.section[id]{scroll-margin-block-start:5rem}
.account-identity{font-weight:600;overflow-wrap:anywhere}.account-contact{overflow-wrap:anywhere;margin:.3rem 0 0}
.account-summary form,.admin-secret form{max-inline-size:34rem}
.form-help{font-size:.875rem;line-height:1.55;color:var(--muted);max-inline-size:40rem}
.account-new{padding-block-end:1rem;border-block-end:1px solid var(--line)}
.account-new summary,.account-row summary,.recovery summary{display:flex;align-items:center;gap:.45rem;min-block-size:2.75rem;cursor:pointer;font-weight:650}
.account-new summary::marker,.account-row summary::marker,.recovery summary::marker{content:""}
.account-new summary::-webkit-details-marker,.account-row summary::-webkit-details-marker,.recovery summary::-webkit-details-marker{display:none}
.account-new summary svg,.account-row summary svg,.recovery summary svg{flex:none}
.account-new summary::after,.account-row summary::after,.recovery summary::after{content:"";margin-inline-start:.35rem;inline-size:.45rem;block-size:.45rem;border-inline-end:1.5px solid currentColor;border-block-end:1.5px solid currentColor;transform:rotate(45deg) translateY(-2px)}
details[open] > summary::after{transform:rotate(225deg) translate(-1px,-1px)}
.account-new form{max-inline-size:50rem}.input-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:0 1rem}



.account-row .muted{display:block;overflow-wrap:anywhere}
.admin-secret{margin-block:2rem 0;padding-block-start:1.25rem;border-block-start:1px solid var(--line)}
.recovery{margin-block:1.35rem 0;padding-block-start:.45rem;border-block-start:1px solid var(--line)}
.compact h1{font-size:clamp(2rem,6vw,2.875rem)}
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
  return new Response(request.method === "HEAD" ? null : `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safeTitle} · Kulinna Tools</title><style>${styles}</style><script type="module" src="/assets/tools-portal/motion.mjs?v=account-grants-2"></script></head>
<body><header class="account-header"><div class="rail"><a class="brand" href="/">kulinna<span>.art</span></a>${panel}</div></header>
<main class="${wide ? "" : "compact"}"><h1>${safeTitle}</h1>${markup}</main>
<footer><a href="/">Kulinna Tools</a> <span aria-hidden="true">·</span> <a href="https://kulinna.art">kulinna<span class="brand-suffix">.art</span></a></footer></body></html>`, {status, headers: accountPublic});
}

function note(message, error = false) {
  return message ? `<p class="note" role="${error ? "alert" : "status"}">${accountEscape(message)}</p>` : "";
}
function input(label, name, { value = "", type = "text", autocomplete, max = 64, required = true } = {}) {
  return `<label class="field">${label}<input name="${name}" type="${type}"${value ? ` value="${accountEscape(value)}"` : ""} maxlength="${max}"${autocomplete ? ` autocomplete="${autocomplete}"` : ""}${required ? " required" : ""}${["text","email","search"].includes(type) ? ' autocapitalize="off" spellcheck="false"' : ""}></label>`;
}
const passwordInput = (label, name = "password", isNew = false, required = true) => input(label, name, {type:"password",autocomplete:isNew ? "new-password" : "current-password", max:160, required});
const call = (label, graphic, primary = true) => `<button class="action${primary ? " primary" : ""}" data-cursor-link type="submit">${icon[graphic]} ${label}</button>`;
const choice = (label, name, checked = false) => `<label><input type="checkbox" name="${name}" value="1"${checked ? " checked" : ""}> ${label}</label>`;
const emailInput = (value = "", autocomplete = "email") => input("E-Mail-Adresse (optional)","email",{value,type:"email",max:254,autocomplete,required:false});
export const artisticTools = Object.freeze([
  {label:"Colors",field:"artistic_colors",flag:1,path:"/colors/index.html"},
  {label:"Typostudio",field:"artistic_type",flag:2,path:"/studio/type.html"},
  {label:"Rasterstudio",field:"artistic_grid",flag:4,path:"/studio/grid.html"},
]);
export const toolkitTools = Object.freeze([
  ["writer","Write"],["slides","Present"],["data","Data"],["pdf","PDF"],["text","Code"],
  ["references","References"],["design","Design"],["motion","Motion"],["invoice","Rechnungen"],
].map(([id,label],index)=>({id,label,field:"toolkit_"+id,flag:1<<index})));
export const allToolkitTools = toolkitTools.reduce((mask,tool)=>mask | tool.flag,0);

const accountSections = [
  ["produkte","Produkte","products"],["kontakt","Kontakt","mail"],["sicherheit","Sicherheit","lock"],
  ["konten","Konten verwalten","people"],
];
export function dashboardPath(section, filters = {}, page = 1) {
  const values = new URLSearchParams({bereich:section});
  for (const [field,key] of [["name","name"],["tool","werkzeug"],["access","freigabe"],["ai","ki"]]) {
    if (filters[field]) values.set(key,filters[field]);
  }
  if (page > 1) values.set("seite",String(page));
  return "/konto/?"+values.toString();
}

function appCountLabel(tools, count) {
  return `${count} von ${tools.length} ${tools === toolkitTools ? "Apps" : "Werkzeugen"}`;
}
function productGrants(label, field, tools, mask, enabled) {
  const count = tools.filter(tool => mask & tool.flag).length;
  return `<div class="grant-product">
    ${choice(label,field,enabled)}
    <div class="grant-app-list">
      <div class="grant-app-header">
        <output data-grant-count aria-live="polite">${appCountLabel(tools,count)}</output>
        <button class="action" data-grant-selection="all" aria-label="Alle auswählen für ${label}" type="button" hidden>${icon.save} Alle</button>
        <button class="action" data-grant-selection="none" aria-label="Auswahl aufheben für ${label}" type="button" hidden>${icon.close} Keine</button>
      </div>
      <div class="grant-apps" role="group" aria-label="${label}">${tools.map(tool=>choice(tool.label,tool.field,mask & tool.flag)).join("")}</div>
    </div>
  </div>`;
}
function accessInputs({products = 0, artistic_tools:artistic = 7, toolkit_apps:toolkit = allToolkitTools,
  watermark_free:watermarkFree = 1, managed_reference_ai:references = 0} = {}) {
  return `<input type="hidden" name="access_fields" value="1"><input type="hidden" name="toolkit_policy" value="1">
  <fieldset class="account-access"><legend>App-Zugriff</legend>
    <div class="access-columns">
      ${productGrants("Kulinna Toolkit","toolkit",toolkitTools,toolkit,products & 1)}
      ${productGrants("Kulinna Artistic Tools","artistic",artisticTools,artistic,products & 2)}
    </div>
    <div class="grant-settings">
      <div class="grant-options">
        ${choice("Wasserzeichen in Toolkit anzeigen","watermark",watermarkFree === 0)}
        ${choice("KI-Quellensuche in References erlauben","managed_reference_ai",references === 1)}
        <p class="grant-help" data-reference-dependency>Für die KI-Quellensuche muss References freigegeben sein.</p>
      </div>
    </div>
  </fieldset>`;
}
export const accountLabels = {owner:"Inhaber",admin:"Admin",member:"Mitglied"};

export function loginView(request, {next = "/konto/", username = "", note: message, status = 200} = {}) {
  return accountPage(request, "Anmelden", `<form method="post" action="/login">
  <input type="hidden" name="next" value="${accountEscape(next)}">
  ${input("Nutzername","username",{value:username,autocomplete:"username",max:40})}
  ${passwordInput("Passwort")}${note(message,true)}
  <div class="actions">${call("Anmelden","enter")}</div></form>
  <details class="recovery"><summary>${icon.mail}Passwort vergessen?</summary>
    <p class="form-help">Sende die Anfrage von der E-Mail-Adresse, die in deinem Konto hinterlegt ist, und nenne deinen Nutzernamen.</p>
    <a class="action" data-cursor-link href="mailto:richard@kulinna.art?subject=Kulinna%20Toolkit%20Passwort%20wiederherstellen">Passwort-Wiederherstellung anfragen ${icon.arrow}</a>
  </details>`, {status});
}

export function setupView(request, {note: message, status = 200} = {}) {
  return accountPage(request, "Inhaberkonto einrichten", `<p class="muted">Das erste Konto heißt richardkulinna.</p>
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

function grantSummary(row) {
  const toolkitCount = toolkitTools.filter(tool => row.toolkit_apps & tool.flag).length;
  const artisticCount = artisticTools.filter(tool => row.artistic_tools & tool.flag).length;
  const parts = [];
  if (row.products & 1) {
    parts.push("Toolkit · " + appCountLabel(toolkitTools,toolkitCount));
    if (row.managed_reference_ai === 1) parts.push("KI-Quellensuche");
    if (row.watermark_free === 0) parts.push("Wasserzeichen");
  }
  if (row.products & 2) parts.push("Artistic Tools · " + appCountLabel(artisticTools,artisticCount));
  return `<ul class="account-grants">${(parts.length ? parts : ["Kein Produktzugang"]).map(part=>`<li>${part}</li>`).join("")}</ul>`;
}
function accountRow(row, current, actionUrl) {
  const isSelf = row.username === current.username;
  const mutable = isSelf || row.role !== "owner" && (current.role === "owner" || row.role === "member");
  return `<li class="account-row"><div><h3>${accountEscape(row.username)}</h3><span class="muted">${accountLabels[row.role]}${!row.active ? " · Pausiert" : ""}${isSelf ? " · Eigenes Konto" : ""}</span>
  ${row.email ? `<p class="account-contact muted">${accountEscape(row.email)}</p>` : ""}${grantSummary(row)}</div>
  ${mutable ? `<details><summary>${icon.settings}${isSelf ? "Eigene Freigaben bearbeiten" : "Freigaben bearbeiten"}</summary><form method="post" action="${accountEscape(actionUrl)}">
  <input type="hidden" name="action" value="update"><input type="hidden" name="username" value="${accountEscape(row.username)}">
  ${accessInputs(row)}
  ${isSelf ? "" : `<details><summary>${icon.settings}Kontoeinstellungen</summary>
    <div class="input-grid">
      ${emailInput(row.email,"off")}
      ${passwordInput("Temporäres Passwort zurücksetzen (optional)","password",true,false)}
    </div>
    ${current.role === "owner" ? choice("Adminrechte","admin",row.role === "admin") : ""}
    ${choice("Konto aktiv","active",row.active === 1)}
  </details>`}
  <div class="actions">${call("Änderungen speichern","save")}</div></form></details>` : ""}</li>`;
}

function userDevices(devices, account) {
  return `<section class="section" id="geraete" aria-labelledby="devices-heading"><h2 id="devices-heading">Verbundene Geräte</h2><ul class="devices">${devices.map(device =>
    `<li class="device-row"><div><strong>${icon.device} ${device.kind === "browser" ? "Browser" : "Toolkit"}${device.id === account.sessionId ? " · Dieses Gerät" : ""}</strong>
    <p class="muted id">Verbunden am ${new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"Europe/Berlin"}).format(new Date(device.created_at * 1000))}</p></div>
    ${device.id !== account.sessionId ? `<form method="post" action="/konto/?bereich=sicherheit"><input type="hidden" name="action" value="revoke">
    <input type="hidden" name="session" value="${accountEscape(device.id)}">${call("Trennen","close",false)}</form>` : ""}</li>`).join("")}</ul></section>`;
}
const referenceNotices = new Map([
  ["gespeichert",{message:"Schlüssel gespeichert."}],
  ["ungueltig",{message:"Prüfe den API-Schlüssel.",error:true}],
  ["nicht-verfuegbar",{message:"Die zentralen Einstellungen sind vorübergehend nicht verfügbar.",error:true}],
]);
function filterField(label,name,selected,options) {
  const id = "konten-filter-" + name;
  return `<div class="field"><label for="${id}">${label}</label><select class="filter-select" id="${id}" name="${name}">
  ${options.map(([value,text])=>`<option value="${value}"${value===selected?" selected":""}>${text}</option>`).join("")}</select></div>`;
}
function accountFilters(filters) {
  return `<form class="admin-toolbar" method="get" action="/konto/">
    <input type="hidden" name="bereich" value="konten">
    <div class="admin-search">
      ${input("Nutzername","name",{value:filters.name,type:"search",autocomplete:"off",max:40,required:false})}
      <div class="actions">${call("Suchen","search",false)}${Object.values(filters).some(Boolean) ? '<a href="/konto/?bereich=konten" class="action" data-cursor-link aria-label="Filter zurücksetzen" title="Filter zurücksetzen">'+icon.close+'</a>' : ""}</div>
    </div>
    <details${filters.tool || filters.ai ? " open" : ""}><summary>Weitere Filter</summary>
      <div class="admin-filters">
        ${filterField("Werkzeug","werkzeug",filters.tool || "",[["","Alle Werkzeuge"],...toolkitTools.map(tool=>[tool.field,tool.label]),...artisticTools.map(tool=>[tool.field,tool.label])])}
        ${filterField("Freigabe","freigabe",filters.access || "ja",[["ja","Freigegeben"],["nein","Gesperrt"]])}
        ${filterField("KI-Zugriff","ki",filters.ai || "",[["","Beliebig"],["ja","Freigegeben"],["nein","Gesperrt"]])}
      </div>
      <div class="actions">${call("Filter anwenden","search",false)}</div>
    </details>
  </form>`;
}

function adminAccounts(rows, account, page, hasMore, referenceAction, filters) {
  const referenceNotice = referenceNotices.get(referenceAction);
  const actionUrl = dashboardPath("konten",filters,page);
  return `<section class="section" id="admin" aria-labelledby="admin-heading"><h2 id="admin-heading">Konten und Freigaben</h2>
  <details class="account-new"><summary>${icon.plus}Konto anlegen</summary><form method="post" action="${accountEscape(actionUrl)}"><input type="hidden" name="action" value="create">
  <div class="input-grid">
  ${input("Nutzername","username",{autocomplete:"off",max:40})}
  ${emailInput("","off")}
  ${passwordInput("Temporäres Passwort","password",true)}
  </div>
  ${accessInputs()}${account.role === "owner" ? choice("Adminrechte","admin") : ""}
  <div class="actions">${call("Konto anlegen","plus")}</div></form></details>
  ${accountFilters(filters)}
  ${rows.length ? `<ul class="accounts">${rows.map(row => accountRow(row,account,actionUrl)).join("")}</ul>` :
    '<p class="muted">Keine Konten passen zu diesen Filtern.</p>'}
  ${page > 1 || hasMore ? `<nav class="actions" aria-label="Kontenseiten">${page > 1 ? `<a class="action" data-cursor-link href="${accountEscape(dashboardPath("konten",filters,page-1))}">Vorherige</a>` : ""}${hasMore ? `<a class="action" data-cursor-link href="${accountEscape(dashboardPath("konten",filters,page+1))}">Nächste ${icon.arrow}</a>` : ""}</nav>` : ""}
  ${account.role === "owner" ? `<section class="admin-secret section" id="referenzsuche" aria-labelledby="reference-admin-title">
    <h3 id="reference-admin-title">Zentraler Schlüssel für die Referenzsuche</h3>
    <p class="form-help">Ein gespeicherter Schlüssel gilt für jedes Konto mit KI-Freigabe. Ein neuer Schlüssel ersetzt den bisherigen.</p>
    ${note(referenceNotice?.message,referenceNotice?.error)}
    <form method="post" action="/konto/referenzsuche/">
      ${input("OpenAI API-Schlüssel","key",{type:"password",autocomplete:"off",max:2048})}
      <div class="actions">${call("Schlüssel speichern","lock")}</div>
    </form>
  </section>` : ""}</section>`;
}
function productSection(account) {
  return `<section class="section" id="produkte" aria-labelledby="products-heading"><h2 id="products-heading">Deine Produkte</h2>
    ${account.products ? `<div class="products">
      ${account.products & 1 ? `<article class="product"><h3>Kulinna Toolkit</h3>
        ${account.toolkit_apps ? `<ul class="product-apps" aria-label="Freigegebene Toolkit-Apps">
        ${toolkitTools.filter(tool=>account.toolkit_apps & tool.flag).map(tool=>`<li>${tool.label}</li>`).join("")}</ul>` :
          '<p class="form-help">Es sind noch keine einzelnen Toolkit-Apps freigegeben.</p>'}
        <a class="action" data-cursor-link href="/toolkit/studio/">Im Browser öffnen ${icon.arrow}</a>
        <a class="action" data-cursor-link href="/toolkit/updates/">Windows herunterladen ${icon.arrow}</a></article>` : ""}
      ${account.products & 2 ? `<article class="product"><h3>Kulinna Artistic Tools</h3>
        ${artisticTools.filter(tool=>account.artistic_tools & tool.flag).map(tool=>`<a class="action" data-cursor-link href="${tool.path}">${tool.label} ${icon.arrow}</a>`).join("") || '<p class="form-help">Es sind noch keine einzelnen Werkzeuge freigegeben.</p>'}</article>` : ""}
    </div>` : '<p>Für dieses Konto ist aktuell kein Produkt freigegeben.</p>'}</section>`;
}
function contactSection(account) {
  return `<section class="section account-summary" id="kontakt" aria-labelledby="contact-heading">
      <h2 id="contact-heading">Kontaktdaten</h2>
      <form method="post" action="/konto/?bereich=kontakt"><input type="hidden" name="action" value="profile">
        ${emailInput(account.email)}
        <p class="form-help">Diese Adresse kannst du bei der manuellen Passwort-Wiederherstellung angeben.</p>
        <div class="actions">${call("Kontaktdaten speichern","save")}</div>
      </form>
    </section>`;
}
function securitySection(account, devices, next) {
  return `<section class="section account-summary" id="passwort" aria-labelledby="password-heading"><h2 id="password-heading" ${account.must_change ? "hidden" : ""}>Passwort ändern</h2>
    <form method="post" action="/konto/?bereich=sicherheit"><input type="hidden" name="action" value="password"><input type="hidden" name="next" value="${accountEscape(next)}">
      ${passwordInput("Aktuelles Passwort","current")}
      ${passwordInput("Neues Passwort","password",true)}
      ${passwordInput("Neues Passwort wiederholen","confirmation",true)}
      <div class="actions">${call("Passwort speichern","lock")}</div></form></section>
      ${account.must_change ? "" : userDevices(devices,account)}`;
}

export function dashboardView(request,{account, section = "produkte", accounts:rows = [], devices = [], page = 1,
    hasMore = false, filters = {}, note:message,status = 200,next = "/konto/?bereich=sicherheit",referenceAction} = {}) {
  const admin = account.role !== "member" && !account.must_change;
  const title = account.must_change ? "Passwort festlegen" : "Mein Konto";
  if (account.must_change) {
    return accountPage(request,title,`<p>Lege ein persönliches Passwort fest, um deine Produkte zu öffnen.</p>
      ${note(message,status >= 400)}${securitySection(account,[],next)}`,{account,status});
  }
  const nav = accountSections.filter(([id])=>id !== "konten" || admin).map(([id,label,graphic])=>
    `<a class="action" data-cursor-link href="${dashboardPath(id)}"${id===section?' aria-current="page"':""}>${icon[graphic]}${label}</a>`).join("");
  const content = section === "kontakt" ? contactSection(account) :
    section === "sicherheit" ? securitySection(account,devices,next) :
    section === "konten" && admin ? adminAccounts(rows,account,page,hasMore,referenceAction,filters) : productSection(account);
  return accountPage(request,title,`<p class="account-summary account-identity">${accountEscape(account.username)} <span class="muted">· ${accountLabels[account.role]}</span></p>
    <nav class="section-nav" aria-label="Kontobereiche">${nav}</nav>
    ${note(message,status >= 400)}${content}`,{account,status,wide:true});
}
