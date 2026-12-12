function docs75Size(bytes) {
  const scale=bytes>=1073741824?3:bytes>=1048576?2:bytes>=1024?1:0;
  const amount=bytes/1024**scale;
  return amount.toLocaleString("de-DE",{maximumFractionDigits:scale?2:0})+" "+["Byte","KiB","MiB","GiB"][scale];
}
function docs75Feedback(text) {
  const hint=document.getElementById("home-feedback");
  if(hint&&document.body.dataset.activeWorkspace==="home")hint.textContent=text;
}
function docs75BindSize(row,main,record) {
  main.setAttribute("aria-keyshortcuts","Space Control+A Meta+A Control+Space Meta+Space");
  if(!(record.blob instanceof Blob))return;
  const detail=docs75Size(record.blob.size);
  main.removeAttribute("title");
  const status=main.querySelector(".toolkit-home-file-status");
  if(status){
    const size=document.createElement("span");
    size.textContent=detail;
    size.style.display="block";
    size.style.whiteSpace="normal";
    size.style.overflowWrap="anywhere";
    status.append(size);
  }
}
let docs75Summary,docs75Pending=false,docs75Drag;
function docs75QueueSummary() {
  if(!docs75Summary||docs75Pending)return;
  docs75Pending=true;
  queueMicrotask(()=>{
    docs75Pending=false;
    const picked=toolkitLocalArchiveRows().filter(row=>row.hasAttribute("data-toolkit-file-selected")&&!row.closest("[hidden]"));
    const sizes=picked.map(row=>toolkitRowRecords.get(row)?.()?.blob?.size).filter(Number.isFinite);
    const total=sizes.length?docs75Size(sizes.reduce((a,b)=>a+b,0)):"";
    docs75Summary.textContent=picked.length?picked.length+" ausgewählt"+(total?" · "+total:"")+
      (sizes.length<picked.length?" · Größe teils unbekannt":""):"";
  });
}
function docs75Install(heading) {
  const list=document.getElementById("home-archived-documents");
  if(!heading||!list)return;
  const summary=document.createElement("strong");
  summary.id="docs75-summary";
  summary.setAttribute("role","status");
  summary.setAttribute("aria-live","polite");
  heading.before(summary);docs75Summary=summary;
  summary.title="Strg+A wählt alle Dateien. Umschalt und Pfeiltasten erweitern die Auswahl. Esc hebt sie auf.";
  new MutationObserver(docs75QueueSummary).observe(list,{childList:true});
  docs75QueueSummary();
  list.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||event.altKey||!toolkitLargeExplorer()||toolkitHistory.busy||toolkitRemovingRows)return;
    const button=event.target.closest(".home-document-open");
    if(!button)return;
    const rows=toolkitLocalArchiveRows().filter(row=>row.getClientRects().length);
    const current=rows.indexOf(button.closest("[data-toolkit-selectable-file]"));
    if(current<0)return;
    const order=rows.map(row=>row.dataset.toolkitSelectableFile);
    const selected=order.filter(id=>toolkitLocalSelectedFiles.has(id));
    const key=event.key,mod=event.ctrlKey||event.metaKey;
    let index=current,next;
    if(mod&&key.toLowerCase()==="a"&&!event.shiftKey)next=order;
    else if(key==="Escape"&&!mod&&selected.length)next=[];
    else if(key===" "&&mod&&!event.shiftKey){
      if(event.repeat){event.preventDefault();return}
      const id=order[current];
      next=selected.includes(id)?selected.filter(v=>v!==id):[...selected,id];
    }else if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(key)){
      const down=key==="ArrowDown",up=key==="ArrowUp";
      if(key==="Home")index=0;
      else if(key==="End")index=rows.length-1;
      else if(up||down){
        const origin=rows[current].getBoundingClientRect();
        let best=Infinity;
        rows.forEach((row,i)=>{
          const box=row.getBoundingClientRect(),dy=(box.top-origin.top)*(down?1:-1);
          if(dy<=1)return;
          const distance=dy*10000+Math.abs(box.left-origin.left);
          if(distance<best){best=distance;index=i}
        });
      }else index=Math.max(0,Math.min(rows.length-1,current+(key==="ArrowRight"?1:-1)));
      if(event.shiftKey)next=toolkitSelectionRange(list,null,order,order[index],order[current],selected,event);
      else if(!mod)next=[order[index]];
    }else return;
    event.preventDefault();event.stopImmediatePropagation();
    toolkitStopDocumentPeek();
    if(next){
      if(!event.shiftKey)toolkitRememberSelectionAnchor(list,null,next.length?order[index]:null);
      toolkitRememberSelection(selected,next);
      toolkitLocalSelectedFiles.clear();
      for(const id of next)toolkitLocalSelectedFiles.add(id);
      for(const row of rows)toolkitPaintLocalFileSelection(row);
    }
    if(index!==current)rows[index].querySelector(".home-document-open")?.focus();
  },true);
}
function docs75StartDrag(main,id){
  const selection=toolkitLocalArchiveRows().filter(row=>row.hasAttribute("data-toolkit-file-selected")&&row.getClientRects().length)
    .map(row=>row.dataset.toolkitSelectableFile);
  const drag={id,ids:selection.includes(id)?selection:[id]};
  docs75Drag=drag;
  main.addEventListener("dragend",()=>{if(docs75Drag===drag)docs75Drag=null},{once:true});
}
async function docs75Drop(record,to,move,status) {
  const drag=docs75Drag;
  docs75Drag=null;
  if(!drag||drag.id!==record.id||drag.ids.length<2)return move(record,to);
  let count=0;
  await toolkitDocumentsMutate((entries,folders)=>{
    if(to&&!folders.has(to))throw new Error("Der Zielordner wurde inzwischen entfernt.");
    const files=new Map(entries.filter(item=>item.kind!=="folder").map(item=>[item.id,item]));
    const changes=[];
    for(const id of drag.ids){
      const entry=files.get(id);
      if(!entry||!(entry.blob instanceof Blob||entry.nativeFileId||entry.browserFileHandle))throw toolkitHistoryConflict();
      if((entry.folder??"")!==to)changes.push([id,{...entry,folder:to}]);
    }
    count=changes.length;
    return changes;
  });
  status(count?(count===1?"1 Datei":count+" Dateien")+" verschoben. Rückgängig mit Strg+Z.":"Alle Dateien liegen bereits im Zielordner.");
}
