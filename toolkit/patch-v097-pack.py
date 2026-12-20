"""Preserve the .kproject container, add relative folders, validation and a review step."""
from pathlib import Path

def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        assert bundle.count(key)==1,key
        bundle=bundle.replace(key,replacement)
    a=bundle.index('  async function exportPackage(project) {')
    b=bundle.index('  function refresh() {',a)
    edit(bundle[a:b],Path(__file__).with_name('project-097.js').read_text())
    edit('const toolkitProjectFiles = (() => {',r'''
async function sums97(parts){
  const sums=[];
  for(const blob of parts){
    const digests=[];
    for(let i=0;i<blob.size;i+=4194304){
      const bytes=await blob.slice(i,i+4194304).arrayBuffer();
      digests.push(await crypto.subtle.digest("SHA-256",bytes));
    }
    const digest=await crypto.subtle.digest("SHA-256",await new Blob(digests).arrayBuffer());
    sums.push(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join(""));
  }
  return sums;
}
const toolkitProjectFiles = (() => {''')
    edit('const manifest = {projectId, metadata, records: records.map', '''if(metadata.paths97)metadata={...metadata,sums97:await sums97(payload)};
    const manifest = {projectId, metadata, records: records.map''')
    edit('removeProject, exportProject, inspectProject, importProject};','''removeProject, exportProject, inspectProject, importProject,
    prepare97:async file=>parseProject(await snapshot(file)), add97:add};''')
    edit('pickPackage.accept = ".kproject";','''pickPackage.accept = ".kproject";
  readPackage.id="pack97-import"; exportControl.id="pack97-export";''')
    edit("const {projectId, metadata, documents} = await parseProject(file);\n    return {projectId, metadata, documents};","return parseProject(file);")
    # References has an import command instead of the document editor interface.
    edit('if (file.workspace === "external") continue;\n        if (!owners.has(file.folder))',
         'const source97=file.workspace==="external"&&p2(file.filename)==="references";\n        if (file.workspace==="external"&&!source97) continue;\n        if (!owners.has(file.folder))')
    edit('projectFiles80.get(id).push(file);','projectFiles80.get(id).push(source97?{...file,workspace:"references"}:file);')
    edit('openProjectFile:async record=>A(record.workspace,await y(record),record,undefined,true)',
         """openProjectFile:async record=>{
        const file=await y(record);
        if(record.workspace!=="references")return A(record.workspace,file,record,undefined,true);
        if(await toolkitSendWorkspaceFile("references",file))return;
        const {importFiles}=await Promise.resolve().then(()=>(zZ(),Eye));
        t("references");await importFiles([file]);
      }""")
    return header.replace('</head>',STYLE+'</head>',1),bundle

STYLE="""<style>
#pack97 {width:min(92vw,600px);max-height:90dvh;overflow:auto;background:color-mix(in srgb,var(--at-panel,#222531) 70%,transparent);backdrop-filter:blur(32px);border:1px solid #8886;border-radius:.6vmin;color:var(--at-ink);padding:max(18px,2.4vmin);font:14px/1.5 Inter,sans-serif;overflow-wrap:anywhere}
#pack97::backdrop{background:#08081380}
#pack97 h2{margin:0 0 .75rem;font-size:1.35rem}
#pack97 ul{padding:0;list-style:none;overflow:auto;max-height:26vh}
#pack97 li{padding:.35rem 0;border-bottom:1px solid #8885}
#pack97 label{display:block;margin:.75rem 0}
#pack97 input{display:block;width:100%;margin-top:.25rem;padding:.5rem;border:1px solid #8888;border-radius:.6vmin;color:inherit;background:#8882}
#pack97 footer{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.75rem}
#pack97 button{padding:.6rem 1rem;border-radius:.6vmin;border:0;background:#8883;color:inherit}
#pack97 button[data-confirm]{background:#bd0058;color:white}
#pack97 :focus-visible{outline:2px solid #ff77bc;outline-offset:2px}
</style>"""
