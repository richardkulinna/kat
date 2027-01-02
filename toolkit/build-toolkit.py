import hashlib
import os
import runpy
from pathlib import Path
from urllib.request import urlopen

root = Path(__file__).parent
baseline = root / "published.html"
expected_hash = "e9bf2af3cb1e2b65e10c552f8b49d89043ddbe10f94af879623af737c49dd471"
if baseline.exists():
    original_bytes = baseline.read_bytes()
else:
    with urlopen("https://tools.kulinna.art/toolkit/updates/v0.21.1/kulinna-toolkit.html", timeout=45) as response:
        original_bytes = response.read(16 * 1024 * 1024)
if hashlib.sha256(original_bytes).hexdigest() != expected_hash:
    raise ValueError("The Toolkit 0.21.1 baseline does not match its published SHA-256.")
original = original_bytes.decode("utf-8")
version = "0.131.0"
start = original.index("<script>") + len("<script>")
end = original.index("</script>", start)
header = original[:start]
bundle = original[start:end]
tail = original[end:]

def replace(source, old, new):
    occurrences = source.count(old)
    if occurrences != 1:
        raise ValueError(f"Expected a single match, found {occurrences}: {old[:120]}")
    return source.replace(old, new, 1)

header = replace(header, '<meta name="kulinna-version" content="0.21.1">', f'<meta name="kulinna-version" content="{version}">')
styles = ["toolkit-extension.css", "toolkit-polish.css", "toolkit-app-drawer.css", "toolkit-invoice-icon.css", "toolkit-overview-scenes.css", "toolkit-menu-guard.css", "toolkit-control-alignment.css", "toolkit-v026-home.css", "toolkit-v029-document-previews.css"]
header = replace(header, '</style>', "\n".join((root / style).read_text() for style in styles) + '</style>')
header = replace(header, '.studio-utilities button:hover:not(:disabled){background:#eff0ed!important;border-color:var(--studio-rule)!important}', '.studio-utilities button:hover:not(:disabled){background:var(--hover);border-color:var(--studio-rule)}')
header = replace(header, '      <span class="workspace-divider" aria-hidden="true"></span>\n      <button type="button" data-workspace="pdf"', '      <button type="button" data-workspace="pdf"')
header = replace(header, '<p id="overview-description"></p>', '')
header = replace(header, 'data-workspace="references" aria-pressed="false">References</button>', '''data-workspace="references" aria-pressed="false">References</button>
      <button type="button" data-workspace="invoice" aria-pressed="false" hidden>Rechnungen</button>''')
header = replace(header, 'id="toolkit-options" data-ui-icon="settings" title="Einstellungen" aria-label="Einstellungen" aria-haspopup="dialog"', 'id="toolkit-options" data-ui-icon="settings" title="Einstellungen" aria-label="Einstellungen" aria-controls="toolkit-preferences" aria-expanded="false"')
header = replace(header, 'tabindex="-1" hidden>Downloads</button>', '''tabindex="-1" hidden>Downloads</button>
          <button type="button" role="tab" id="home-tab-trash" aria-selected="false" aria-controls="home-trash-pane" tabindex="-1">Papierkorb <span class="home-tab-count" id="home-trash-count"></span></button>''')
header = replace(header, '        <p id="home-feedback"', '''        <div id="home-trash-pane" role="tabpanel" aria-labelledby="home-tab-trash" hidden><ul class="home-document-list" id="home-trash-list"></ul></div>
        <p id="home-feedback"''')
header = replace(header, '<div id="home-tool-list"></div>', '''<div id="home-tool-list"></div>
        <button type="button" id="home-settings-open" data-ui-icon="settings" aria-controls="toolkit-preferences">Einstellungen</button>''')
settings_start = header.index('  <dialog id="toolkit-preferences"')
settings_end = header.index('  <dialog id="account-dialog"', settings_start)
settings = header[settings_start:settings_end]
header = header[:settings_start] + header[settings_end:]
settings = replace(settings, '<dialog id="toolkit-preferences" class="toolkit-dialog" aria-labelledby="toolkit-preferences-title">', '<section id="toolkit-preferences" aria-labelledby="toolkit-preferences-title" hidden>')
settings = replace(settings, '<h2 id="toolkit-preferences-title">Toolkit-Einstellungen</h2>', '''<header class="toolkit-settings-header">
        <button id="toolkit-settings-back" type="button" data-ui-icon="chevron-left" class="toolkit-icon-only" aria-label="Zurück zu Documents" title="Zurück zu Documents"></button>
        <h1 id="toolkit-preferences-title" tabindex="-1">Einstellungen</h1>
        <button id="toolkit-settings-close" type="button" data-ui-icon="x" class="toolkit-icon-only" aria-label="Einstellungen schließen" title="Einstellungen schließen"></button>
      </header>''')
settings = replace(settings, '        <legend>Dokumente</legend>', '''        <legend>App-Leiste</legend>
        <div id="toolkit-app-rows"></div>
      </fieldset>
      <fieldset>
        <legend>Dokumente</legend>''')
