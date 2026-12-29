// Failed rows are retained by XGt. The indicator never blocks a healthy editor.
const recovery119=new Map();
async function readBatch119(ids){
  try{return (await toolkitReadStartupDecks(ids)).values}
  catch{
    // One unreadable IDB entry may abort the entire transaction. Isolate that key.
    if(ids.length<=1)return new Map();
    const middle=ids.length>>1;
    const halves=await Promise.all([readBatch119(ids.slice(0,middle)),readBatch119(ids.slice(middle))]);
    return new Map([...halves[0],...halves[1]]);
  }
}
function checkSnapshot119(snapshot,row){
  if(!snapshot||snapshot.workspace!==row.workspace||snapshot.originalId!==row.originalId||!snapshot.data)
    throw Error("Fassung fehlt oder gehört zu einer anderen Datei.");
  if(row.workspace==="text"&&typeof snapshot.data.text!=="string"&&!snapshot.data.bytes)
    throw Error("Textdaten fehlen.");
}
function problem119(row,source,local,note,pending=false){
  if(!row?.id||!row.originalId||!Met(row.workspace))return;
  recovery119.set(row.id,{row,slot:source.slot,local,note,pending});
}
async function waitForTab119(row,source,local,work){
  let timer;
  const slow=Symbol();
  const result=await Promise.race([work,new Promise(resolve=>{timer=setTimeout(()=>resolve(slow),8000)})])
    .finally(()=>clearTimeout(timer));
  if(result!==slow)return result;
  problem119(row,source,local,"Wird noch geladen. Die übrigen Dateien kannst du bereits bearbeiten.",true);
  const issue=recovery119.get(row.id);
  work.then(async id=>{
    if(issue!==recovery119.get(row.id))return;
    if(id!==row.originalId)throw Error("Abweichende Datei");
    await finish119(issue,id,false);
  }).catch(()=>{
    if(issue!==recovery119.get(row.id))return;
    issue.pending=false;
    issue.note="Die Datei konnte nicht geöffnet werden.";
    notify119();
  });
  return null;
}
function notify119(){
  let alert=document.getElementById("recovery119");
  if(!recovery119.size){
    alert?.remove();
    document.getElementById("repair119")?.close();
    return;
  }
  if(!alert){
    alert=Po("button");
    alert.id="recovery119";
    alert.type="button";
    alert.setAttribute("aria-haspopup","dialog");
    alert.setAttribute("aria-live","polite");
    alert.onclick=openRecovery119;
    document.body.append(alert);
  }
  const count=recovery119.size;
  alert.textContent=count===1?"1 Datei prüfen":count+" Dateien prüfen";
  alert.prepend(kv("folder-open"));
  document.getElementById("repair119")?.refresh119();
}
async function finish119(issue,id,chosen){
  const {row,slot,local}=issue;
  if(!id||recovery119.get(row.id)!==issue)return;
  const app=wh[row.workspace];
  if(!app.documents().some(item=>item.id===id))throw Error("Die Datei konnte nicht geöffnet werden.");
  if(!chosen){
    resumeView88(row.workspace,id,row.view88);
    if(row.autosave76===true)await toolkitDocumentAutosave.resume(row.workspace,id);
  }
  toolkitSessionKept.add(Aet(vh,row.workspace,id));
  recovery119.delete(row.id);
  try{
    await hk();
    if(!local){
      // Another window might have reclaimed the source. Never erase its newer data.
      const key=bwe(slot);
      const old=(await toolkitReadStartupDecks([key])).values.get(key);
      const held=(await navigator.locks?.query())?.held.some(lock=>lock.name===Oet+slot);
      const remaining=old?.rows?.filter(r=>r.id!==row.id||r.updated!==row.updated);
      if(!held&&remaining&&remaining.length<old.rows.length){
        await dr([{table:"decks",key,value:remaining.length?{...old,rows:remaining}:undefined}]);
      }
    }
  }catch(error){
    recovery119.set(row.id,issue);
    throw error;
  }
  notify119();
}
async function recoverTab119(issue,file){
  const {row}=issue;
  const app=wh[row.workspace];
  const exists=()=>app.documents().some(record=>record.id===row.originalId);
  let id;
  if(exists()){
    if(file)throw Error("Die Datei ist schon geöffnet. Wähle „Erneut versuchen“.");
    id=row.originalId;
    if(row.pending&&app.applyPending){
      const snapshot=(await toolkitReadStartupDecks([row.id])).values.get(row.id);
      checkSnapshot119(snapshot,row);
      app.applyPending(id,snapshot.data);
    }
  }else if(file){
    const type=toolkitFileFormat(file);
    if(!type?.opens||type.workspace!==row.workspace)throw Error("Wähle eine passende Datei für "+app.name+".");
    // Keep an unreadable or unsaved snapshot as a named recovery version.
    // The chosen file opens with a new identity and no inherited write target.
    const snapshot=(await toolkitReadStartupDecks([row.id])).values.get(row.id);
    if(snapshot){
      const key=Ef+"version:"+(toolkitIsolationPrefix()?toolkitIsolationPrefix()+":":"")+$e();
      await dr([{table:"decks",key,value:snapshot},{table:"decks",key:Ef+"history:"+key,value:{
        id:key,workspace:row.workspace,originalId:row.originalId,title:row.title,updated:row.updated||Date.now(),dirty:!!row.dirty}}]);
    }
    const before=new Set(app.documents().map(record=>record.id));
    if((await app.openFile(file,{restoreId:$e()}))===false)throw Error("Diese Datei lässt sich nicht öffnen.");
    id=app.documents().find(record=>!before.has(record.id))?.id;
  }else{
    if(issue.local&&row.workspace==="writer"&&queuedDrafts88.has(row.originalId)){
      materialize88(row.originalId);
      id=row.originalId;
    }else{
      const snapshot=(await toolkitReadStartupDecks([row.id])).values.get(row.id);
      checkSnapshot119(snapshot,row);
      id=await PG(snapshot,{preserveId:true,activate:false,background:false});
    }
  }
  await finish119(issue,id,!!file);
  if(!recovery119.size){
    Owe(row.workspace,{focus:false});
    app.openDocument(id,{focus:true});
  }
}
function openRecovery119(){
  if(!recovery119.size||document.querySelector("dialog:modal"))return;
  const panel=Po("dialog");
  panel.id="repair119";
  const title=Po("h2","Dateien wieder öffnen");
  title.id="repair119-heading";
  panel.setAttribute("aria-labelledby",title.id);
  const list=Po("div");
  const done=Po("button","Später");
  done.type="button";
  done.onclick=()=>panel.close();
  panel.append(title,Po("p","Andere Dokumente bleiben geöffnet. Eine neu gewählte Datei öffnet sich ohne automatisches Speichern."),list,done);
  panel.addEventListener("close",()=>panel.remove(),{once:true});
  panel.refresh119=()=>{
    list.replaceChildren();
    for(const issue of recovery119.values()){
      const {row}=issue;
      const item=Po("section");
      const heading=Po("strong",row.title||wh[row.workspace].name);
      const status=Po("p",issue.note);
      status.setAttribute("role","status");
      const retry=Po("button","Erneut versuchen"),find=Po("button","Speicherort suchen");
      retry.type=find.type="button";
      retry.disabled=find.disabled=!!issue.pending;
      const attempt=async file=>{
        if(issue.pending||recovery119.get(row.id)!==issue)return;
        issue.pending=true;
        retry.disabled=find.disabled=true;
        status.textContent="Datei wird geöffnet …";
        try{await recoverTab119(issue,file)}
        catch(error){
          issue.note=error.message||"Die Datei konnte nicht geöffnet werden.";
          status.textContent=issue.note;
        }finally{
          issue.pending=false;
          retry.disabled=find.disabled=false;
        }
      };
      retry.onclick=()=>attempt();
      const picker=Po("input");
      picker.type="file";
      picker.hidden=true;
      picker.accept=toolkitFileTypes.filter(type=>type.opens&&type.workspace===row.workspace)
        .flatMap(type=>[type.extension,...type.aliases]).map(ext=>"."+ext).join(",");
      picker.onchange=()=>{const file=picker.files[0];picker.value="";if(file)attempt(file)};
      find.onclick=()=>picker.click();
      item.append(heading,status,retry,find,picker);
      list.append(item);
    }
  };
  panel.refresh119();
  document.body.append(panel);
  panel.showModal();
}
document.addEventListener("kulinna:account-change",()=>{recovery119.clear();notify119()});
