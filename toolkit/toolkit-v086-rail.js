// Folder entries travel with the ordered app bar through settings, sync and undo.
// Workspace IDs exposed to editors are always flattened before use.
function folder86(id){
  if(typeof id!=="string"||!id.startsWith("folder86:"))return null;
  const [,list,...rest]=id.split(":");
  const apps=list.split(","),name=rest.join(":").trim();
  if(!name||name.length>36||apps.length>12||new Set(apps).size!==apps.length||
      !apps.every(app=>["writer","slides","data","design","motion","pdf","text","references","invoice","boards","notes","flow"].includes(app)))return null;
  return {apps,name};
}
function members86(id){return folder86(id)?.apps||[id]}
function folderKey86(name,ids){return "folder86:"+ids.join(",")+":"+name}
function railMark86(id){
  const mark=document.createElementNS("http://www.w3.org/2000/svg","svg");
  mark.setAttribute("viewBox","0 0 128 128");
  mark.setAttribute("aria-hidden","true");
  mark.classList.add("module-mark");
  mark.innerHTML=toolkitIconLayers(id);
  return mark;
}
function folderEditor86(entries,selected,label,save){
  const old=folder86(selected);
  const dlg=Po("dialog","","folder-editor86");
  dlg.setAttribute("aria-label","App-Ordner bearbeiten");
  const name=Po("input");
  name.maxLength=36;
  name.value=old?.name||"Neuer Ordner";
  name.setAttribute("aria-label","Ordnername");
  const grid=Po("div","","folder-list86");
  const available=[...new Set([...entries.flatMap(members86),"writer","slides","data","design","motion","pdf","text","references","invoice","boards","notes","flow"])];
  for(const id of available){
    if(id.startsWith("separator:"))continue;
    const row=Po("label"), box=Po("input");
    box.type="checkbox";box.value=id;box.checked=old?old.apps.includes(id):selected===id;
    row.append(box,railMark86(id),label(id));grid.append(row);
  }
  const msg=Po("p");msg.setAttribute("role","status");
  function close(){dlg.close()}
  function action86(text,fn){
    const button=Po("button",text);button.type="button";button.onclick=fn;dlg.append(button);
  }
  dlg.append(Po("h2","App-Ordner"),name,Po("p","Ausgewählte Apps wechseln in diesen Ordner. Entfernte Apps erscheinen einzeln."),grid,msg);
  action86("Abbrechen",close);
  if(old)action86("Auflösen",()=>{
    if(entries.length+old.apps.length-1>31){msg.textContent="Entferne zuerst einen Trenner.";return}
    save(entries.flatMap(e=>e===selected?old.apps:e),old.apps[0]);close();
  });
  action86("Übernehmen",()=>{
    const chosen=[...grid.querySelectorAll("input:checked")].map(b=>b.value);
    const title=name.value.trim();
    if(!title||!chosen.length){msg.textContent="Bitte Name und mindestens eine App auswählen.";return}
    if(entries.some(id=>id!==selected&&folder86(id)?.name.toLowerCase()===title.toLowerCase())){
      msg.textContent="Dieser Ordnername ist bereits vergeben.";return;
    }
    const key=folderKey86(title,chosen), next=[];
    let inserted=false;
    for(const entry of entries){
      const group=folder86(entry);
      const rest=members86(entry).filter(id=>!chosen.includes(id));
      if(old?entry===selected:!inserted&&rest.length!==members86(entry).length){
        next.push(key);inserted=true;
      }
      if(group&&entry!==selected&&rest.length)next.push(folderKey86(group.name,rest));
      else next.push(...rest);
    }
    if(!inserted)next.push(key);
    if(next.length>31){msg.textContent="Entferne zuerst einen Trenner.";return}
    save(next,key);close();
  });
  dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal();name.select();
}
function tourRail86(grid,nav){
  const ids=["boards","notes","flow"];
  const layout=nav.toolkitAppLayout();
  const all=[...new Set([...layout,...[...nav.toolkitMenuLayout().slice(2),...ids].filter(id=>!id.startsWith("separator:")&&!layout.flatMap(members86).includes(id))])];
  grid.classList.add("tour86");
  for(const entry of all){
    const row=Po("div","","tour-row86"), label=Po("label"), box=Po("input");
    const title=nav.label86(entry);
    box.type="checkbox";box.value=entry;box.checked=layout.includes(entry);
    label.append(box,entry.startsWith("separator:")?Po("span","—"):railMark86(members86(entry)[0]),title);
    row.append(label);
    for(const dir of [-1,1]){
      const move=Po("button",dir<0?"↑":"↓");move.type="button";
      move.setAttribute("aria-label",title+(dir<0?" nach oben":" nach unten"));
      move.onclick=()=>{
        const other=dir<0?row.previousElementSibling:row.nextElementSibling;
        if(!other)return;
        if(dir<0)other.before(row);else other.after(row);
        move.focus();
      };
      row.append(move);
    }
    grid.append(row);
  }
}