settings = replace(settings, '</dialog>', '</section>')
header = replace(header, '</main>\n</section>\n<section id="app-overview"', '</main>\n' + settings + '</section>\n<section id="app-overview"')
header = replace(header, '  <div id="toolkit-feedback"', '''  <section id="invoice-workspace" aria-labelledby="invoice-title" hidden>
    <main class="toolkit-invoice-content">
      <header>
        <h1 id="invoice-title" tabindex="-1">Rechnungen</h1>
        <div class="toolkit-inline-actions">
          <button type="button" id="invoice-home" data-ui-icon="list">Übersicht</button>
          <button type="button" id="invoice-new" data-ui-icon="plus">Neue Rechnung</button>
          <button type="button" id="invoice-backup" data-ui-icon="archive">Archiv sichern</button>
          <button type="button" id="invoice-restore" data-ui-icon="rotate-ccw">Archiv laden</button>
          <input type="file" id="invoice-backup-file" accept=".kinv-archive" hidden>
        </div>
      </header>
      <section id="invoice-dashboard" aria-labelledby="invoice-list-heading">
        <h2 id="invoice-list-heading">Ausgangsrechnungen</h2>
        <p>Rechnungen und Zahlungsnachweise werden in diesem Browser gespeichert. Ausgegeben wird eine PDF-Rechnung.</p>
        <label>Rechnungsnummer oder Kunde <input type="search" id="invoice-filter"></label>
        <ul class="home-document-list" id="invoice-list"></ul>
      </section>
      <section id="invoice-editor" aria-label="Aktuelle Rechnung" hidden></section>
      <p id="invoice-feedback" role="status" aria-live="polite"></p>
    </main>
  </section>
  <div id="toolkit-feedback"''')

def patch(old, new):
    global bundle
    bundle = replace(bundle, old, new)

