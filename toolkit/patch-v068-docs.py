"""One catalogue namespace, stable previews, folder hierarchy and recency."""
from pathlib import Path


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected Documents 0.68 anchor {old[:90]}")
        bundle = bundle.replace(old, new, 1)

    base = Path(__file__).parent
    css = (base / "toolkit-v068-docs.css").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style media=\"screen\">\n" + css + "\n</style>\n</head>", 1)
    anchor = 'function toolkitLargeExplorer() {'
    edit(anchor, (base / "toolkit-v068-docs.js").read_text(encoding="utf-8") + "\n" + anchor)

    # Recheck against the current catalogue within the actual write transaction.
    anchor='async function dr(t){let e=await Kv(),n=[...new Set(t.map(({table:r})=>r))];'
    edit(anchor,anchor+'''if(n.includes("documents")){
      for (const op of t.filter(o=>o.table==="documents" && !o.value)) {
        if (!n.includes("decks")) n.push("decks");
        t=[...t,{table:"decks",key:toolkitArchivePreviewKey({id:op.key})}];
      }
      if(t.some(o=>o.table==="documents" && o.value))return toolkitCatalogueBatch(e,n,t);
    }''')
    edit('async function toolkitDocumentsMutate(change) {', '''function toolkitDocumentsMutate(change) {
  return toolkitCatalogueLock(()=>toolkitMutateWithNames(change));
}
async function toolkitMutateWithNames(change) {
  const projects=(await Br("documents")).filter(item=>item.kind==="folder" && item.project);
  const peers=await toolkitProjectNames(projects.map(item=>item.id));''')
    edit('for (const [id, value] of change(entries, toolkitDocumentsFolders(entries))) {',
         '''const changes = [...change(entries, toolkitDocumentsFolders(entries))];
        toolkitValidateFileChanges(entries,changes,peers);
        for (const [id, value] of changes) {''')
    edit('  async function add(projectId, entries) {','''  function add(projectId, entries) {
    return toolkitCatalogueLock(async()=>{
      await toolkitCheckProjectNames(projectId, entries);
      return addUnique(projectId,entries);
    });
  }
  async function addUnique(projectId, entries) {''')
    edit('    if (!selected) return null;\n    let replaced;', '''    if (!selected) return null;
    return toolkitCatalogueLock(async()=>{
    let replaced;''')
    edit('    let replaced;\n    try {\n      await transaction("readwrite",','''    let replaced;
    try {
      await toolkitCheckProjectNames(projectId,[selected],id);
      await transaction("readwrite",''')
    edit('return publicRecord({...selected, projectId, id, kind: "link"});','return publicRecord({...selected, projectId, id, kind: "link"});\n    });')
    edit('if (filename === item.filename) return null;', '''if (filename === item.filename) return null;
  await toolkitCheckBeforeSave((await Br("documents")).filter(r=>r.nativeFileId===id).map(r=>({...r,filename})));''')
    edit('const folder=m.folder;\n      for(const {file,workspace} of files)', '''const folder=m.folder;
      await toolkitCheckBeforeSave(files.map(({file})=>({filename:file.name,folder})));
      for(const {file,workspace} of files)''')
    edit('const target = choice.handle ?? (inPlace && handle);','''if (choice.destination==="library") await toolkitCheckBeforeSave([{
      id:previous?.id??key,folder:previous?.folder??"",filename:name
    }]);
    const target = choice.handle ?? (inPlace && handle);''')
    edit('if (!eh && choice.destination === "library") throw error;', 'if (error.name==="DuplicateFileName" || !eh && choice.destination === "library") throw error;')
    edit('if (++completed === 2) through(docs.result, binding.result);','''if (++completed !== 2) return;
        if (docs.result) { through(docs.result,binding.result); return; }
        const all=tx.objectStore("documents").getAll();
        all.onsuccess=()=>{
          try {
            toolkitValidateFileChanges(all.result,[[archive.id,{filename:archive.file.name}]]);
            through(undefined,binding.result);
          } catch(error) {reject(error);tx.abort();}
        };''')

    # Only the main Documents sidebar changes. ZIP keeps its selectable file tree.
    start=bundle.index('  const select=Po("select","","docs-view");')
    end=bundle.index('  const shortcut=toolkitDocumentsControl("Vorlagen"',start)
    bundle=bundle[:start]+'''  document.getElementById("home-tools-title").textContent="Ordner und Schnellzugriff";
  document.getElementById("home-documents-view-cycle").hidden=true;
''' + bundle[end:]
    edit('const savedView = vr("archive.explorer-view.home", "tree");','const savedView = "tree";')
    edit('sidebarTree.draw({folders, files: view.id === "projects" ? [] : files, current: folder, mode: view.id});',
         '''sidebarTree.reveal(["",...folders.keys()]);
    sidebarTree.draw({folders, files: [], current: folder, mode:"tree"});''')
    edit('if (isTree && expandable && !filter) toggle(entry);','if (isTree && expandable && !filter && container.id!=="home-documents-explorer") toggle(entry);')
    edit('if (toolkitLargeExplorer()) toolkitExplorerFolders(listing, folder);','''if (toolkitLargeExplorer()) {
      toolkitExplorerFolders(listing,folder);
      toolkitDrawAttachments(listing,folder,folders);
    }''')
    edit('for (const list of [archive,opened]) cleanup.observe(list,{childList:true});',
         'for (const list of [archive,opened,home.querySelector(".toolkit-documents-folder-list")].filter(Boolean)) cleanup.observe(list,{childList:true});')

    # Use stable identity across IndexedDB reads. Render hot previews synchronously.
    edit('key = ["file", record.workspace, toolkitDocumentPeekToken(record.blob), filename];\n      revision = record.blob.size;',
         '''key = ["file", record.workspace, toolkitStablePeekRecord(record) ? toolkitArchivePreviewKey(record) : toolkitDocumentPeekToken(record.blob), filename];
      revision = JSON.stringify([record.modified,record.blob.size,record.versionFingerprint]);''')
    start=bundle.index('  main.title=filename;',bundle.index('function toolkitExplorerThumbnail('))
    end=bundle.index('\n}',start)
    bundle=bundle[:start]+'''  toolkitRepaintThumbnail(main,holder,record,filename,readBlob);''' + bundle[end:]
    edit('    button.title=filename;\n    label.replaceChildren(badge, name);','    button.removeAttribute("title");\n    label.replaceChildren(badge, name);')
    edit('''    button.title = name + " · " + record.app.name +
      (dirty ? " · Ungespeicherte Änderungen" : "") + (nativeWindow ? "" : " · Doppelklick zum Umbenennen");''',
         '''    button.removeAttribute("title");
    button.setAttribute("aria-description",record.app.name + (nativeWindow ? "" : " · Doppelklick zum Umbenennen"));''')
    edit('    row.name.title = filename;',  '    row.name.removeAttribute("title");')
    edit('  row.extension.title = extension;', '  main.removeAttribute("title");')
    edit('      const width = name.clientWidth;\n      const {name: filename} = toolkitDocumentNameParts(name.dataset.filename);',
         '''      const width = name.clientWidth;
      const {name: filename} = toolkitDocumentNameParts(name.dataset.filename);
      if (name.closest("[data-docs-explorer]")) {
        toolkitSetDocumentNameMotion(name,filename);
        continue;
      }''')
    edit('  toolkitBindDocumentNameMotion(main, name);','  if (!main.querySelector(".docs-thumbnail")) toolkitBindDocumentNameMotion(main, name);')
    edit('    toolkitDocumentPeekCache.clear();','    toolkitDocumentPeekCache.clear();\n    toolkitAttachmentViews.clear();')
    edit('toolkitDocumentPeekCache.size > 12 || toolkitDocumentPeekCacheBytes > limit','toolkitDocumentPeekCache.size > 128 || toolkitDocumentPeekCacheBytes > limit')

    # Sort the combined list instead of concatenating three independently sorted groups.
    edit('  const row=toolkitWorkspaceFileRow(M(L,"",Q,X),V);',
         '''  const row=toolkitWorkspaceFileRow(M(L,"",Q,X),V);
  row.dataset.recent=String(Number(V.date)||0);''')
    edit('le=fa().map(_=>M(hi(_),"Quellenbibliothek","book-open",()=>r("references",{sourceId:_.id})))',
         '''le=fa().map(_=>{
      const row=M(hi(_),"Quellenbibliothek","book-open",()=>r("references",{sourceId:_.id}));
      row.dataset.recent=String(recentDates.get("references:"+_.id)||Number(_.modified||_.updated)||0);
      return row;
    })''')
    edit('if(h==="archive")le=le.filter((_,index)=>!toolkitRecoveryHidden.has(X[index]?.id));',
         '''if(h==="archive")le=le.filter((_,index)=>!toolkitRecoveryHidden.has(X[index]?.id));
if(h==="recent")le.sort((a,b)=>Number(b.dataset.recent||0)-Number(a.dataset.recent||0));''')
    edit('async function A(q,_,ne,searchHit,fromProject=false){let re=r[q];',
         '''async function A(q,_,ne,searchHit,fromProject=false){
      const result=await openArchiveItem(q,_,ne,searchHit,fromProject);
      if(result!==false)toolkitRememberArchiveAccess(ne);
      return result;
    }
    async function openArchiveItem(q,_,ne,searchHit,fromProject=false){let re=r[q];''')
    edit('return O(L.workspace,file,L);','const accepted=await O(L.workspace,file,L);if(accepted!==false)toolkitRememberArchiveAccess(L);return accepted;')
    edit('function archiveMetadata(record){return {status:"Abgelegt",',
         '''function archiveMetadata(record,access){
  const touched=access?.get(record.id);
  return {status:"Abgelegt",''')
    edit('date:record.modified,dateLabel:"Geändert",bytes:record.blob?.size}}',
         'date:touched??record.modified,dateLabel:touched?"Letzter Zugriff":"Geändert",bytes:record.blob?.size}}')
    edit('for(let _ of X)q.has(_.title)||(q.add(_.title),le.push(fileRow(_.title,archiveMetadata(_),"archive",()=>T(_),_)))',
         '''const access=new Map(vr("overview.archive-access."+toolkitDocumentVersionScope(),[]));
    const represented=new Set(Q.map(item=>locations.get(item.documentKey)?.archiveId).filter(Boolean));
    for(let _ of X) {
      if(represented.has(_.id) || _.documentId && Q.some(item=>item.id===_.documentId)) continue;
      if(toolkitRecoveryHidden.has(_.id))continue;
      if(_.documentId && recentDates.has(d+":"+_.documentId))access.set(_.id,Math.max(access.get(_.id)||0,recentDates.get(d+":"+_.documentId)));
      le.push(fileRow(_.title,archiveMetadata(_,access),"archive",()=>T(_),_));
    }''')
    return header,bundle
