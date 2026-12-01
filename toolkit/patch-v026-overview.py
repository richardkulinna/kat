from pathlib import Path


def apply(header, bundle):
    """Update the app overview markup and adapt the existing document library."""
    root = Path(__file__).parent

    def replace_one(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f"Expected one overview integration anchor: {old[:120]}")
        return source.replace(old, new, 1)

    styles = ("toolkit-v026-overview.css", "toolkit-v027-template-previews.css")
    scripts = ("toolkit-v026-overview.js", "toolkit-v027-template-previews.js")
    header = replace_one(header, '</style>', '\n'.join((root / file).read_text() for file in styles) + '</style>')
    bundle = replace_one(bundle, 'var va=t=>document.getElementById(t),yct=',
        '\n'.join((root / file).read_text() for file in scripts) + '\nvar va=t=>document.getElementById(t),yct=')

    base = header.index('<section id="app-overview"')
    end = header.index('<dialog id="template-library"', base)
    overview = header[base:end]
    overview = replace_one(overview, 'data-ui-icon="plus">Neu erstellen</button>', 'data-ui-icon="plus">Leeres Dokument</button>')
    overview = replace_one(overview,
        '<button type="button" id="overview-editor" data-ui-icon="arrow-up-right">Zum Editor</button>',
        '<button type="button" id="overview-template-toggle" data-ui-icon="layout-template" popovertarget="overview-template-popover" aria-expanded="false" aria-controls="overview-template-popover">Vorlage nutzen</button>')
    overview = replace_one(overview, '<ul id="overview-list"></ul>',
        '<div id="overview-file-head" class="toolkit-work-file-head" hidden aria-hidden="true"><span>Name</span><span>Status</span><span>Speicherort</span><span>Letzter Zugriff</span><span>Größe</span></div>\n        <div class="overview-work-scroll" tabindex="0" aria-label="Dokumentliste"><ul id="overview-list"></ul></div>')
    overview = replace_one(overview, '<h2>Meine Arbeit</h2>',
        '''<div class="toolkit-overview-work-header">
          <h2>Meine Arbeit</h2>
          <label for="overview-document-search">Dokumentname</label>
          <input id="overview-document-search" type="search" placeholder="Dokument suchen" aria-controls="overview-list">
        </div>''')
    aside = overview.index('      <aside class="overview-templates"')
    aside_end = overview.index('</aside>', aside) + len('</aside>')
    overview = overview[:aside] + overview[aside_end:]
    feature_head = overview.index('      <header><h2 id="overview-features-title"')
    feature_head_end = overview.index('</header>', feature_head) + len('</header>')
    overview = overview[:feature_head] + '      <h2 id="overview-features-title">Funktionen entdecken</h2>' + overview[feature_head_end:]
    overview += '''<div id="overview-template-popover" popover="auto" aria-label="Vorlagen">
  <div id="overview-template-preview" aria-hidden="true" inert hidden>
    <h3></h3>
    <div class="toolkit-preview-media"></div>
  </div>
  <div id="overview-template-menu">
    <ul id="overview-template-options"></ul>
    <div id="overview-template-custom">
      <strong>Eigene Vorlagen</strong>
      <ul id="overview-saved-templates"></ul>
    </div>
    <button type="button" id="overview-template-browse" data-ui-icon="layout-grid">Alle Vorlagen</button>
  </div>
</div>

'''
    header = header[:base] + overview + header[end:]

    start = header.index('<section id="invoice-workspace"')
    end = header.index('<div id="toolkit-feedback"', start)
    invoice = header[start:end]
    invoice = replace_one(invoice, '<div class="toolkit-inline-actions">', '<div class="toolkit-inline-actions toolkit-invoice-overview-actions">')
    invoice = replace_one(invoice, 'data-ui-icon="plus">Neue Rechnung</button>',
        '''data-ui-icon="plus" class="overview-primary">Leeres Dokument</button>
          <button type="button" id="invoice-open" data-ui-icon="folder-open">Datei öffnen</button>
          <button type="button" id="invoice-template-toggle" data-ui-icon="layout-template" popovertarget="overview-template-popover" aria-expanded="false" aria-controls="overview-template-popover">Vorlage nutzen</button>
          <input type="file" id="invoice-open-file" accept=".krech,.kinvoice" hidden>''')
    for identifier, details in (("invoice-backup","archive"),("invoice-restore","rotate-ccw")):
        old_start = invoice.index(f'          <button type="button" id="{identifier}"')
        old_end = invoice.index('</button>', old_start) + len('</button>')
        invoice = invoice[:old_start] + invoice[old_end + 1:]
    tools = '''<div class="toolkit-invoice-library-header">
          <h2 id="invoice-list-heading">Meine Arbeit</h2>
          <div class="toolkit-inline-actions">
            <button type="button" id="invoice-backup" data-ui-icon="archive">Archiv sichern</button>
            <button type="button" id="invoice-restore" data-ui-icon="rotate-ccw">Archiv laden</button>
          </div>
        </div>'''
    invoice = replace_one(invoice, '<h2 id="invoice-list-heading">Ausgangsrechnungen</h2>', tools)
    invoice = replace_one(invoice,
        '<p>Rechnungen und Zahlungsnachweise werden in diesem Browser gespeichert. Ausgegeben wird eine PDF-Rechnung.</p>', "")
    invoice = replace_one(invoice, '<ul class="home-document-list" id="invoice-list"></ul>',
        '<div class="overview-work-scroll" tabindex="0" aria-label="Rechnungsliste"><ul class="home-document-list" id="invoice-list"></ul></div>')
    invoice = replace_one(invoice, '<section id="invoice-editor"',
        '''<section id="invoice-overview-features" aria-labelledby="invoice-overview-features-title">
        <h2 id="invoice-overview-features-title">Funktionen entdecken</h2>
        <div class="overview-feature-rail"></div>
      </section>
      <section id="invoice-editor"''')
    header = header[:start] + invoice + header[end:]

    bundle = replace_one(bundle, 'k=wet(Vo("overview-features"),a)', 'k=area=>toolkitExampleCards(area,Vo("overview-features"),{command:a})')
    start = bundle.index('Vo("overview-new").lastChild.textContent=')
    end = bundle.index('c.accept=Vo(Pet[L])', start)
    bundle = bundle[:start] + bundle[end:]
    bundle = replace_one(bundle, 'Vo("overview-editor").onclick=()=>r(d),', '')
    start = bundle.index('Vo("overview-template").onclick=v(async()=>')
    end = bundle.index('Vo("overview-checkpoint").onclick=', start)
    bundle = bundle[:start] + bundle[end:]
    bundle = replace_one(bundle,
        'va("overview-featured-template").onclick=t=>VY(Q0.area,t.currentTarget.dataset.previewId);va("overview-gallery").onclick=()=>VY(Q0.area);',
        '')
    bundle = replace_one(bundle,
        'function H(L){if(toolkitGuardWorkspaceChange(()=>H(L)))return;d=L,h="recent",',
        'function H(L){if(L==="references"){r(L);return}if(toolkitGuardWorkspaceChange(()=>H(L)))return;d=L,h="recent",')
    bundle = replace_one(bundle,
        'e==="home"||e==="invoice"?wm(e):Q0.show(e)',
        'e==="home"||e==="invoice"||e==="references"?wm(e):Q0.show(e)')
    bundle = replace_one(bundle,
        'function Iqe({catalog:t,openTemplate:e}){let n=',
        'function Iqe({catalog:t,openTemplate:e}){t={...t,references:{...t.references,name:"Quellenimporte"}};let n=')
    bundle = replace_one(bundle, r'r.append("Aus Vorlage\u2026"),r.onclick=()=>VY(t)',
        r'r.append(t==="references"?"Quellenimporte\u2026":"Aus Vorlage\u2026"),r.onclick=()=>VY(t)')
    bundle = replace_one(bundle, 'let le=PV[I+"/"+L.id];if(le){let ne=document.createElement("img");ne.alt="",ne.loading="lazy",ne.src=le,Q.append(ne)}',
        'x.add(toolkitGalleryPreview(Q,I,L,k.signal));')
    bundle = replace_one(bundle,
        'I==="motion"&&x.add(Qje(Q,()=>L.project(null),k.signal)),Q.onclick',
        'Q.onclick')
    bundle = replace_one(bundle, 's("standard-note").textContent=P.standardNote||',
        's("standard-note").textContent=M==="references"?"Dieses Paket importiert bibliografische Datensätze. Der Zitierstil im Zieldokument bestimmt die Darstellung.":P.standardNote||')
    bundle = replace_one(bundle,
        'y=()=>p.filter(L=>L.workspace===d&&L.blob instanceof Blob),A="";',
        'y=()=>p.filter(L=>L.workspace===d&&L.blob instanceof Blob),A="",locations=new Map();')
    bundle = replace_one(bundle, 'q.append(_),q}));let le=[];',
        'q.append(_),toolkitRememberSavedTemplate(q.firstElementChild,J),q}));let le=[];')
    bundle = replace_one(bundle,
        'async function P(L){await Tet(L.id)',
        '''function fileRow(L,V,Q,X){return toolkitWorkspaceFileRow(M(L,"",Q,X),V)}
function archiveMetadata(record){return {status:"Abgelegt",location:p.find(item=>item.kind==="folder"&&item.id===record.folder)?.name??"Lokale Ablage",date:record.modified,dateLabel:"Geändert",bytes:record.blob?.size}}
function sessionMetadata(record){return {status:I(record)+(record.dirty?", geändert":""),location:"Arbeitsstände",date:record.updated,dateLabel:"Gesichert"}}
async function P(L){await Tet(L.id)''')
    bundle = replace_one(bundle, 'let le=[];if(h==="recent"){le=Q.map(',
        'const recentDates=new Map(vr("overview.recents",[]));let le=[];if(h==="recent"){le=Q.map(')
    bundle = replace_one(bundle,
        r'let ne=M(_.title,_.dirty?"Ge\xF6ffnet \xB7 Ge\xE4ndert":"Ge\xF6ffnet","file-text",()=>Fm(_,t,n));',
        '''const location=locations.get(_.documentKey);
let ne=fileRow(_.title,{status:_.dirty?"Ungespeichert":"Geöffnet",location:location?.path??(location?.nativeFileId?"Lokale Datei":_.nativeWindow?"Anderes Fenster":"Arbeitsbereich"),date:recentDates.get(d+":"+_.id),dateLabel:"Letzter Zugriff"},"file-text",()=>Fm(_,t,n));''')
    bundle = replace_one(bundle,
        r'M(_.title,I(_)+" \xB7 "+IG.format(_.updated),"history",()=>P(_))',
        'fileRow(_.title,sessionMetadata(_),"history",()=>P(_))')
    bundle = replace_one(bundle,
        r'M(_.title,"Ablage \xB7 "+IG.format(_.modified),"archive",()=>T(_))',
        'fileRow(_.title,archiveMetadata(_),"archive",()=>T(_))')
    bundle = replace_one(bundle,
        r'M(J.title,I(J)+" \xB7 "+IG.format(J.updated)+(J.dirty?" \xB7 Mit \xC4nderungen":""),"history",()=>P(J))',
        'fileRow(J.title,sessionMetadata(J),"history",()=>P(J))')
    bundle = replace_one(bundle,
        r'let q=p.find(ne=>ne.kind==="folder"&&ne.id===J.folder)?.name??"Ohne Ordner",_=M(J.title,q+" \xB7 "+IG.format(J.modified),"file-text",()=>T(J));',
        'let _=fileRow(J.title,archiveMetadata(J),"file-text",()=>T(J));')
    bundle = replace_one(bundle, 'if(!le.length){let J=fk("li");J.className="overview-empty"',
        '''const query=Vo("overview-document-search").value.trim().toLocaleLowerCase("de");
if(query)le=le.filter(row=>row.querySelector(".toolkit-work-file-name")?.textContent.toLocaleLowerCase("de").includes(query));
const columnHead=Vo("overview-file-head");
columnHead.hidden=!le.length;
columnHead.children[3].textContent=h==="recent"?"Datum":h==="sessions"?"Gesichert":"Geändert";
if(!le.length){let J=fk("li");J.className="overview-empty"''')
    bundle = replace_one(bundle, 'let q=h==="recent"?["Noch keine zuletzt verwendeten Dateien",',
        'let q=query?["Keine passenden Dokumente","Suche nach einem anderen Dokumentnamen."]:h==="recent"?["Noch keine zuletzt verwendeten Dateien",')
    bundle = replace_one(bundle, 'return u.forEach(L=>L.onclick=()=>{h=L.dataset.libraryView,b(""),B()}),',
        'return Vo("overview-document-search").addEventListener("input",B),u.forEach(L=>L.onclick=()=>{h=L.dataset.libraryView,b(""),B()}),')
    bundle = replace_one(bundle,
        'let L=++f,V=d,[Q,X]=await Promise.allSettled([Br("documents"),Eet(V)]);L!==f||V!==d||(p=Q.value??[],',
        '''let L=++f,V=d,[Q,X,stored]=await Promise.allSettled([Br("documents"),Eet(V),
  Promise.all(j().filter(record=>!record.nativeWindow).map(async record=>[record.documentKey, await Br("fileLocations",toolkitDocumentKey(V,record.id)).catch(()=>null)]))]);
L!==f||V!==d||(locations=new Map(stored.value??[]),p=Q.value??[],''')
    bundle = replace_one(bundle, 's.hidden=!1,document.body.dataset.overview=L;',
        's.hidden=!1,locations=new Map(),Vo("overview-document-search").value="",document.body.dataset.overview=L;')
    bundle = replace_one(bundle, 'installToolkitOverviewScenes();', 'installToolkitOverviewScenes();installToolkitWorkspaceOverview((area,id)=>VY(area,id));')
    return header, bundle