scripts = ["toolkit-extension.js", "toolkit-invoice.js", "toolkit-polish.js", "toolkit-invoice-icon.js", "toolkit-overview-scenes.js", "toolkit-menu-guard.js", "toolkit-v026-home.js", "toolkit-v029-document-previews.js"]
extension = "\n" + "\n".join((root / script).read_text(encoding="utf-8") for script in scripts) + "\n"
patch("var va=t=>document.getElementById(t),yct=", extension + "var va=t=>document.getElementById(t),yct=")
patch('yct=[...document.querySelectorAll("[data-workspace]")],Ls={writer:', 'yct=[...document.querySelectorAll("[data-workspace]")],Ls={invoice:createToolkitInvoiceApp(),writer:')
patch('for(let[t,e]of Object.entries(Ls))e.icon=Yv[t];', 'registerToolkitInvoiceIcon();Urn.invoice=[["#invoice-new","rechnung entwerfen"],["#invoice-backup","rechnungsarchiv sicherung"]];for(let[t,e]of Object.entries(Ls))e.icon=Yv[t];')
patch('Q0.show(e)});document.addEventListener("keydown"', 'e==="invoice"?wm(e):Q0.show(e)});document.addEventListener("keydown"')
patch('e==="home"||e==="references"?wm(e):e==="invoice"?wm(e):Q0.show(e)', 'e==="home"||e==="invoice"?wm(e):Q0.show(e)')
patch('var UY=Object.fromEntries', 'yF.kinvoice="invoice";var UY=Object.fromEntries')
patch('showOverview:t=>t==="references"?wm(t):Q0.show(t),goToLocalDocument:us,apps:Ls,catalog:_Y,create:AL', '''showOverview:t=>t==="invoice"?wm(t):Q0.show(t),goToLocalDocument:us,apps:Ls,catalog:{..._Y,invoice:{name:"Rechnungen",icon:Yv.invoice,newLabel:"Rechnung",description:"Rechnungen und Zahlungseingänge"}},create:AL''')
patch('Q0=Det({apps:Ls,catalog:_Y', 'toolkitAfterClosing=installToolkitNavigation(Ls,us,()=>_u);Q0=Det({apps:Ls,catalog:_Y')
patch('Vo("overview-description").textContent=e[L].description,', '')
patch('V.focus({preventScroll:!0})}return u.forEach', 'V.focus({preventScroll:!0}),document.dispatchEvent(new Event("kulinna:overview"))}return u.forEach')
patch('function AL(t){Object.hasOwn(Ls,t)&&(us(t,{focus:!1}),t==="pdf"?va("pdf-new").click():Ls[t].create())}', '''async function AL(t){
  const app = Ls[t];
  if (!app) return;
  const existing = new Set(app.documents().map(document => document.id));
  us(t, {focus: false});
  try {
    if (t === "pdf") await Qke.createBlank();
    else if (t === "references") va("refs-new").click();
    else await app.create();
    for (const document of app.documents()) if (!existing.has(document.id)) {
      toolkitNewDocuments.set(toolkitDocumentKey(t, document.id), {title: document.title, revision: document.revision});
    }
  } catch (error) { e4(error.message); }
}''')
patch('k=()=>{a7e(w.record,t);let x=document.querySelector("dialog:modal");x&&w.close&&Hrn(x,w.close.getClientRects().length?w.close:w.button)}', 'k=()=>toolkitCloseDocument(w.record,t,w.close?.getClientRects().length?w.close:w.button)')
patch('d.action==="close"&&(r(d.workspace,{focus:!1}),h.closeDocument?.(d.id))', 'd.action==="close"&&(r(d.workspace,{focus:!1}),toolkitCloseDocument(d,t,document.querySelector(\'#global-document-tabs [aria-selected="true"]\')))')
patch('aA(),De?.placeholder&&(De.placeholder=!1,sA(),gC()),De?.editor.commands.focus()', 'aA(),De?.editor.commands.focus()')
patch('case"new":R1(),jk(),L0();break;', 'case"new":R1(),toolkitRememberBlank("writer",jk().documentId),L0();break;')
patch('Ofe=!1,TV(xD()),Yr(', 'Ofe=!1,TV(xD()),toolkitRememberBlank("slides",zi),Yr(')
patch('return JB++,ei.push(t),qk(t),dA(),t.id', 'return JB++,ei.push(t),qk(t),toolkitRememberBlank("data",t.id),dA(),t.id')
patch('if(!ve){let t=OC();JB++,ei.push(t),qk(t)}', 'if(!ve){let t=OC();JB++,ei.push(t),qk(t),toolkitRememberBlank("data",t.id)}')
patch('Ust(Rje(Gn())),qa(""),!0', 'Ust(Rje(Gn())),toolkitRememberBlank("design",Re.id),qa(""),!0')
patch('return hL(t),fL(t),Ye("tab-insert").click(),t.id', 'return hL(t),fL(t),toolkitRememberBlank("motion",t.id),Ye("tab-insert").click(),t.id')
patch('BY(await o7(Qlt(await t.save(),"Leeres PDF")),""),Bn(', 'BY(await o7(Qlt(await t.save(),"Leeres PDF")),""),toolkitRememberBlank("pdf",Be?.id),Bn(')
patch('At("text-tab-home").click(),eC(null,{project:nt?.project})}', 'At("text-tab-home").click(),eC(null,{project:nt?.project}),toolkitRememberBlank("text",nt?.id)}')
patch('function kst(t,{transferred:e=!1}={})', 'function kst(t,{transferred:e=!1,discardChanges:discardChanges=!1}={})')
patch('let i=!e&&JZ(n)&&n.linked;', 'let i=(!e||discardChanges)&&JZ(n)&&n.linked;')
patch('d.accept=Object.keys(yF).map(q=>"."+q).join(",");', 'd.removeAttribute("accept");')
patch('yd(cs("home-library-tabs"));let x=', '''yd(cs("home-library-tabs"));
const trash = () => toolkitUpdateTrash().catch(error => z(error.message));
cs("home-tab-trash").addEventListener("click", trash);
cs("home-filter").addEventListener("input", () => { if (!cs("home-trash-pane").hidden) trash(); });
document.addEventListener("kulinna:archive-changed", trash);
window.addEventListener("focus", trash);
trash();
c.add(new Option("Externe Dateien","external"));
let x=''')
patch('async function A(q,_,ne){let re=r[q];if(!re)return;', '''async function A(q,_,ne){let re=r[q];if(q==="external"){await toolkitPreview(ne);return}if(!re)return;''')
patch('if(ne.id&&ne.path){let we=re.documents().find(U=>U.active),R=ne.nativeFileId??ne.id;', '''const opened = re.documents().find(item=>item.active);
if(ne.id && ne.blob instanceof Blob && opened && ne.documentId !== opened.id) {
  await dr([{table:"documents",key:ne.id,value:{...ne,documentId:opened.id}}]);
  await le();
}
if(ne.id&&ne.path){let we=re.documents().find(U=>U.active),R=ne.nativeFileId??ne.id;''')
patch('bet({catalog:i,showOverview:e});let S=', 'bet({catalog:Object.fromEntries(Object.entries(i).filter(([id])=>id!=="invoice")),showOverview:e});let S=')
patch('let $=r[U.workspace],G=Po("li","","home-document")', 'let $=r[U.workspace]??{name:"Externe Datei",icon:"file"},G=Po("li","","home-document")')
patch('await dr([{table:"documents",key:U.id}]),await le(),z("Dateikopie entfernt.")', 'await toolkitMoveToTrash(U),await le(),z("Dateikopie in den Papierkorb verschoben.")')
patch('if(!de)return;await V([{file:de,workspace:U.workspace}])', 'if(!de){z("Dieses Dokument ist bereits im Rechnungsarchiv abgelegt.");return}await V([{file:de,workspace:U.workspace}])')
patch('ne&&U.path?U.path:$.name+', 'ne&&U.path?U.path:ne&&U.workspace!=="external"?U.filename+" · "+$.name:$.name+')
patch('S.setAttribute("aria-expanded",String(q))}S.addEventListener', 'S.setAttribute("aria-expanded",String(q)),toolkitSetCreateMenuButton(S,q)}toolkitSetCreateMenuButton(S,!1);S.addEventListener')
patch('G.append(fe,de)}return G.append(pe)', 'G.append(fe,de,Frn("eye","Vorschau · "+U.title,()=>toolkitPreview(U)))}return G.append(pe)')
patch('title:ne.name.replace(qrn,""),folder:m.folder', 'title:re==="external"?ne.name:ne.name.replace(qrn,""),folder:m.folder')
patch('for(let ne of q.filter(re=>p2(re.name)==="references")){let{importFiles:re}=await Promise.resolve().then(()=>(zZ(),Eye));t("references"),await re([ne])}', '')
patch('if(q=q.filter(ne=>!["references","home"].includes(p2(ne.name))),!q.length)return;let _=q.map(ne=>({file:ne,workspace:p2(ne.name)})).filter(ne=>Object.hasOwn(r,ne.workspace));', 'if(q=q.filter(ne=>p2(ne.name)!=="home"),!q.length)return;let _=q.map(ne=>({file:ne,workspace:Object.hasOwn(r,p2(ne.name))?p2(ne.name):"external"}));')
patch('Object.hasOwn(r,ne)&&re instanceof Blob).sort', '(ne==="external"||Object.hasOwn(r,ne))&&re instanceof Blob).sort')
patch('if(!Object.hasOwn(e,c.workspace)||typeof c.filename', 'if((c.workspace!=="external"&&!Object.hasOwn(e,c.workspace))||typeof c.filename')
patch('va("home-title").tabIndex=-1;', 'va("home-title").tabIndex=-1;va("home-title").insertAdjacentHTML("afterbegin",_t(Yv.home));va("home-title").firstElementChild?.setAttribute("aria-hidden","true");')
patch('k.dataset.featureTarget=b,k.textContent=t[b]?.name??"Documents",', 'k.dataset.featureTarget=b,k.innerHTML=_t(Yv[b]),k.firstElementChild?.setAttribute("aria-hidden","true"),k.append(document.createTextNode(t[b]?.name??"Documents")),')
patch('p7e();})();', 'installToolkitPolish();installToolkitOverviewScenes();p7e();})();')
patch('wct({goHome:()=>wm("home",{focus:!1})})', 'wct({goHome:()=>wm("home",{focus:!1}),view:()=>({area:_u,overview:Q0?.area}),restore:previous=>previous?.overview?Q0.show(previous.overview):us(previous?.area??"home",{focus:!1})})')
patch('function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){if(!Object.hasOwn($k,t))return;', 'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){if(!Object.hasOwn($k,t)||toolkitGuardWorkspaceChange(()=>us(t,{sourceId:e,annotationId:n,focus:r})))return;')
patch('function H(L){d=L,h="recent"', 'function H(L){if(toolkitGuardWorkspaceChange(()=>H(L)))return;d=L,h="recent"')
patch('function Fm(t,e,n){if(t.nativeWindow)', 'function Fm(t,e,n){if(toolkitGuardWorkspaceChange(()=>Fm(t,e,n)))return;if(t.nativeWindow)')
patch('async function AL(t){\n  const app = Ls[t];', 'async function AL(t){\n  if(toolkitGuardWorkspaceChange(()=>AL(t)))return;\n  const app = Ls[t];')
patch('return t.addEventListener("input",s),t.addEventListener("change",s),t.addEventListener("close",()=>{t.removeEventListener("input",s),t.removeEventListener("change",s)},{once:!0}),()=>Id(e,void 0)}function m2', 'const clearDraft=()=>Id(e,void 0);toolkitGuardDraftDialog(t,r,o,clearDraft,e);return t.addEventListener("input",s),t.addEventListener("change",s),t.addEventListener("close",()=>{t.removeEventListener("input",s),t.removeEventListener("change",s)},{once:!0}),clearDraft}function m2')
patch('u.textContent="Abbrechen",u.addEventListener("click",()=>o.close());let d=document.createElement("button");d.type="submit"', 'u.textContent="Abbrechen",u.setAttribute("data-toolkit-form-cancel",""),u.addEventListener("click",()=>o.close());let d=document.createElement("button");d.type="submit"')
patch('j0("shortcut-cancel").onclick=()=>n.close()', """toolkitGuardDialog(n,{
  dirty:()=>VS.some(definition=>l(a,definition)!==l(o,definition)),
  save:()=>{j0("shortcut-save").click();return !n.open},
  discard:()=>Id("shortcuts",void 0),
  closeSelector:"#shortcut-cancel"
}),j0("shortcut-cancel").onclick=()=>n.close()""")
patch(r'j0("shortcut-save").onclick=()=>{o=a,Id("shortcuts",void 0),c(),n.close();let p="Tastenk\xFCrzel gespeichert.";try{localStorage.setItem(Dwe,JSON.stringify(o))}catch{p="Tastenk\xFCrzel gelten f\xFCr dieses Fenster."}document.dispatchEvent(new CustomEvent("kulinna:status",{detail:p}))}', """j0("shortcut-save").onclick=()=>{
  try { localStorage.setItem(Dwe, JSON.stringify(a)); }
  catch { i.textContent="Tastenkürzel konnten nicht gespeichert werden."; return; }
  o=a;Id("shortcuts",void 0);c();n.close();
  document.dispatchEvent(new CustomEvent("kulinna:status",{detail:"Tastenkürzel gespeichert."}));
}""")
patch('let z=()=>JSON.stringify([Ca.activeId,Ca.profiles]),N="standards.editor";function H()', """let z=()=>JSON.stringify([Ca.activeId,Ca.profiles]),N="standards.editor";
let profileAtOpen;
function profileDraft() {
  return JSON.stringify([ne(), [...r.querySelectorAll("input,select")].filter(field=>!["saved","preset"].includes(field.name)&&!field.matches("[type=file],#document-profile-source")).map(Cne)]);
}
function markProfileSaved(){profileAtOpen=profileDraft();}
toolkitGuardDialog(n,{
  dirty:()=>profileDraft()!==profileAtOpen,
  save:()=>{
    if(y){r.requestSubmit();return !n.open}
    if(!me())return false;
    n.close("save");return true;
  },
  discard:()=>Id(N,void 0),
  closeSelector:"[data-standard-close]"
});
function H()""")
patch('function re(U){Ca=U;let $=!0;try{localStorage.setItem(Pne,JSON.stringify(Ca))}catch{$=!1}return q(),vs.dispatchEvent(new Event("change")),$}', """function re(U,requirePersistent=false){
  let success=true;
  try{localStorage.setItem(Pne,JSON.stringify(U))}
  catch{if(requirePersistent)return false;success=false}
  Ca=U;q();vs.dispatchEvent(new Event("change"));return success;
}""")
patch(',A=Y,$&&(i.name.value=pe.name),P="",B();let fe=re({profiles:de,activeId:U?Y:Ca.activeId});', """;let priorId=A,priorName=i.name.value;
A=Y;if($)i.name.value=pe.name;
let fe=re({profiles:de,activeId:U?Y:Ca.activeId},true);
if(fe){P="";B()}else{A=priorId;i.name.value=priorName}
""")
patch('M=z(),Id(N,void 0),U&&fe?n.close():o.textContent=fe?"Profil gespeichert.":"Das Profil gilt in dieser Sitzung. Du kannst es exportieren."}', 'M=z();if(fe){Id(N,void 0);markProfileSaved()}if(U&&fe)n.close();else o.textContent=fe?"Profil gespeichert.":"Das Profil konnte lokal nicht gespeichert werden. Du kannst es exportieren.";return fe}')
patch('L(L4(N))||_(Y?y.profile??Gn()??N4("neutral"):Gn()??Ca.profiles.at(-1)??N4("kulinna"));', '_(Y?y.profile??Gn()??N4("neutral"):Gn()??Ca.profiles.at(-1)??N4("kulinna"));markProfileSaved();L(L4(N));')
patch('y&&U&&(_(U),H())', 'y&&U&&(_(U),markProfileSaved(),H())')
patch('_(Ca.profiles.find(({id:U})=>U===i.saved.value)??N4(i.preset.value)),o.textContent=""', '_(Ca.profiles.find(({id:U})=>U===i.saved.value)??N4(i.preset.value)),markProfileSaved(),o.textContent=""')

