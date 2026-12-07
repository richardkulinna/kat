"""Mount nested Documents folders on the existing local archive."""

from pathlib import Path
import re


ROOT = Path(__file__).parent


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f"Documents workflow expected one copy of {old[:120]!r}.")
    return value.replace(old, new, 1)


def apply(header, bundle):
    header = replace(header, '<aside class="home-tools" aria-labelledby="home-tools-title">',
                     '<aside class="toolkit-documents-explorer-pane" aria-labelledby="home-tools-title">')
    header = replace(header, '<h2 id="home-tools-title">Arbeitsbereiche</h2>', '''<h2 id="home-tools-title">Explorer</h2>
          <div id="home-documents-explorer-actions" class="toolkit-documents-explorer-actions"></div>''')
    header = replace(header, '<div id="home-tool-list"></div>', '''<nav id="home-documents-explorer" aria-label="Interner Datei-Explorer">
          <p class="toolkit-documents-tree-empty">Lege einen Ordner an oder füge Dateien hinzu.</p>
        </nav>''')
    header = replace(header, 'id="home-settings-open" class="toolkit-icon-only"', 'id="home-settings-open" class="toolkit-icon-only" hidden')
    header = replace(header, '<button type="button" id="home-export-directory" data-ui-icon="archive">Verzeichnis sichern</button>', '')
    header = replace(header, '<button type="button" id="toolkit-export-history" data-ui-icon="history" aria-haspopup="dialog">Exportverlauf</button>',
                     '<button type="button" id="home-publish-zip" data-ui-icon="package" aria-haspopup="dialog" aria-label="ZIP-Export" title="ZIP-Export">ZIP-Export</button>')
    header = replace(header, '>Lokal abgelegt <span class="home-tab-count"', '>Lokal <span class="home-tab-count"')
    header = replace(header, '<select id="home-format" aria-label="Nach Arbeitsbereich filtern">\n            <option value="">Alle Arbeitsbereiche</option>',
                     '<select id="home-format" aria-label="Nach App filtern">\n            <option value="">Alle Apps</option>')
    header = replace(header, '          <button type="button" role="tab" id="home-tab-trash"', '''          <button type="button" role="tab" id="toolkit-export-history" aria-controls="toolkit-export-history-pane" aria-selected="false" tabindex="-1">Exportverlauf</button>
          <button type="button" role="tab" id="home-tab-trash"''')
    header = replace(header, '        <div id="home-trash-pane"', '''        <div id="toolkit-export-history-pane" role="tabpanel" aria-labelledby="toolkit-export-history" hidden>
          <p class="home-list-empty">Noch keine Dateien exportiert.</p>
          <ul class="home-document-list" aria-label="Exportierte Dateien"></ul>
        </div>
        <div id="home-trash-pane"''')
    header, count = re.subn(r'  <dialog id="toolkit-export-history-dialog"[^>]*>.*?</dialog>\n', '', header, flags=re.DOTALL)
    if count != 1:
        raise ValueError('Documents export history dialog anchor differs.')
    styles = (ROOT / "toolkit-v037-documents-workflow.css").read_text(encoding="utf-8")
    header = header.replace("</style>", "\n" + styles + "\n</style>", 1)
    code = (ROOT / "toolkit-v037-documents-workflow.js").read_text(encoding="utf-8")
    code += "\n" + (ROOT / "toolkit-v037-documents-publish.js").read_text(encoding="utf-8")
    anchor = 'function ict({go:t,'
    bundle = replace(bundle, anchor, code + "\n" + anchor)
    bundle = replace(bundle, 'm=EG(cs("home-folder-controls"),"home",W,z)', '''m=toolkitInstallDocumentsExplorer(cs("home-folder-controls"),{
      render:H,status:z,clearSearch:()=>{l.value="";c.value=""},activateLocal:()=>cs("home-tab-library").click(),
      openFile:async record=>A(record.workspace,await y(record),record)
    })''')
    start = bundle.index('d.removeAttribute("accept");let b=new Map,v=vr("home.expanded-areas"')
    end = bundle.index('yd(cs("home-library-tabs"));', start)
    bundle = bundle[:start] + '''const zip=cs("home-publish-zip");
    zip.addEventListener("click",()=>toolkitOpenDocumentsZip(m,zip).catch(error=>z(error.message)));
    d.removeAttribute("accept");
    for (const [area,workspace] of Object.entries(i)) {
      if (!r[area]) continue;
      const card=Po("button","","home-create-card");
      card.type="button";
      card.dataset.homeCreate=area;
      const label=Po("span");
      label.append(Po("strong",workspace.newLabel),Po("small",workspace.name));
      card.append(kv(workspace.icon,"home-create-icon"),label);
      cs("home-create-grid").append(card);
      c.add(new Option(workspace.name,area));
    }
    ''' + bundle[end:]
    start = bundle.index('let P;function I(q){let _=fa()', start)
    end = bundle.index('let B=()=>s.hidden?I(sp(r)):H();', start)
    bundle = bundle[:start] + '''function I(documents){
      for (const [area,workspace] of Object.entries(i)) {
        const app=document.querySelector('.workspace-switch [data-workspace="'+area+'"]');
        if (!app) continue;
        const references=area==="references";
        const count=references?fa().length:documents.filter(item=>item.workspace===area).length;
        const note=count+" "+(references?(count===1?"Quelle":"Quellen"):(count===1?"geöffnetes Dokument":"geöffnete Dokumente"));
        app.setAttribute("aria-description",note);
        app.title=workspace.name+" · "+note;
      }
    }
    ''' + bundle[end:]
    bundle, count = re.subn(r'\),cs\("home-export-directory"\)\.onclick=async\(\)=>\{.{1,430}?(?=async function Q\(q\))',
                            ');', bundle)
    if count != 1:
        raise ValueError('Documents archive backup anchor differs.')
    bundle = replace(bundle, 'function z(q){u.hidden=!q,u.textContent=q}', '''function z(q){
      u.hidden=!q;
      u.classList.toggle("toolkit-documents-count-feedback",/^\\d+\\s+Eintr(?:ag|äge)\\b/u.test(q));
      u.textContent=q;
    }''')
    bundle = replace(bundle, 'm.update(_),p=toolkitHomeArchiveRecords(_,r)', 'p=toolkitHomeArchiveRecords(_,r),m.update(_,p)')
    bundle = replace(bundle, 'N(MG(p,m.folder,m.sort))', 'N(m.records(p,l.value))')
    bundle = replace(bundle, 'p.length?"Keine passenden Dateikopien":"Deine lokale Ablage ist leer"',
                     'm.folder?"Keine Dateien in diesem Ordner":"Keine Dateien auf dieser Ebene"')
    bundle = replace(bundle, 'folder:m.folder==="-"?"":m.folder', 'folder:m.folder')
    bundle = replace(bundle, 'id:o,kind:a,name:s,position:l,title:c,workspace:u,filename:d,blob:h,modified:f,folder:p,template:m',
                     'id:o,kind:a,name:s,position:l,title:c,workspace:u,filename:d,blob:h,modified:f,folder:p,template:m,parent,project,related')
    bundle = replace(bundle, 'if(a==="folder")return{id:o,kind:a,name:s,position:l};',
                     'if(a==="folder")return{id:o,kind:a,name:s,position:l,parent,project};')
    bundle = replace(bundle, 'modified:f,folder:p,template:m,type:h.type,size:h.size',
                     'modified:f,folder:p,template:m,related,type:h.type,size:h.size')
    bundle = replace(bundle, 'if(c.kind==="folder"&&typeof c.name=="string")d={id:u,kind:"folder",name:c.name,position:Number(c.position)||0};',
                     '''if(c.kind==="folder"&&typeof c.name==="string"){
      if(c.parent&&!s.has(c.parent))throw n();
      d={id:u,kind:"folder",name:c.name,position:Number(c.position)||0,parent:a.get(c.parent)||"",project:c.project===true};
    }''')
    bundle = replace(bundle, 'template:!!c.template,blob:t.slice',
                     'template:!!c.template,...Array.isArray(c.related)&&{related:[...new Set(c.related.filter(id=>!s.has(id)&&a.has(id)&&id!==c.id).map(id=>a.get(id)))]},blob:t.slice')
    bundle = replace(bundle, 'if(i!==t.size)throw n();return await dr(l),l.length',
                     '''if(i!==t.size)throw n();
    const folders=toolkitDocumentsFolders(l.map(entry=>entry.value));
    if(l.some(({value})=>value.kind==="folder"&&value.parent!==folders.get(value.id)?.parent))throw n();
    return await dr(l),l.length''')
    return header, bundle
