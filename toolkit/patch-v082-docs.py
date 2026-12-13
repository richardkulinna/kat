"""Identity-safe recent documents and retained explorer state."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1: raise ValueError((old[:90],bundle.count(old)))
        bundle=bundle.replace(old,new)
    start=bundle.index('function toolkitTrashedDocumentKeys(entries)')
    end=bundle.index('function toolkitTabDocumentRenameValue',start)
    bundle=bundle[:start]+'''function toolkitTrashIds82(record) {
  return [record?.id,record?.documentId,record?.originalId,record?.archiveId,record?.snapshotId]
    .filter(Boolean).map(id=>toolkitDocumentKey(record.workspace,id));
}
function toolkitTrashedDocumentKeys(entries) {
  const keys=new Set();
  for(const item of entries){
    const row=item?.record;
    if(!row?.workspace)continue;
    for(const key of toolkitTrashIds82(row))keys.add(key);
    if(row.nativeFileId)keys.add("native:"+row.nativeFileId);
  }
  return keys;
}
function toolkitDocumentInTrash(record,keys) {
  if(record.blob instanceof Blob && record.id && !record.snapshotId)
    return keys.has(toolkitDocumentKey(record.workspace,record.id)) ||
      !!(record.nativeFileId && keys.has("native:"+record.nativeFileId));
  return !!(record.nativeFileId && keys.has("native:"+record.nativeFileId)) ||
    toolkitTrashIds82(record).some(key=>keys.has(key));
}
function toolkitRecentKeys82(entries,bindings,area){
  const keys=toolkitTrashedDocumentKeys(entries);
  for(const [doc,location] of bindings){
    if(location && toolkitDocumentInTrash({...location,workspace:area},keys)) keys.add(doc);
  }
  return keys;
}

'''+bundle[end:]
    edit('trashed=toolkitTrashedDocumentKeys(deleted.value??[])','trashed=toolkitRecentKeys82(deleted.value??[],locations,V)')
    edit('V.workspace===d&&!toolkitDocumentInTrash(V,trashed)','V.workspace===d&&!trashed.has(V.documentKey)&&!toolkitDocumentInTrash(V,trashed)')
    edit('Promise.all(j().filter(record=>!record.nativeWindow)', 'Promise.all(sp(t).filter(record=>record.workspace===V&&!record.nativeWindow)')
    edit('if (available && source.key) {','if (stable && source.key) {')
    edit('if (toolkitWarmThumbnails.size>80)', 'if (toolkitWarmThumbnails.size>128)')
    # Capture actual scroll hosts, including narrow windows with nested scrolling.
    edit('  function showExplorer(enabled) {','''  const positions82=new Map();
  function positionKey82(){
    return JSON.stringify([toolkitDocumentVersionScope(),toolkitLargeExplorer(),toolkitDocumentsExplorer?.folder,
      byId("home-filter")?.value,home.dataset.smartFolder,byId("home-tab-library")?.getAttribute("aria-selected")]);
  }
  home.addEventListener("scroll",event=>{
    const scroller=event.target;
    if(!scroller.contains?.(list)||home.hidden||!scroller.clientHeight)return;
    const key=positionKey82();
    if(!positions82.has(key))positions82.set(key,new Map());
    positions82.get(key).set(scroller,[scroller.scrollTop,scroller.scrollLeft]);
    if(positions82.size>60)positions82.delete(positions82.keys().next().value);
  },true);
  let frame82;
  function restore82(){
    cancelAnimationFrame(frame82);
    frame82=requestAnimationFrame(()=>{
      if(home.hidden)return;
      for(const [node,[top,left]] of positions82.get(positionKey82())||[]){
        if(node.isConnected && node.clientHeight)node.scrollTo({top,left,behavior:"instant"});
      }
    });
  }
  new MutationObserver(restore82).observe(list,{childList:true});
  new MutationObserver(restore82).observe(home,{attributes:true,attributeFilter:["hidden","data-docs-explorer"]});
  document.addEventListener("kulinna:account-change",()=>positions82.clear());
  function showExplorer(enabled) {''')
    edit('    home.scrollTop=0;\n  }\n  home.toolkitShowDocuments','    restore82();\n  }\n  home.toolkitShowDocuments')
    edit('async function W(){let q=++g;try{let _=await Br("documents");if(q!==g)return;p=toolkitHomeArchiveRecords(_,r)', '''let last82;
function recentButton82(){
  if(!last82){
    last82=toolkitDocumentsControl("Zuletzt öffnen","history",async()=>{
      if(last82.disabled||!last82.record82)return;
      const target=last82.record82;
      last82.disabled=true;
      try{
        const [file,deleted]=await Promise.all([Br("documents",target.id),xwe(toolkitTrashPrefix)]);
        if(!file||toolkitDocumentInTrash(file,toolkitTrashedDocumentKeys(deleted))){
          z("Diese Datei ist nicht mehr verfügbar.");await W();return;
        }
        await A(file.workspace,await y(file),file);
      }catch(error){z(error.message)}finally{last82.disabled=false}
    });
    last82.id="toolkit-resume82";
    cs("at-actions").append(last82);
  }
  const access=new Map(vr("overview.archive-access."+toolkitDocumentVersionScope(),[]));
  const recent=p.reduce((best,row)=>!row.template&&r[row.workspace]&&access.get(row.id)>(access.get(best?.id)||0)?row:best,null);
  last82.hidden=!recent;
  last82.record82=recent;
  last82.title=recent?.filename||"";
  last82.setAttribute("aria-label",recent?"Zuletzt öffnen · "+recent.filename:"Zuletzt öffnen");
}
async function W(){let q=++g;try{let _=await Br("documents");if(q!==g)return;

p=toolkitHomeArchiveRecords(_,r);recentButton82()''')
    edit('if(result!==false)toolkitRememberArchiveAccess(ne);','if(result!==false){toolkitRememberArchiveAccess(ne);recentButton82()}')
    header=header.replace('</head>','<style>html:root body #home-workspace #at-actions button#toolkit-resume82[hidden],html:root body #home-workspace[data-docs-explorer] #at-actions button#toolkit-resume82{display:none!important}</style></head>')
    edit('''    for (const name of document.querySelectorAll(".toolkit-home-filename[data-filename]")) {
      const width = name.clientWidth;
      const {name: filename} = toolkitDocumentNameParts(name.dataset.filename);
      if (name.closest("[data-docs-explorer]")) {
        toolkitSetDocumentNameMotion(name,filename);''','''    const measurements82 = Array.from(document.querySelectorAll(".toolkit-home-filename[data-filename]"), name=>{
      const {name:filename}=toolkitDocumentNameParts(name.dataset.filename);
      if(name.closest("[data-docs-explorer]"))return {name,filename,explorer:true};
      const width=name.clientWidth;
      if(!width || name.dataset.lastWidth===width+"|"+filename)return null;
      const style=getComputedStyle(name);
      return {name,filename,width,font:[style.fontWeight,style.fontSize,style.fontFamily].join(" ")};
    });
    for(const entry of measurements82){
      if(!entry)continue;
      const {name,filename,width,font,explorer}=entry;
      if (explorer) {
        if(name.dataset.lastWidth==="explorer|"+filename)continue;
        name.dataset.lastWidth="explorer|"+filename;
        toolkitSetDocumentNameMotion(name,filename);''')
    edit('''      const style = getComputedStyle(name);
      toolkitHomeNameCanvas.font = [style.fontWeight, style.fontSize, style.fontFamily].join(" ");''','      toolkitHomeNameCanvas.font = font;')
    edit('function L(q,_,ne,re){let me=q.contains(document.activeElement)?document.activeElement:null,we,R=_.map(U=>{', """
function L(q,_,ne,re){
  const mode82=toolkitLargeExplorer(), cache82=q.rows82??=new WeakMap();
  let me=q.contains(document.activeElement)?document.activeElement:null,we,R=_.map(U=>{
    const reused=ne&&cache82.get(U);
    if(reused&&reused.mode===mode82&&reused.path===m.pathName(U.folder)){
      if(me&&reused.row.contains(me))we=me;
      toolkitPaintLocalFileSelection(reused.row);
      return reused.row;
    }
""")
    edit('toolkitHomePopulateFile(G,Y,U,{archive:ne,actions,status:z});', 'toolkitHomePopulateFile(G,Y,U,{archive:ne,actions,status:z});if(ne)cache82.set(U,{row:G,mode:mode82,path:m.pathName(U.folder)});')
    edit('q.replaceChildren(...R),me&&(we||', 'if(!ne||q.children.length!==R.length||R.some((row,index)=>row!==q.children[index]))q.replaceChildren(...R);me&&(we||')
    return header,bundle