start_settings = bundle.index("function wct({goHome:t})")
end_settings = bundle.index("Hr();for(let t of document.querySelectorAll", start_settings)
before = bundle[:start_settings]
prefs = bundle[start_settings:end_settings]
after = bundle[end_settings:]
prefs = replace(prefs, 'function wct({goHome:t})', 'function wct({goHome:t,view,restore})')
prefs = replace(prefs, 'function m(){if(!n.open){a={...i};for(let g of s)u(g,i[g]);o=Hs(n,"preferences"),n.showModal()}}', '''let priorView;
let priorTrigger;
let priorScrollTop = 0;
const homeWorkspace = e("home-workspace");
const homeContent = homeWorkspace.querySelector(".home-content");
const optionButton = e("toolkit-options");
const homeOptionButton = e("home-settings-open");
function closeSettings(refocus = true, returnToPrevious = true) {
  if (n.hidden) return;
  n.hidden = true;
  toolkitSettingsNavigation = undefined;
  homeContent.hidden = false;
  homeWorkspace.scrollTop = priorScrollTop;
  toolkitSetSettingsButton(optionButton, false);
  if (!refocus) return;
  if (returnToPrevious && (priorView?.area !== "home" || priorView?.overview)) restore(priorView);
  (priorTrigger?.isConnected && priorTrigger.getClientRects().length ? priorTrigger : optionButton).focus({preventScroll:true});
}
function m() {
  if (!n.hidden) {
    requestSettingsClose();
    return;
  }
  priorView = view();
  priorTrigger = document.activeElement;
  priorScrollTop = homeWorkspace.scrollTop;
  a = {...i};
  for (let g of s) u(g,i[g]);
  n.dispatchEvent(new Event("kulinna:settings-open"));
  homeContent.hidden = true;
  n.hidden = false;
  t();
  if (homeWorkspace.hidden) {
    n.hidden = true;
    homeContent.hidden = false;
    return;
  }
  toolkitSettingsNavigation = (continueNavigation, cancelNavigation) => {
    const leave = () => { closeSettings(false); continueNavigation(); };
    if (requestExit(leave, undefined, cancelNavigation)) return true;
    closeSettings(false);
    return false;
  };
  homeWorkspace.scrollTop = 0;
  toolkitSetSettingsButton(optionButton, true);
  n.dispatchEvent(new Event("kulinna:settings-shown"));
  e("toolkit-preferences-title").focus({preventScroll:true});
}
const dirtySettings = () => s.some(key=>c(key)!==a?.[key]) || Boolean(n.toolkitAppLayoutDraft?.());
const requestExit = toolkitMenuExit({dirty:dirtySettings,save:saveSettings,name:()=>"Einstellungen"});
function requestSettingsClose(leave = () => closeSettings()) {
  if(!requestExit(leave))leave();
}
document.addEventListener("keydown", event => {
  if (n.hidden || event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal")) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  requestSettingsClose();
}, {capture:true});
e("toolkit-settings-back").onclick=()=>requestSettingsClose(()=>closeSettings(true,false));
e("toolkit-settings-close").onclick=()=>requestSettingsClose();''')
prefs = replace(prefs, 'e("toolkit-options").addEventListener("click",m),r.addEventListener',
                'optionButton.addEventListener("click",m);homeOptionButton.addEventListener("click",m),r.addEventListener')
