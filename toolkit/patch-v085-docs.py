"""Document catalogue reads, folder and preview indexes for 0.85."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1: raise ValueError((old[:90],bundle.count(old)))
        bundle=bundle.replace(old,new)
    edit('async function Br(t,e){let r=', '''// Share only concurrent catalogue reads, never a mutable list or an uncommitted write.
const catalogueReads85=new Map(), blobRevision85=new WeakMap();
function invalidateCatalogue85(){ catalogueReads85.clear(); }
document.addEventListener("kulinna:account-change",invalidateCatalogue85);
document.addEventListener("kulinna:archive-changed",invalidateCatalogue85);
function rememberBlob85(row){
  if(row?.blob instanceof Blob && row.contentId85)blobRevision85.set(row.blob,row.contentId85);
  return row;
}
async function Br(t,e){
  if(t!=="documents")return readStore85(t,e);
  if(e!==undefined)return rememberBlob85(await toolkitLookup80(t,e));
  const scope=toolkitDocumentVersionScope();
  let pending=catalogueReads85.get(scope);
  if(!pending){
    pending=readStore85(t,e).then(async rows=>{
      rows.forEach(rememberBlob85);
      if(typeof toolkitIndex85==="function")rows=await toolkitIndex85(rows);
      return rows;
    });
    catalogueReads85.set(scope,pending);
    const clear=()=>{if(catalogueReads85.get(scope)===pending)catalogueReads85.delete(scope)};
    pending.then(clear,clear);
  }
  return (await pending).map(row=>({...row}));
}
async function readStore85(t,e){let r=''')
    edit('async function dr(t){let e=await Kv()', '''async function dr(t){
  if(!t.some(op=>op.table==="documents"))return writeStore85(t);
  invalidateCatalogue85();
  try{return await writeStore85(t.map(op=>{
    const blob=op.table==="documents" && op.value?.blob;
    if(!(blob instanceof Blob))return op;
    // A rename keeps its Blob. New bytes must invalidate even at equal size and timestamp.
    const contentId85=blobRevision85.get(blob) || $e();
    blobRevision85.set(blob,contentId85);
    return {...op,value:{...op.value,contentId85}};
  }))}finally{invalidateCatalogue85()}
}
async function writeStore85(t){let e=await Kv()''')
    edit('const projectFiles80 = new Map();','const projectFiles80 = new Map(), folderFiles85 = new Map();')
    edit('projectFiles80.clear();','projectFiles80.clear();folderFiles85.clear();')
    edit('filesById80.set(file.id, file);','''filesById80.set(file.id, file);
        const parent85=folders.has(file.folder)?file.folder:"";
        if(!folderFiles85.has(parent85))folderFiles85.set(parent85,[]);
        folderFiles85.get(parent85).push(file);''')
    edit('const filtered = search.trim() ? records : records.filter(record => (folders.has(record.folder) ? record.folder : "") === folder);','''const filtered = search.trim() ? records : records===files ? (folderFiles85.get(folder)||[]).slice()
        : records.filter(record => (folders.has(record.folder) ? record.folder : "") === folder);''')
    edit('const projectOf = folder => {\n    const chain = toolkitDocumentsFolderPath(folders, folder);','''const paths85=new Map();
  const projectOf = folder => {
    if(paths85.has(folder))return paths85.get(folder);
    const chain = toolkitDocumentsFolderPath(folders, folder);''')
    edit('return {path:chain.map(item => item.name).join(" / "), projects:chain.filter(item => item.project).map(item => item.id)};', '''const value={path:chain.map(item => item.name).join(" / "), projects:chain.filter(item => item.project).map(item => item.id)};
    paths85.set(folder,value);
    return value;''')
    edit('record.modified,record.versionFingerprint,record.blob.size,filename','record.contentId85??record.modified,record.versionFingerprint,record.blob.size,filename')
    edit('revision = JSON.stringify([record.modified,record.blob.size,record.versionFingerprint]);','revision = JSON.stringify([record.contentId85??record.modified,record.blob.size,record.versionFingerprint]);')
    edit('if (get.result?.modified===record.modified && get.result?.blob?.size===record.blob.size)','if (get.result?.contentId85===record.contentId85 && get.result?.modified===record.modified && get.result?.blob?.size===record.blob.size)')
    edit('async function W(){let q=++g;try{let _=await Br("documents");if(q!==g)return;', '''let retained85=new Map();
async function W(){let q=++g;try{let _=await Br("documents");if(q!==g)return;''')
    edit('p=toolkitHomeArchiveRecords(_,r);recentButton82()', '''const next85=new Map(), scope85=toolkitDocumentVersionScope();
p=toolkitHomeArchiveRecords(_,r).map(row=>{
  if(row.browserFileHandle||!toolkitStablePeekRecord(row))return row;
  const stamp=JSON.stringify([scope85,row,row.blob.size,row.blob.type]);
  const old=retained85.get(row.id);
  const item=old?.stamp===stamp?old:{stamp,row};
  next85.set(row.id,item);
  return item.row;
});
retained85=next85;
recentButton82()''')
    edit('f?.addEventListener("message",J),window.addEventListener("focus",J)', 'f?.addEventListener("message",()=>{invalidateCatalogue85();J()}),window.addEventListener("focus",J)')
    edit('toolkitThumbnailQueue.delete(main);\n        toolkitThumbnailSources.delete(main);','''toolkitThumbnailQueue.delete(main);
        // Keep the deferred job in the WeakMap until the row is mounted again.''')
    edit('toolkitPaintLocalFileSelection(reused.row);','''const main=reused.row.querySelector(".home-document-open");
      if(main&&!main.isConnected&&toolkitThumbnailSources.has(main))toolkitThumbnailObserver.observe(main);
      toolkitPaintLocalFileSelection(reused.row);''')
    edit('job().catch(()=>{}).finally(()=>{\n      toolkitThumbnailWorkers--;','''job().catch(()=>{}).finally(()=>{
      if(!main.isConnected && !toolkitThumbnailSources.has(main))toolkitThumbnailSources.set(main,job);
      toolkitThumbnailWorkers--;''')
    edit('if(!ne||q.children.length!==R.length||R.some((row,index)=>row!==q.children[index]))q.replaceChildren(...R);','''if(!ne)q.replaceChildren(...R);
else {
  const keep=new Set(R);
  for(const node of Array.from(q.children))if(!keep.has(node))node.remove();
  let cursor=q.firstElementChild;
  for(const node of R){
    if(cursor===node)cursor=cursor.nextElementSibling;
    else q.insertBefore(node,cursor);
  }
}''')
    # All newly visible disk thumbnails share a single IndexedDB transaction.
    # Decoding remains bounded by toolkitRunThumbnailQueue.
    edit('const stored=await toolkitLookup80("decks",toolkitArchivePreviewKey(record)).catch(()=>null);',
         'const stored=await (source.stored85??toolkitLookup80("decks",toolkitArchivePreviewKey(record))).catch(()=>null);')
    edit('toolkitThumbnailSources.set(main,async()=>{', 'const thumbnailJob85=async()=>{')
    edit('  });\n  toolkitThumbnailObserver.observe(main);','''  };
  if(stable)thumbnailJob85.prefetch=()=>{
    source.stored85??=toolkitLookup80("decks",toolkitArchivePreviewKey(record)).catch(()=>null);
  };
  toolkitThumbnailSources.set(main,thumbnailJob85);
  toolkitThumbnailObserver.observe(main);''')
    edit('if (isIntersecting) toolkitThumbnailQueue.set(target,job);',
         'if (isIntersecting && target.isConnected && toolkitLargeExplorer()) {job.prefetch?.();toolkitThumbnailQueue.set(target,job);}')
    edit('void Br("decks", key).then(result => {','void toolkitLookup80("decks", key).then(result => {')
    return header,bundle
