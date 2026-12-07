"""Mount nested Documents folders on the existing local archive."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f"Documents workflow expected one copy of {old[:120]!r}.")
    return value.replace(old, new, 1)


def apply(header, bundle):
    styles = (ROOT / "toolkit-v037-documents-workflow.css").read_text(encoding="utf-8")
    header = header.replace("</style>", "\n" + styles + "\n</style>", 1)
    code = (ROOT / "toolkit-v037-documents-workflow.js").read_text(encoding="utf-8")
    code += "\n" + (ROOT / "toolkit-v037-documents-publish.js").read_text(encoding="utf-8")
    anchor = 'function ict({go:t,'
    bundle = replace(bundle, anchor, code + "\n" + anchor)
    bundle = replace(bundle, 'm=EG(cs("home-folder-controls"),"home",W,z)', '''m=toolkitInstallDocumentsExplorer(cs("home-folder-controls"),{
      render:H,status:z,clearSearch:()=>{l.value=""},openFile:async record=>A(record.workspace,await y(record),record)
    })''')
    bundle = replace(bundle, 'd.removeAttribute("accept");let b=', '''const publish=toolkitDocumentsControl("Publish als ZIP","package",()=>toolkitOpenDocumentsPublish(m,publish).catch(error=>z(error.message)));
    publish.id="home-publish-zip";
    publish.title="Publish als ZIP";
    publish.setAttribute("aria-haspopup","dialog");
    cs("home-export-directory").parentElement.insertBefore(publish,cs("home-import-file"));
    d.removeAttribute("accept");let b=''')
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
