// The launcher coordinates Windows. Only a window owning its session can defer
// a checkpoint. Other windows, deep links and reloads keep their existing scope.
const later129=new Map();
const ask129="session.chooseOnOpen";
function initStart129(){
  const setting=document.getElementById("choose-start129");
  setting.checked=vr(ask129,false)===true;
  setting.onchange=()=>Cr(ask129,setting.checked);
}
async function chooseSession129(source,scope){
  if(!source?.rows?.length||!vr(ask129,false)||toolkitIsWebsitePreview()||
     document.querySelector("dialog:modal")||document.documentElement.hasAttribute("data-kt-practice"))return;
  const open=new Map();
  const options=source.rows.filter(row=>{
    if(!row?.originalId||!Met(row.workspace)||row.workspace==="home"||
       scope&&scope!==row.workspace||row.id!==Aet(vh,row.workspace,row.originalId))return false;
    if(!open.has(row.workspace))open.set(row.workspace,new Set(wh[row.workspace].documents().map(doc=>doc.id)));
    return !open.get(row.workspace).has(row.originalId);
  });
  // Reopening an older original can reuse its ID. Never leave a newer unsaved
  // draft under that ID in the deferred queue where a checkpoint could replace it.
  const protectedRow=row=>!!(row.dirty||row.pending||row.workspace==="writer"&&queuedDrafts88.has(row.originalId));
  if(options.length<2||options.every(protectedRow))return;
  const active=options.find(row=>row.workspace===source.workspace&&row.active)||options.find(row=>row.active)||options[0];
  const panel=Po("dialog"),title=Po("h2","Welche Dokumente möchtest du öffnen?");
  title.id="session-title129";
  panel.id="session129";
  panel.setAttribute("aria-labelledby",title.id);
  panel.append(title,Po("p","Die übrigen Dateien bleiben lokal gesichert. Du kannst sie später zusammen öffnen."));
  if([...open.values()].some(set=>set.size))panel.append(Po("p","Bereits geladene Entwürfe bleiben geöffnet."));
  const list=Po("div"),buttons=Po("footer");
  const all=Po("button","Alle öffnen"),apply=Po("button","Auswahl öffnen");
  all.type=apply.type="button";
  apply.id="open-selected129";
  const choices=new Map();
  function count(){
    const n=[...choices.values()].filter(box=>box.checked).length;
    apply.disabled=!n;
    apply.textContent=n?"Auswahl öffnen ("+n+")":"Datei auswählen";
  }
  for(const row of options){
    const box=Po("input"),label=Po("label"),name=Po("span",row.title||"Unbenannt");
    box.type="checkbox";
    box.disabled=protectedRow(row);
    box.checked=box.disabled||row===active;
    box.onchange=count;
    choices.set(row,box);
    name.append(Po("small",[wh[row.workspace].name,row===active?"zuletzt aktiv":"",box.disabled?"Entwurf · wird immer geöffnet":""].filter(Boolean).join(" · ")));
    label.append(box,name);
    list.append(label);
  }
  count();
  buttons.append(all,apply);
  panel.append(list,buttons);
  document.body.append(panel);
  const closed=new Promise(resolve=>panel.onclose=resolve);
  const close=()=>panel.close("all");
  document.addEventListener("kulinna:account-change",close,{once:true});
  all.onclick=()=>panel.close("all");
  apply.onclick=()=>panel.close("some");
  panel.showModal();
  await closed;
  document.removeEventListener("kulinna:account-change",close);
  panel.remove();
  // Escape uses the normal restore path.
  if(panel.returnValue!=="some")return;
  for(const [row,box] of choices)if(!protectedRow(row)&&!box.checked)later129.set(row.id,row);
  if(later129.has(active.id)){
    const first=options.find(row=>!later129.has(row.id));
    if(first){
      source.workspace=first.workspace;
      for(const row of source.rows)if(row.workspace===first.workspace)row.active=row===first;
    }
  }
}

