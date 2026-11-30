import hashlib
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
version = "0.22.0"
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
header = replace(header, '</style>', (root / "toolkit-extension.css").read_text() + '</style>')
header = replace(header, '      <span class="workspace-divider" aria-hidden="true"></span>\n      <button type="button" data-workspace="pdf"', '      <button type="button" data-workspace="pdf"')
header = replace(header, 'data-workspace="references" aria-pressed="false">References</button>', '''data-workspace="references" aria-pressed="false">References</button>
      <button type="button" data-workspace="invoice" aria-pressed="false" hidden>Rechnungen</button>''')
header = replace(header, 'id="toolkit-options" data-ui-icon="settings" title="Einstellungen" aria-label="Einstellungen" aria-haspopup="dialog"', 'id="toolkit-options" data-ui-icon="settings" title="Einstellungen" aria-label="Einstellungen" aria-controls="toolkit-preferences"')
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
        <button id="toolkit-settings-back" type="button" data-ui-icon="chevron-left">Documents</button>
        <h1 id="toolkit-preferences-title" tabindex="-1">Einstellungen</h1>
      </header>''')
settings = replace(settings, '        <legend>Dokumente</legend>', '''        <legend>App-Leiste</legend>
        <p>Wähle die angepinnten Apps und ändere ihre Reihenfolge. Documents bleibt als Einstieg sichtbar.</p>
        <ul id="toolkit-app-rows" aria-label="Apps anpinnen und sortieren"></ul>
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
          <button type="button" id="invoice-backup" data-ui-icon="archive">Rechnungsarchiv sichern</button>
          <button type="button" id="invoice-restore" data-ui-icon="rotate-ccw">Rechnungsarchiv wiederherstellen</button>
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

