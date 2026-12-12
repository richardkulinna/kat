// Only the active view handles a shortcut. Native text and editor histories take priority.
const toolkitRowRecords=new WeakMap();
const toolkitHistory={back:[],forward:[],busy:false};
const toolkitHistoryConflict=()=>new Error("Der Eintrag wurde inzwischen geändert. Bitte prüfe die aktuelle Fassung.");
function toolkitRememberAction(name,run,scope="home"){
  const h=toolkitHistory;
  if(h.busy)return;
  h.back.push({name,run,scope});
  if(h.back.length>100)h.back.shift();
  h.forward.length=0;
}
function toolkitRememberSelection(previous,next){
  if(previous.join()===next.join())return;
  toolkitRememberAction("Auswahl",redo=>{
    toolkitLocalSelectedFiles.clear();
    for(const id of redo?next:previous)toolkitLocalSelectedFiles.add(id);
    for(const row of toolkitLocalArchiveRows())toolkitPaintLocalFileSelection(row);
  });
}
function toolkitRememberPreferences(before,after){
  const keys=Object.keys(before).filter(key=>JSON.stringify(before[key])!==JSON.stringify(after[key]));
  if(!keys.length)return;
  toolkitRememberAction("Einstellungen",redo=>{
    const current=toolkitPreferenceSnapshot();
    if(keys.some(key=>JSON.stringify(current[key])!==JSON.stringify((redo?before:after)[key])))throw toolkitHistoryConflict();
    const changes=Object.fromEntries(keys.map(key=>[key,(redo?after:before)[key]]));
    for(const event of toolkitApplyPreferenceChanges(changes))window.dispatchEvent(event);
    document.getElementById("toolkit-preferences").dispatchEvent(new Event("kulinna:settings-saved"));
  },"settings");
}
function toolkitRememberCatalogue(mutations){
  if(!mutations.length || toolkitHistory.busy)return;
  const keys=["folder","parent","name","title","filename","position"];
  // Never retain document blobs, links or credentials in the history.
  const changes=[];
  for(const [id,a,b] of mutations){
    if(!a||!b){
      if((a||b)?.kind!=="folder")return;
      changes.push({id,a,b,folder:true});
    }else{
      const changed=keys.filter(k=>a[k]!==b[k]);
      if(changed.length){
        const pick=row=>Object.fromEntries(changed.map(k=>[k,row[k]]));
        changes.push({id,a:pick(a),b:pick(b)});
      }
    }
  }
  if(!changes.length)return;
  toolkitRememberAction("Ablage",redo=>toolkitDocumentsMutate((rows,folders)=>changes.map(({id,a,b,folder})=>{
    const existing=rows.find(row=>row.id===id),from=redo?a:b,to=redo?b:a;
    if(Boolean(from)!==Boolean(existing)||from&&Object.keys(from).some(k=>JSON.stringify(from[k])!==JSON.stringify(existing[k])))throw toolkitHistoryConflict();
    if(folder&&!to&&rows.some(r=>r.folder===id||r.parent===id))throw toolkitHistoryConflict();
    const row=to?{...existing,...to}:undefined;
    if(row?.kind==="folder"&&[...folders.values()].some(f=>f.id!==id&&f.parent===row.parent&&f.name.toLowerCase()===row.name.toLowerCase()))throw toolkitHistoryConflict();
    if((row?.parent||row?.folder)&&!folders.has(row.parent||row.folder))throw toolkitHistoryConflict();
    return [id,row];
  })));
}
function toolkitRestoreHistoryFile(id){
  return toolkitCatalogueLock(()=>toolkitRestoreReservedFile(id));
}
async function toolkitRestoreReservedFile(id){
  const key=toolkitTrashPrefix+id;
  const entry=await Br("decks",key);
  if(!entry||entry.deletedAt+toolkitTrashLifetime<=Date.now())throw toolkitHistoryConflict();
  const restored=await toolkitUniqueArchiveEntry(entry.catalogueCleanup?{...entry.record,keepForRelink:true}:entry.record);
  if(entry.nativeTrashId)await toolkitRestoreNativeOriginal(entry.nativeTrashId);
  const db=await Kv();
  await new Promise((resolve,reject)=>{
    const tx=db.transaction(["documents","decks"],"readwrite");
    const decks=tx.objectStore("decks"),lookup=decks.get(key);
    lookup.onsuccess=()=>{
      if(lookup.result?.deletedAt!==entry.deletedAt){tx.abort();return}
      const store=tx.objectStore("documents"),all=store.getAll();
      all.onsuccess=()=>{
        if(all.result.some(r=>r.id===id)){tx.abort();return}
        try{toolkitValidateFileChanges(all.result,[[id,restored]])}
        catch{tx.abort();return}
        store.add(restored,id);decks.delete(key);
      };
    };
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error||toolkitHistoryConflict());
  });
  document.dispatchEvent(new Event("kulinna:archive-changed"));
  await toolkitUpdateTrash();
}
function toolkitRememberTrash(id,restored=false){
  toolkitRememberAction(restored?"Wiederherstellen":"Papierkorb",async redo=>{
    if(redo===restored)return toolkitRestoreHistoryFile(id);
    const latest=await Br("documents",id);
    if(!latest||latest.documentId&&sp(Ls).some(d=>d.workspace===latest.workspace&&d.id===latest.documentId))throw toolkitHistoryConflict();
    await toolkitMoveToTrash(latest);
  });
}
let toolkitRemovingRows=false;
async function toolkitRemoveRows(records){
  if(toolkitRemovingRows)return;
  toolkitRemovingRows=true;
  const h=toolkitHistory,prior=h.back.at(-1);
  toolkitStopDocumentPeek();
  try{
    for(const record of records)await toolkitDocumentTrashItem(record,error=>{throw new Error(error)}).action();
    toolkitLocalSelectedFiles.clear();
  }finally{
    const index=prior?h.back.indexOf(prior)+1:0;
    const batch=h.back.slice(index);
    if(batch.length>1&&batch.every(item=>item.name==="Papierkorb")){
      h.back.splice(index);
      toolkitRememberAction("Papierkorb",async redo=>{
        const done=[];
        try{for(const item of redo?batch:[...batch].reverse()){await item.run(redo);done.push(item)}}
        catch(error){for(const item of done.reverse())await item.run(!redo);throw error}
      });
    }
    toolkitRemovingRows=false;
  }
}
window.addEventListener("keydown",event=>{
  if(event.defaultPrevented||event.isComposing||event.altKey||event.target.closest('input,textarea,select,[contenteditable=true],.cm-editor,[role=textbox]')||
     document.querySelector('dialog:modal,[popover]:popover-open:not([inert]):not([aria-hidden=true])')||!document.getElementById("toolkit-preferences").hidden)return;
  const home=document.body.dataset.activeWorkspace==="home"&&!document.body.dataset.overview;
  const key=event.key.toLowerCase(),mod=event.ctrlKey||event.metaKey;
  const h=toolkitHistory;
  if(home&&["delete","backspace"].includes(key)&&!event.shiftKey){
    const row=event.target.closest(".toolkit-home-file-row");
    const picked=toolkitLocalArchiveRows().filter(el=>el.hasAttribute("data-toolkit-file-selected")&&el.getClientRects().length);
    const selected=row&&!picked.includes(row)?[row]:picked;
    const records=selected.map(el=>toolkitRowRecords.get(el)?.()).filter(Boolean);
    if(!records.length||(!row&&!event.target.matches("body,#home-workspace")))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!event.repeat&&!h.busy)toolkitRemoveRows(records).catch(error=>e4(error.message));
    return;
  }
  if(!mod||!["z","y"].includes(key))return;
  const redo=key==="y"||event.shiftKey;
  const source=redo?h.forward:h.back,target=redo?h.back:h.forward,action=source.at(-1);
  if(!action||!home&&action.scope!=="settings")return;
  event.preventDefault();event.stopImmediatePropagation();
  if(h.busy||toolkitRemovingRows)return;
  toolkitStopDocumentPeek();
  h.busy=true;
  Promise.resolve().then(()=>action.run(redo)).then(()=>{
    source.pop();target.push(action);P1(action.name+(redo?" wiederholt.":" rückgängig gemacht."));
  }).catch(error=>e4(error.message)).finally(()=>{h.busy=false});
},true);