let loadingLater129=false;
function notifyLater129(){
  let button=document.getElementById("later129");
  if(!later129.size){button?.remove();return}
  if(!button){
    button=Po("button");
    button.id="later129";
    button.type="button";
    button.onclick=loadLater129;
    document.body.append(button);
  }
  button.disabled=loadingLater129;
  button.textContent=loadingLater129?"Öffne Dokumente …":later129.size+(later129.size===1?" weitere Datei öffnen":" weitere Dateien öffnen");
}

async function loadLater129(){
  if(loadingLater129||!later129.size)return;
  loadingLater129=true;
  notifyLater129();
  const scope=toolkitDocumentVersionScope();
  const active=wh[_u]?.documents().find(doc=>doc.active)?.id,area=_u;
  try{
    for(const [id,row] of later129){
      if(scope!==toolkitDocumentVersionScope())break;
      try{
        const app=wh[row.workspace];
        const exists=()=>app.documents().some(item=>item.id===row.originalId);
        if(!exists()&&row.workspace==="writer"&&queuedDrafts88.has(row.originalId))materialize88(row.originalId);
        if(!exists()){
          const snapshot=(await readBatch119([id])).get(id);
          if(scope!==toolkitDocumentVersionScope()||!later129.has(id))break;
          checkSnapshot119(snapshot,row);
          if(!exists()){
            const background=row.workspace==="text"||row.workspace==="writer"&&/\.kwrite$/iu.test(snapshot.data?.name??"");
            const restored=await waitForTab119(row,{slot:vh},true,PG({...snapshot,order:row.order},{preserveId:true,activate:false,background}));
            if(!restored)continue;
            if(restored!==row.originalId)throw Error("Abweichende Datei");
            if(row.pending&&app.applyPending)app.applyPending(restored,snapshot.data);
            resumeView88(row.workspace,restored,row.view88);
          }
        }
        toolkitSessionKept.add(id);
        if(row.autosave76===true)await toolkitDocumentAutosave.resume(row.workspace,row.originalId);
      }catch{problem119(row,{slot:vh},true,"Die lokale Sicherung lässt sich nicht öffnen.")}
      finally{later129.delete(id)}
      await yield88();
    }
    if(scope!==toolkitDocumentVersionScope())return;
    if(_u===area&&active&&wh[area].documents().some(doc=>doc.id===active))wh[area].openDocument(active,{focus:false});
    await hk();
  }catch(error){ywe(error.message)}
  finally{loadingLater129=false;notifyLater129();notify119()}
}
document.addEventListener("kulinna:account-change",()=>{later129.clear();notifyLater129()});

// Reconnect by the original capability. Never infer a new link from a filename.
function reconnect129(record,status){
  const handle=record.browserFileHandle;
  if(!handle||gy()||record.exists!==false||record.browserArchivePreferred)return [];
  return [{icon:"refresh-cw",label:"Original erneut verbinden",action:async()=>{
    try{
      if(handle.requestPermission&&await handle.requestPermission({mode:"read"})!=="granted"){
        status("Zugriff nicht erlaubt. Die lokale Sicherung bleibt erhalten.");
        return;
      }
      const result=await toolkitResolveLinkedLocation(record,record);
      if(!result?.exists){
        status("Original nicht erreichbar. Schließe das Laufwerk an und versuche es erneut.");
        return;
      }
      document.dispatchEvent(new Event("kulinna:archive-changed"));
      P1("Original wieder verfügbar.");
    }catch(error){status(error.message)}
  }}];
}

function localFileActions129(record,status){
  if(!record.nativeFileId&&!record.browserFileHandle)return [];
  if(!(record.blob instanceof Blob)||record.autosaveOnly82)return reconnect129(record,status);
  return [...reconnect129(record,status),{icon:"download",label:"Lokale Sicherung herunterladen",action:async()=>{
    try{
      const latest=await Br("documents",record.id);
      if(!(latest?.blob instanceof Blob)||latest.modified!==record.modified){
        status("Die Sicherung hat sich geändert. Öffne das Menü erneut.");
        return;
      }
      const filename=toolkitHomeName(latest,true);
      const dot=filename.lastIndexOf(".");
      const name=dot>0?filename.slice(0,dot)+" – Sicherung"+filename.slice(dot):filename+" – Sicherung";
      await Jf(latest.blob,name);
    }catch(error){status(error.message)}
  }}];
}