prefs = replace(prefs, 'if(i={...HY,...JSON.parse(localStorage.getItem(zC))},n.open)', 'if(i={...HY,...JSON.parse(localStorage.getItem(zC))},!n.hidden)')
original_submit_start=prefs.index('r.addEventListener("submit",async g=>')
original_submit_end=prefs.index(',p(),e(i.documents===',original_submit_start)
prefs=prefs[:original_submit_start].removesuffix(",")+";"+'''let savingSettings;
function saveSettings() {
  if (savingSettings) return savingSettings;
  if (!r.reportValidity()) return Promise.resolve(false);
  const changed = Object.fromEntries(s.filter(key=>c(key)!==a[key]).map(key=>[key,c(key)]));
  const layout = n.toolkitAppLayoutDraft?.();
  const persist = () => {
    const stored = JSON.parse(localStorage.getItem(zC)) ?? i;
    const updated = {...HY,...stored,...changed};
    if(layout)updated.appBar={layout};
    localStorage.setItem(zC,JSON.stringify(updated));
    i=updated;
  };
  const submit = r.querySelector('[type="submit"]');
  submit.disabled=true;
  savingSettings=(async()=>{
    try {
      if(navigator.locks)await navigator.locks.request(zC,persist);
      else persist();
    } catch {
      e4("Die Einstellungen konnten in diesem Browser nicht gespeichert werden.");
      return false;
    }
    a={...i};
    n.dispatchEvent(new Event("kulinna:settings-saved"));
    p();
    document.dispatchEvent(new CustomEvent("kulinna:status",{detail:"Einstellungen gespeichert."}));
    return true;
  })().finally(()=>{savingSettings=undefined;submit.disabled=false});
  return savingSettings;
}
r.addEventListener("submit",async event=>{
  event.preventDefault();
  if(await saveSettings())closeSettings();
});
e("toolkit-preferences-cancel").addEventListener("click",()=>requestSettingsClose());
e("toolkit-preferences-standards").addEventListener("click",()=>requestSettingsClose(()=>{
  closeSettings(false);
  e("team-standards-open").click();
}));
e("toolkit-preferences-tour").addEventListener("click",()=>requestSettingsClose(()=>{
  closeSettings(false);
  t();
  const tour = e("guided-setup");
  tour.addEventListener("close", () => {
    if (tour.returnValue !== "paused") return;
    m();
    e("toolkit-pref-tab-surface").click();
    e("toolkit-preferences-tour").focus({preventScroll:true});
  }, {once:true});
  tour.returnValue = "";
  tour.dispatchEvent(new Event("kulinna:surface-tour"));
}));'''+prefs[original_submit_end+1:]
bundle = before + prefs + after
patches = os.environ.get("KULINNA_BUILD_PATCHES", "editor overview examples home windows settings update actions view controls duplicate taskbar formats windows-web isolated native latex speech code update-card export receivables license invoice-fonts invoice-write invoice-xrechnung invoice-history reference-search formats-data document-versions history-ui comments present-comments text-pairs documents-workflow file-tracking data status-bar settings-search spelling interface clipboard document-switcher documents-layout editor-ribbon business chart-links comment-review payments preflight fulltext delivery writer-input writer-layout").split()
patch_generations = {
    "settings": "027", "update": "027", "actions": "027", "gallery": "027", "view": "027",
    "controls": "028", "duplicate": "028", "taskbar": "028",
    "formats": "029", "windows-web": "029", "isolated": "029", "latex": "030", "speech": "030",
    "code": "031", "native": "031", "update-card": "031", "export": "031", "receivables": "032", "license": "032",
    "invoice-fonts": "033", "invoice-write": "033", "invoice-xrechnung": "033", "invoice-history": "034", "reference-search": "035", "history-ui": "036", "document-versions": "036",
    "formats-data": "037", "comments": "037", "present-comments": "038", "text-pairs": "038", "documents-workflow": "037", "file-tracking": "037", "data": "038", "settings-search": "039", "status-bar": "039", "spelling": "039",
    "interface": "040", "clipboard": "041", "document-switcher": "042", "documents-layout": "043", "editor-ribbon": "043", "business": "043", "chart-links": "044", "comment-review": "044", "payments": "044", "preflight": "044", "fulltext": "044", "delivery": "044", "writer-input": "046", "writer-layout": "046",
}
patch_generations.update({"sliders":"046", "comment-actions":"046", "present-interface":"046"})
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(("sliders", "comment-actions", "present-interface"))
patch_generations["file-import"] = "050"
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.append("file-import")