extension = "\n" + (root / "toolkit-extension.js").read_text() + "\n" + (root / "toolkit-invoice.js").read_text() + "\n"
patch("var va=t=>document.getElementById(t),yct=", extension + "var va=t=>document.getElementById(t),yct=")
patch('yct=[...document.querySelectorAll("[data-workspace]")],Ls={writer:', 'yct=[...document.querySelectorAll("[data-workspace]")],Ls={invoice:createToolkitInvoiceApp(),writer:')
patch('for(let[t,e]of Object.entries(Ls))e.icon=Yv[t];', 'Yv.invoice="receipt-text";Urn.invoice=[["#invoice-new","rechnung entwerfen"],["#invoice-backup","rechnungsarchiv sicherung"]];for(let[t,e]of Object.entries(Ls))e.icon=Yv[t];')
patch('Q0.show(e)});document.addEventListener("keydown"', 'e==="invoice"?wm(e):Q0.show(e)});document.addEventListener("keydown"')
patch('var UY=Object.fromEntries', 'yF.kinvoice="invoice";var UY=Object.fromEntries')
patch('showOverview:t=>t==="references"?wm(t):Q0.show(t),goToLocalDocument:us,apps:Ls,catalog:_Y,create:AL', '''showOverview:t=>["references","invoice"].includes(t)?wm(t):Q0.show(t),goToLocalDocument:us,apps:Ls,catalog:{..._Y,invoice:{name:"Rechnungen",icon:"receipt-text",newLabel:"Rechnung",description:"Rechnungen und Zahlungseingänge"}},create:AL''')
patch('Q0=Det({apps:Ls,catalog:_Y', 'toolkitAfterClosing=installToolkitNavigation(Ls,us,()=>_u);Q0=Det({apps:Ls,catalog:_Y')
patch('V.focus({preventScroll:!0})}return u.forEach', 'V.focus({preventScroll:!0}),document.dispatchEvent(new Event("kulinna:overview"))}return u.forEach')
patch('function AL(t){Object.hasOwn(Ls,t)&&(us(t,{focus:!1}),t==="pdf"?va("pdf-new").click():Ls[t].create())}', '''async function AL(t){
  const app = Ls[t];
  if (!app) return;
  const existing = new Set(app.documents().map(document => document.id));
  us(t, {focus: false});
  try {
    if (t === "pdf") await Qke.createBlank();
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
document.addEventListener("kulinna:archive-changed", trash);
window.addEventListener("focus", trash);
trash();
c.add(new Option("Externe Dateien","external"));
let x=''')
patch('async function A(q,_,ne){let re=r[q];if(!re)return;', '''async function A(q,_,ne){let re=r[q];if(q==="external"){await toolkitPreview(ne);return}if(!re)return;''')
patch('if(ne.id&&ne.path){let we=re.documents().find(U=>U.active),R=ne.nativeFileId??ne.id;', '''const opened = re.documents().find(item=>item.active);
if(ne.id && ne.blob instanceof Blob && opened && !ne.documentId) {
  await dr([{table:"documents",key:ne.id,value:{...ne,documentId:opened.id}}]);
  await le();
}
if(ne.id&&ne.path){let we=re.documents().find(U=>U.active),R=ne.nativeFileId??ne.id;''')
patch('bet({catalog:i,showOverview:e});let S=', 'bet({catalog:Object.fromEntries(Object.entries(i).filter(([id])=>id!=="invoice")),showOverview:e});let S=')
patch('let $=r[U.workspace],G=Po("li","","home-document")', 'let $=r[U.workspace]??{name:"Externe Datei",icon:"file"},G=Po("li","","home-document")')
patch('await dr([{table:"documents",key:U.id}]),await le(),z("Dateikopie entfernt.")', 'await toolkitMoveToTrash(U),await le(),z("Dateikopie in den Papierkorb verschoben.")')
patch('if(!de)return;await V([{file:de,workspace:U.workspace}])', 'if(!de){z("Dieses Dokument ist bereits im Rechnungsarchiv abgelegt.");return}await V([{file:de,workspace:U.workspace}])')
patch('G.append(fe,de)}return G.append(pe)', 'G.append(fe,de,Frn("eye","Vorschau · "+U.title,()=>toolkitPreview(U)))}return G.append(pe)')
patch('title:ne.name.replace(qrn,""),folder:m.folder', 'title:re==="external"?ne.name:ne.name.replace(qrn,""),folder:m.folder')
patch('for(let ne of q.filter(re=>p2(re.name)==="references")){let{importFiles:re}=await Promise.resolve().then(()=>(zZ(),Eye));t("references"),await re([ne])}', '')
patch('if(q=q.filter(ne=>!["references","home"].includes(p2(ne.name))),!q.length)return;let _=q.map(ne=>({file:ne,workspace:p2(ne.name)})).filter(ne=>Object.hasOwn(r,ne.workspace));', 'if(q=q.filter(ne=>p2(ne.name)!=="home"),!q.length)return;let _=q.map(ne=>({file:ne,workspace:Object.hasOwn(r,p2(ne.name))?p2(ne.name):"external"}));')
patch('Object.hasOwn(r,ne)&&re instanceof Blob).sort', '(ne==="external"||Object.hasOwn(r,ne))&&re instanceof Blob).sort')
patch('if(!Object.hasOwn(e,c.workspace)||typeof c.filename', 'if((c.workspace!=="external"&&!Object.hasOwn(e,c.workspace))||typeof c.filename')
start_settings = bundle.index("function wct({goHome:t})")
end_settings = bundle.index("Hr();for(let t of document.querySelectorAll", start_settings)
before = bundle[:start_settings]
prefs = bundle[start_settings:end_settings]
after = bundle[end_settings:]
prefs = replace(prefs, 'function m(){if(!n.open){a={...i};for(let g of s)u(g,i[g]);o=Hs(n,"preferences"),n.showModal()}}', '''function closeSettings(focus = true){
  if(n.hidden)return;
  n.hidden=true;
  document.querySelector("#home-workspace .home-content").hidden=false;
  if(focus)e("home-settings-open").focus({preventScroll:true});
}
function m(){
  if(!n.hidden)return;
  t();
  a={...i};
  for(let g of s)u(g,i[g]);
  n.dispatchEvent(new Event("kulinna:settings-open"));
  document.querySelector("#home-workspace .home-content").hidden=true;
  n.hidden=false;
  e("toolkit-preferences-title").focus({preventScroll:true});
}
document.addEventListener("kulinna:workspace-changed",()=>closeSettings(false));
document.addEventListener("kulinna:overview",()=>closeSettings(false));
e("toolkit-settings-back").onclick=()=>closeSettings();''')
prefs = replace(prefs, 'if(i={...HY,...JSON.parse(localStorage.getItem(zC))},n.open)', 'if(i={...HY,...JSON.parse(localStorage.getItem(zC))},!n.hidden)')
prefs = replace(prefs, 'o(),n.close();let b=', 'closeSettings();let b=')
prefs = prefs.replace('()=>n.close()', '()=>closeSettings()').replace('n.close(),', 'closeSettings(false),')
bundle = before + prefs + after
(root / "kulinna-toolkit.html").write_text(header + bundle + tail)
if __import__("os").environ.get("KULINNA_BUILD_CHECK"):
    (root / "updated-bundle.js").write_text(bundle)
