"""Install approved document artwork and current Toolkit file extensions."""

import base64
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new, expected=1):
    count = source.count(old)
    if count != expected:
        raise ValueError(f"Expected {expected} file format anchors, found {count}: {old[:120]}")
    return source.replace(old, new)


def artwork():
    directory = ROOT / "file-icons"
    formats = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    data = []
    for value in formats:
        content = (directory / f'{value["icon"]}.png').read_bytes()
        if hashlib.sha256(content).hexdigest() != value["sha256"]:
            raise ValueError(f'Document icon differs from the approved artwork: {value["extension"]}')
        data.append({
            **{key: value[key] for key in ("extension", "label", "workspace", "opens", "aliases")},
            "icon": "data:image/png;base64," + base64.b64encode(content).decode("ascii"),
        })
    serialized = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return f"const toolkitFileTypes = {serialized};\n" + (ROOT / "toolkit-file-icons.js").read_text()


def apply(header, bundle):
    header = replace(header, '<span>Name</span><span>Status</span><span>Speicherort</span>', '<span>Name</span><span>Endung</span><span>Status</span><span>Speicherort</span>')
    for old, new in (
        ('accept=".pptx,.kpres,.kulinnaslides"', 'accept=".pptx,.kpresent,.kpres,.kulinnaslides"'),
        ('accept=".pdf,.kulinnapdf,application/pdf"', 'accept=".pdf,.kpdf,.kulinnapdf,application/pdf"'),
        ('accept=".kulinnastandard,.json,application/json"', 'accept=".kstd,.kulinnastandard,.json,application/json"'),
        ('accept=".kmotion,.kulinnamotion,.png,image/png"', 'accept=".kmotion,.kmot,.kulinnamotion,.png,image/png"'),
        ('accept=".kinv-archive"', 'accept=".krech-archive,.kinv-archive"'),
        ('accept=".krech,.kinvoice"', 'accept=".krech,.kinvoice,.krech-archive,.kinv-archive"'),
    ):
        header = replace(header, old, new)
    header = header.replace("</style>", """
.toolkit-file-badge { flex: 0 0 auto; object-fit: contain; vertical-align: middle; }
""" + "</style>", 1)
    definition = 'var va=t=>document.getElementById(t),yct='
    bundle = replace(bundle, definition, artwork() + "\n" + definition)
    edits = (
        ('slides:["kpres","kulinnaslides","pptx"]', 'slides:["kpresent","kpres","kulinnaslides","pptx"]'),
        ('pdf:["pdf","kulinnapdf"]', 'pdf:["pdf","kpdf","kulinnapdf"]'),
        ('text:[...wF.map(t=>t.slice(1)),"kulinnacode"]', 'text:[...wF.map(t=>t.slice(1)),"kcode","kulinnacode"]'),
        ('home:["kdoc"]', 'home:["kdoc","kstd","kulinnastandard"]'),
        ('motion:["kmotion","kulinnamotion"]', 'motion:["kmotion","kmot","kulinnamotion"]'),
        ('yF.krech="invoice";var UY=', 'yF.krech="invoice";toolkitInstallFileOpenAliases();var UY='),
        ('Q9e=t=>One(t)==="kulinnacode"', 'Q9e=t=>["kcode","kulinnacode"].includes(One(t))'),
        (r't.name.replace(/\.kulinnacode$/iu,"")', r't.name.replace(/\.(?:kcode|kulinnacode)$/iu,"")'),
        ('W5.accept=[...wF,".kulinnacode"].join(",")', 'W5.accept=[...wF,".kcode",".kulinnacode"].join(",")'),
        ('r=t?"zip":"kulinnacode"', 'r=t?"zip":"kcode"'),
        ('formats:{kpres:{', 'formats:{kpresent:{'),
        ('s.format==="kpres"', 's.format==="kpresent"'),
        ('slides:"kpres"', 'slides:"kpresent"'),
        ('title + ".kpres", {type:', 'title + ".kpresent", {type:'),
        (r'/\.(pdf|kulinnapdf)$/iu', r'/\.(pdf|kpdf|kulinnapdf)$/iu'),
        (r'/\.kulinnapdf$/iu.test(t.name)', r'/\.(?:kpdf|kulinnapdf)$/iu.test(t.name)'),
        ('+".kulinnapdf",{type:', '+".kpdf",{type:'),
        ('formats:{kulinnapdf:{', 'formats:{kpdf:{'),
        ('r.format==="kulinnapdf"', 'r.format==="kpdf"'),
        ('U.name+" "+U.revision,"kulinnastandard","application/json"', 'U.name+" "+U.revision,"kstd","application/json"'),
        ('function Bnt(){return wi.map(t=>({id:t.id,title:t.name,dirty:t.dirty,',
         'function Bnt(){return wi.map(t=>({id:t.id,title:t.name,filename:yK(t),dirty:t.dirty,'),
        ('return{id:r.id,workspace:e,title:r.title,active:r.active!==!1,dirty:!!r.dirty,owner:nb,',
         'return{id:r.id,workspace:e,title:r.title,filename:r.filename,active:r.active!==!1,dirty:!!r.dirty,owner:nb,'),
        ('function wrn(){return gm.map(t=>({id:t.id,title:t.project.title,dirty:DY(t),',
         'function wrn(){return gm.map(t=>({id:t.id,title:t.project.title,filename:t.sourceFilename??t.file?.name,dirty:DY(t),'),
        ('_n(e)?.attachment&&(r.project.sourceId=e),BY(r);',
         '_n(e)?.attachment&&(r.project.sourceId=e),BY({...r,sourceFilename:t.name});'),
        ('return e&&{file:e.file,project:structuredClone(e.project),page:e.page,zoom:e.zoom}',
         'return e&&{file:e.file,sourceFilename:e.sourceFilename,project:structuredClone(e.project),page:e.page,zoom:e.zoom}'),
        ('return BY({file:t.file,project:structuredClone(t.project),dimensions:[]}',
         'return BY({file:t.file,sourceFilename:t.sourceFilename,project:structuredClone(t.project),dimensions:[]}'),
        ('r.format==="kpdf"&&(t.saved=e),yv()',
         'r.format==="kpdf"&&(t.saved=e,t.sourceFilename=r.filename),yv()'),
        ('columnHead.children[3].textContent=h==="recent"', 'columnHead.children[4].textContent=h==="recent"'),
        ('installToolkitOverviewScenes();', 'installToolkitDocumentRowPreviews();installToolkitOverviewScenes();'),
        ('function fileRow(L,V,Q,X){return toolkitWorkspaceFileRow(M(L,"",Q,X),V)}',
         '''function fileRow(L,V,Q,X,file) {
  const row=toolkitWorkspaceFileRow(M(L,"",Q,X),V);
  toolkitOverviewDocumentVisual(row,{workspace:d,...file});
  return row;
}'''),
        ('"file-text",()=>Fm(_,t,n));', '"file-text",()=>Fm(_,t,n),{..._,filename:_.filename??location?.filename});'),
        ('fileRow(_.title,sessionMetadata(_),"history",()=>P(_))',
         'fileRow(_.title,sessionMetadata(_),"history",()=>P(_),{..._,snapshotId:_.id})'),
        ('fileRow(_.title,archiveMetadata(_),"archive",()=>T(_))',
         'fileRow(_.title,archiveMetadata(_),"archive",()=>T(_),_)'),
        ('fileRow(J.title,sessionMetadata(J),"history",()=>P(J))',
         'fileRow(J.title,sessionMetadata(J),"history",()=>P(J),{...J,snapshotId:J.id})'),
        ('fileRow(J.title,archiveMetadata(J),"file-text",()=>T(J))',
         'fileRow(J.title,archiveMetadata(J),"file-text",()=>T(J),J)'),
        ('let p=await f.getFile();if(h.workspace==="home"||h.workspace==="references"){',
         '''let p=await f.getFile();
    if (h.workspace === "home" && h.preview === true && toolkitFileFormat(p)?.opens === false) {
      r("home",{focus:false});
      await toolkitPreview({workspace:"external", filename:p.name, title:p.name, blob:p});
      return;
    }
    if(h.workspace==="home"||h.workspace==="references"){'''),
        ('async function Q(q){try{for(let ne of q.filter(re=>',
         'async function Q(q){try{for(const file of q.filter(file => toolkitFileFormat(file)?.extension === "kstd")) await toolkitOpenStandardFile(file);for(let ne of q.filter(re=>'),
        ('else if(t==="home")await nE(e,Ls),us(t),',
         'else if(t==="home"&&toolkitFileFormat(e)?.extension==="kstd")await toolkitOpenStandardFile(e);else if(t==="home")await nE(e,Ls),us(t),'),
    )
    for old, new in edits:
        bundle = replace(bundle, old, new)
    bundle = replace(bundle, '+".kpres",{type:', '+".kpresent",{type:', expected=2)

    start = 'let R=n.querySelector("[type=file]");p("import").addEventListener("click",()=>R.click()),R.addEventListener("change",async()=>{let U=R.files[0];if(R.value="",!!U)try{'
    end = '}),r.addEventListener("submit",U=>{if(U.preventDefault(),y)'
    bundle = replace(bundle, start, '''let R=n.querySelector("[type=file]");
async function importProfile(U) {
  try {
''')
    bundle = replace(bundle, end, '''
}
toolkitOpenStandardFile = async U => {
  if (!n.open) t.click();
  await importProfile(U);
};
p("import").addEventListener("click", () => R.click());
R.addEventListener("change", () => {
  const U = R.files[0];
  R.value = "";
  if (U) importProfile(U);
});
r.addEventListener("submit",U=>{if(U.preventDefault(),y)''')
    return header, bundle
