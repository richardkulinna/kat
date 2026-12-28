// The local archive and external original are distinct. A missing path, a
// permission error or a removed link never prove that the original was deleted.
let scanTimer109, scanning109=false, scanCursor109=0;
function scheduleLinked109(){
  if(!go || document.hidden || !toolkitLinkedNativeSupported || scanning109)return;
  clearTimeout(scanTimer109);
  scanTimer109=setTimeout(()=>scanLinked109().catch(error=>e4(error.message)),350);
}

async function scanLinked109(){
  if(scanning109||document.hidden||!toolkitLinkedNativeSupported)return;
  scanning109=true;
  const scope=toolkitDocumentVersionScope();
  try{
    const [rows,locations]=await Promise.all([Br("documents"),Br("fileLocations")]);
    const links=new Map(locations.filter(v=>v.archiveId).map(v=>[v.archiveId,v]));
    const targets=new Map();
    for(const row of rows){
      if(!toolkitCatalogueRecord(row)||row.browserFileHandle||!(row.blob instanceof Blob))continue;
      const link=row.nativeFileId?row:links.get(row.id);
      if(!link?.nativeFileId || link.autosaveOnly82)continue;
      const id=link.nativeFileId;
      if(!targets.has(id))targets.set(id,[]);
      targets.get(id).push({row,path:link.path});
    }
    const ids=[...targets.keys()];
    if(!ids.length)return;
    const start=scanCursor109%ids.length;
    const batch=ids.slice(start).concat(ids.slice(0,start)).slice(0,20);
    scanCursor109=start+batch.length;
    for(const id of batch){
      if(document.hidden||scope!==toolkitDocumentVersionScope())break;
      const first=await toolkitResolveNativeLink(id);
      const group=targets.get(id);
      if(!change109(first,group))continue;
      // Do not act on a cached answer or an older host's generic "missing".
      const fresh=await qU("locate",{fileId:id}).then(r=>r.items?.[0],()=>null);
      if(fresh?.id!==id||fresh.locationState!==first.locationState||scope!==toolkitDocumentVersionScope())continue;
      toolkitRememberNativeLink(fresh);
      await reconcile109(fresh,group,scope);
    }
  }finally{scanning109=false}
}

function change109(item,group){
  if(item?.exists===false && ["windows-trash","deleted"].includes(item.locationState))return "trash";
  if(item?.exists===true && item.locationState==="available" && item.filename && item.path &&
     group.some(({row,path})=>path!==item.path||(row.externalName109??row.filename)!==item.filename))return "move";
}

async function reconcile109(item,group,scope){
  const change=change109(item,group);
  if(!change)return;
  const files=change==="move"?await toolkitProjectNames(group.map(({row})=>row.folder)):[];
  const db=await Kv(), locations=new Map(), changed=new Set();
  if(scope!==toolkitDocumentVersionScope())return;
  await new Promise((resolve,reject)=>{
    const tx=db.transaction(["documents","fileLocations","decks"],"readwrite");
    const docs=tx.objectStore("documents"), decks=tx.objectStore("decks"), bindings=tx.objectStore("fileLocations");
    const names=change==="move"?docs.getAll():null;
    const all=bindings.getAll(), keys=bindings.getAllKeys();
    const rename=value=>({...value,path:item.path,filename:item.filename});
    function finish(){
      if(!changed.size)return;
      all.result.forEach((value,i)=>{
        if(value.nativeFileId!==item.id||!changed.has(value.archiveId))return;
        const next=change==="move"?rename(value):{...value,nativeFileId:undefined,path:undefined,destination:"library"};
        bindings.put(next,keys.result[i]);
        locations.set(keys.result[i],next);
      });
    }
    let pending=group.length;
    for(const {row,path} of group){
      const lookup=docs.get(row.id), key=toolkitTrashPrefix+row.id;
      const trash=decks.get(key);
      trash.onsuccess=()=>{
        const latest=lookup.result;
        const link=latest?.nativeFileId?latest:all.result.find(v=>v.archiveId===row.id);
        // Reject a concurrent save, a new link or a newly created same-name copy.
        if(!trash.result && latest && latest.modified===row.modified &&
          latest.contentId85===row.contentId85 && latest.blob instanceof Blob &&
          !latest.browserFileHandle && !link?.autosaveOnly82 &&
          link?.nativeFileId===item.id && link.path===path &&
          scope===toolkitDocumentVersionScope()){
          if(change==="trash"){
            decks.add({record:{...latest,nativeFileId:item.id},deletedAt:Date.now(),externalDeletion109:true},key);
            docs.delete(row.id);
          }else{
            // A conflicting library name must not overwrite an independent copy.
            const next=rename(latest);
            delete next.externalName109;
            const taken=new Set(names.result.concat(files).filter(v=>v.id!==row.id&&(v.folder||"")===(latest.folder||""))
              .map(v=>toolkitNameKey(toolkitVisibleFileName(v))));
            const parts=toolkitDocumentNameParts(item.filename);
            let serial=2;
            while(taken.has(toolkitNameKey(next.filename))){
              next.externalName109=item.filename;
              next.filename=parts.name.slice(0,200)+" ("+(serial++)+")"+parts.extension;
            }
            files.push(next);
            next.title=toolkitDocumentNameParts(next.filename).name;
            docs.put(next,row.id);
          }
          changed.add(row.id);
        }
        if(--pending===0)finish();
      };
    }
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error||toolkitHistoryConflict());
  });
  if(!changed.size)return;
  invalidateCatalogue85();
  if(scope!==toolkitDocumentVersionScope())return;
  for(const [key,value] of locations)if(yhe.get(key)?.nativeFileId===item.id)yhe.set(key,value);
  toolkitRefreshSavedDocumentNames();
  document.dispatchEvent(new Event("kulinna:archive-changed"));
  if(change==="trash")await toolkitUpdateTrash();
}