release_051_patches = (
    "preview", "session-save", "layer-groups", "present-groups", "file-recovery", "file-object-groups", "data-groups",
)
patch_generations.update(dict.fromkeys(release_051_patches, "051"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_051_patches)

release_052_patches = ("code-controls", "docs-polish", "workspace-finish")
patch_generations.update(dict.fromkeys(release_052_patches, "052"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_052_patches)

patch_generations["find-status"] = "053"
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.append("find-status")

release_054_patches = ("project-files", "project-defaults", "project-hq", "office")
patch_generations.update(dict.fromkeys(release_054_patches, "054"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_054_patches)

release_055_patches = ("original-preview", "app-icons")
patch_generations.update(dict.fromkeys(release_055_patches, "055"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_055_patches)

release_056_patches = ("workspace-details", "pdf-data", "cross-app-copy-links", "design-fragment-links")
patch_generations.update(dict.fromkeys(release_056_patches, "056"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_056_patches)

release_057_patches = ("switch-performance", "web-experience", "code-assets", "pdf-output", "preference-sync")
patch_generations.update(dict.fromkeys(release_057_patches, "057"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_057_patches)

release_058_patches = ("documents", "chrome", "invoice-studio", "3d", "proofing-marks")
patch_generations.update(dict.fromkeys(release_058_patches, "058"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_058_patches)

release_059_patches = ("motion-ui", "data-selection", "selection", "image-provenance")
patch_generations.update(dict.fromkeys(release_059_patches, "059"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_059_patches)

patch_generations["selection-transitions"] = "060"
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.append("selection-transitions")

release_061_patches = ("editor-controls", "editor-appearance", "table-styles")
patch_generations.update(dict.fromkeys(release_061_patches, "061"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_061_patches)

release_062_patches = ("startup-layout", "startup-restore", "startup-assets")
patch_generations.update(dict.fromkeys(release_062_patches, "062"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_062_patches)

release_065_patches = ("save", "drafts", "session", "performance")
patch_generations.update(dict.fromkeys(release_065_patches, "065"))
if "KULINNA_BUILD_PATCHES" not in os.environ:
    patches.extend(release_065_patches)

for module_name in patches:
    generation = patch_generations.get(module_name, "026")
    module_file = root / f"patch-v{generation}-{module_name}.py"
    apply_patch = runpy.run_path(str(module_file))["apply"]
    header, bundle = apply_patch(header, bundle)
if "KULINNA_BUILD_PATCHES" not in os.environ:
    for module_name in ("navigation", "docs", "design", "save", "performance"):
        module_file = root / f"patch-v066-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header, bundle)
    for module_name in ("docs", "tour", "speed"):
        module_file = root / f"patch-v067-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("docs", "nav", "speed", "save", "design", "actions", "tour"):
        module_file = root / f"patch-v068-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ('data', 'links', 'code'):
        module_file = root / f"patch-v069-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ('hub', 'boards', 'notes', 'speed'):
        module_file = root / f"patch-v070-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ('write', 'refs', 'pdf', 'ocr'):
        module_file = root / f"patch-v071-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ('present', 'motion', 'export', 'speed'):
        module_file = root / f"patch-v072-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ('hub', 'flow', 'code', 'invoice'):
        module_file = root / f"patch-v073-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    # Forms and Team stay in source but are not shipped or registered.
    for module_name in ('usability', 'documents', 'quickstart', 'perf'):
        module_file = root / f"patch-v075-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ('fast',):
        module_file = root / f"patch-v076-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("word", "tabs"):
        module_file = root / f"patch-v077-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("restore", "perf"):
        module_file = root / f"patch-v078-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    header, bundle = runpy.run_path(str(root / "patch-v079-code.py"))["apply"](header,bundle)
    for module_name in ("storage","lazy","workers","speed"):
        module_file = root / f"patch-v080-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("icons","design","preview","pdf","save","perf","ui"):
        module_file = root / f"patch-v081-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("docs","pdf","scroll","save","close","modules"):
        module_file = root / f"patch-v082-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    header, bundle = runpy.run_path(str(root / "patch-v083-engines.py"))["apply"](header,bundle)
    header, bundle = runpy.run_path(str(root / "patch-v084-save.py"))["apply"](header,bundle)
    for module_name in ("play","text","presets","docs","sqlite"):
        module_file = root / f"patch-v085-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("core","preview","tables","present","icons","layout","rail","tourpack"):
        module_file = root / f"patch-v086-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("folder","session","audit","perf"):
        module_file = root / f"patch-v087-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    for module_name in ("restore","groups","glass","settings","backup"):
        module_file = root / f"patch-v088-{module_name}.py"
        header, bundle = runpy.run_path(str(module_file))["apply"](header,bundle)
    bundle = bundle.replace("Titel, Text oder #Thema","Titel, Text, #Thema")
    bundle = bundle.replace('td, th { padding: .4rem .6rem;', 'td, th { padding: .4rem;').replace('th,td{padding:.3em .6em}', 'th,td{padding:.3em}')
menu_surfaces = (root / "toolkit-v045-menu-surfaces.css").read_text(encoding="utf-8")
header = replace(header, '</head>', '<style>\n' + menu_surfaces + '</style>\n</head>')
home_visual_anchor = "toolkitHomePopulateFile(G,Y,U,{archive:ne,actions,status:z});"
if "home" in patches:
    patch(home_visual_anchor, home_visual_anchor + "toolkitHomeDocumentVisual(Y,U,ne);")
if "KULINNA_BUILD_PATCHES" not in os.environ:
    header, bundle, tail = runpy.run_path(str(root / "visual" / "integrate.py"))["apply"](header,bundle,tail)
if "KULINNA_BUILD_PATCHES" not in os.environ:
    header, bundle = runpy.run_path(str(root / "patch-v089-search.py"))["apply"](header,bundle)
    for module_name in ("windows", "present", "ui"):
        header, bundle = runpy.run_path(str(root / f"patch-v090-{module_name}.py"))["apply"](header, bundle)
    for module_name in ("ruler", "tabs", "perf", "refs", "docx"):
        header, bundle = runpy.run_path(str(root / f"patch-v091-{module_name}.py"))["apply"](header,bundle)
    bundle += "\n" + (root / "seasonal91.js").read_text() + "\n"
    for module_name in ["render","comments"]:
        header, bundle = runpy.run_path(str(root / f"patch-v092-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["paths","perf","invoice","rows"]:
        header, bundle = runpy.run_path(str(root / f"patch-v093-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["perf","chain","flow"]:
        header, bundle = runpy.run_path(str(root / f"patch-v094-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["ruler","perf","templates"]:
        header, bundle = runpy.run_path(str(root / f"patch-v095-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["preflight","jobs","save","code","transfer"]:
        header, bundle = runpy.run_path(str(root / f"patch-v096-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["pack","tabs","guide"]:
        header, bundle = runpy.run_path(str(root / f"patch-v097-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["perf","switch","studio","editors","home","prefs"]:
        header, bundle = runpy.run_path(str(root / f"patch-v098-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["start", "main", "update"]:
        header, bundle = runpy.run_path(str(root / f"patch-v099-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["speed", "geometry", "round"]:
        header, bundle = runpy.run_path(str(root / f"patch-v100-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["shell","rulers","references","invoice","art"]:
        header, bundle = runpy.run_path(str(root / f"patch-v101-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["host","data","invoice","metrics"]:
        header, bundle = runpy.run_path(str(root / f"patch-v102-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["perf","templates","hand","brand"]:
        patch = runpy.run_path(str(root / f"patch-v103-{module_name}.py"))
        header, bundle = patch["apply"](header,bundle)
        if "apply_tail" in patch:
            tail = patch["apply_tail"](tail)
    for module_name in ["present","icons"]:
        header, bundle = runpy.run_path(str(root / f"patch-v104-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["launcher","invoice","cards","perf"]:
        patch = runpy.run_path(str(root / f"patch-v105-{module_name}.py"))
        header, bundle = patch["apply"](header,bundle)
        if "apply_tail" in patch:
            tail = patch["apply_tail"](tail)
    header, bundle, tail = runpy.run_path(str(root / "patch-v105-icons.py"))["apply"](header,bundle,tail)
    for module_name in ["project","export","code"]:
        header, bundle = runpy.run_path(str(root / f"patch-v106-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["polish","access"]:
        header, bundle = runpy.run_path(str(root / f"patch-v107-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["speed", "pair"]:
        header, bundle = runpy.run_path(str(root / f"patch-v108-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["brand", "write", "launch", "files"]:
        header, bundle = runpy.run_path(str(root / f"patch-v109-{module_name}.py"))["apply"](header,bundle)
    header, bundle = runpy.run_path(str(root / "patch-v110-anchors.py"))["apply"](header,bundle)
    header, bundle = runpy.run_path(str(root / "patch-v110-compare.py"))["apply"](header,bundle)
    for module_name in ["data","invoice","page"]:
        header, bundle = runpy.run_path(str(root / f"patch-v111-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["speed","playback","rehearsal"]:
        header, bundle = runpy.run_path(str(root / f"patch-v112-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["focal","layout","speed"]:
        header, bundle = runpy.run_path(str(root / f"patch-v113-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["links","order","speed"]:
        header, bundle = runpy.run_path(str(root / f"patch-v114-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["copy","archive","speed"]:
        header, bundle = runpy.run_path(str(root / f"patch-v115-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["start","report"]:
        header, bundle = runpy.run_path(str(root / f"patch-v116-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["fast","practice","access"]:
        header, bundle = runpy.run_path(str(root / f"patch-v117-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["history","preview","speed"]:
        header, bundle = runpy.run_path(str(root / f"patch-v118-{module_name}.py"))["apply"](header,bundle)
    tail = runpy.run_path(str(root / "patch-v118-speed.py"))["chrome118"](tail)
    tail = runpy.run_path(str(root / "patch-v118-preview.py"))["apply_tail"](tail)
    for module_name in ["ready","restore"]:
        header, bundle = runpy.run_path(str(root / f"patch-v119-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["visible","drive","select"]:
        header, bundle = runpy.run_path(str(root / f"patch-v120-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["return","layout","excerpt"]:
        header, bundle = runpy.run_path(str(root / f"patch-v121-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["ink","paint","transfer"]:
        header, bundle = runpy.run_path(str(root / f"patch-v122-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["audit","data","compare"]:
        header, bundle = runpy.run_path(str(root / f"patch-v123-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["motion","speed","rehearsal"]:
        header, bundle = runpy.run_path(str(root / f"patch-v124-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["layout","profiles","controls"]:
        header, bundle = runpy.run_path(str(root / f"patch-v125-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["boards","suggest","reading"]:
        header, bundle = runpy.run_path(str(root / f"patch-v126-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["trainer","search"]:
        header, bundle = runpy.run_path(str(root / f"patch-v127-{module_name}.py"))["apply"](header,bundle)
    for module_name in ["numbers", "peek", "switch"]:
        header, bundle = runpy.run_path(str(root / f"patch-v128-{module_name}.py"))["apply"](header,bundle)
    tail = runpy.run_path(str(root / "patch-v128-switch.py"))["apply_tail"](tail)
    header, bundle = runpy.run_path(str(root / "patch-v129-session.py"))["apply"](header,bundle)
    bundle = runpy.run_path(str(root / "patch-update-recheck.py"))["apply"](bundle)
    header, bundle = runpy.run_path(str(root / "patch-settings1291.py"))["apply"](header,bundle)
    header = header.replace("</head>", '<style data-kt-base>' + (root / "chrome129.css").read_text(encoding="utf-8") + "</style></head>", 1)
    for patch in ("patch-ui130.py","patch-tables130.py","patch-merge130.py","patch-v130-word.py"):
        header,bundle = runpy.run_path(str(root / patch))["apply"](header,bundle)
    bundle += "\n;" + (root / "controls130.js").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style data-kt-base>" + (root / "controls130.css").read_text(encoding="utf-8") + "</style></head>", 1)
    for module131 in ("images","drawing","present","move","title"):
        header,bundle = runpy.run_path(str(root / f"patch-{module131}131.py"))["apply"](header,bundle)
html = header + bundle + tail
if "KULINNA_BUILD_PATCHES" not in os.environ:
    html = runpy.run_path(str(root / "patch-v089-performance.py"))["patch"](html)
    html = runpy.run_path(str(root / "patch-v098-prefs.py"))["finalize"](html)
    html = runpy.run_path(str(root / "patch-v101-references.py"))["finalize"](html)
(root / "kulinna-toolkit.html").write_text(html, encoding="utf-8", newline="\n")
if os.environ.get("KULINNA_BUILD_CHECK"):
    (root / "updated-bundle.js").write_text(bundle, encoding="utf-8", newline="\n")
