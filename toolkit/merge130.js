// ProseMirror spans can only represent a rectangle. Keep non-rectangular cells as
// editable members of a group, including their own paragraphs, marks and borders.
function groupAttributes130(group) {
  if(typeof group?.id!=='string'||!/^[a-f0-9-]{36}$/.test(group.id)||!Array.isArray(group.inside))return {};
  return {group130:{id:group.id,inside:toolkitTableSides.filter(side=>group.inside.includes(side))}};
}

let pick130;
function clearPick130() {
  pick130?.marks.forEach(mark=>mark.remove());
  pick130=null;
}
function selectedGroup130() {
  const editor=De?.editor;
  if (!editor || editor.isDestroyed)return null;
  const doc=editor.state.doc;
  if (pick130?.doc===doc && pick130.editor===editor)return {...pick130};
  const active=Ert(editor);
  if (!active)return null;
  const {tableStart}=active.rect;
  const offsets=new Set(toolkitWriterTablePositions(editor,false).map(({offset})=>offset-tableStart));
  return {editor,doc,tableStart,offsets};
}
document.addEventListener('pointerdown',event=>{
  if(event.target.closest?.('#table-gear130'))return;
  const cell=event.target.closest?.('.writer-document :is(td,th)');
  if(!cell || event.button!==0 || !(event.ctrlKey||event.metaKey))return clearPick130();
  const editor=De?.editor;
  if(!editor?.isEditable || !editor.view.dom.contains(cell))return clearPick130();
  const {doc}=editor.state;
  const pos=doc.resolve(editor.view.posAtDOM(cell,0));
  if(!['tableCell','tableHeader'].includes(pos.parent.type.name))return;
  const tableStart=pos.start(pos.depth-2),offset=pos.before()-tableStart;
  if(pick130?.doc!==doc||pick130.tableStart!==tableStart) {
    clearPick130();
    pick130={editor,doc,tableStart,offsets:new Set(),marks:new Map()};
  }
  event.preventDefault();
  event.stopPropagation();
  if(pick130.offsets.delete(offset)){
    pick130.marks.get(offset)?.remove();
    pick130.marks.delete(offset);
    return;
  }
  pick130.offsets.add(offset);
  // An external overlay keeps selection markers out of saved or copied HTML.
  const rect=cell.getBoundingClientRect();
  const mark=document.createElement('span');
  mark.setAttribute('aria-hidden','true');
  Object.assign(mark.style,{position:'fixed',pointerEvents:'none',zIndex:'190',
    top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',height:rect.height+'px',
    outline:'2px solid var(--toolkit-selection-accent,#457cf9)',outlineOffset:'-2px',
    background:'color-mix(in srgb,var(--toolkit-selection-accent,#457cf9) 22%,transparent)'});
  document.body.append(mark);
  pick130.marks.set(offset,mark);
},true);
document.addEventListener('keydown',event=>{if(pick130 && !event.ctrlKey && !event.metaKey && event.key!=='Tab')clearPick130()});
document.addEventListener('scroll',clearPick130,true);
window.addEventListener('resize',clearPick130);
document.addEventListener('kulinna:workspace-changed',clearPick130);
document.addEventListener('kulinna:documents',clearPick130);

function changeGroup130(picked,action) {
  clearPick130();
  if(!picked || picked.editor!==De?.editor || picked.editor.isDestroyed || picked.editor.state.doc!==picked.doc)return $r("Wähle die Zellen erneut.");
  const {editor,doc,tableStart,offsets}=picked;
  const table=doc.nodeAt(tableStart-1),map=So.get(table);
  if(!offsets.size)return $r("Wähle eine Tabellenzelle.");
  const first=offsets.values().next().value;
  const groupOf=off=>table.nodeAt(off).attrs.kulinnaCell?.group130?.id;
  const ids=new Set([...offsets].map(groupOf).filter(Boolean));
  if(action==='split'){
    if(!ids.size) {
      if(!editor.chain().setCellSelection({anchorCell:tableStart+first,headCell:tableStart+first}).splitCell().run())return $r("Diese Zelle ist bereits einzeln.");
      editor.commands.focus();
      return;
    }
    const tr=editor.state.tr;
    for(const off of new Set(map.map)){
      if(!ids.has(groupOf(off)))continue;
      const attrs=table.nodeAt(off).attrs;
      const {group130,...format}=attrs.kulinnaCell;
      tr.setNodeMarkup(tableStart+off,undefined,{...attrs,kulinnaCell:format});
    }
    editor.view.dispatch(tr);
    editor.commands.focus();
    return;
  }
  if(ids.size)return $r("Teile den bestehenden Verbund vor dem erneuten Verbinden.");
  if(offsets.size<2)return $r("Wähle mit Strg + Klick mindestens zwei benachbarte Zellen.");
  const selected=new Set();
  for(let i=0;i<map.map.length;i++)if(offsets.has(map.map[i]))selected.add(i);
  const width=map.width;
  const neighbors=i=>[i-width,i%width===width-1?-1:i+1,i+width,i%width===0?-1:i-1];
  const visited=new Set([selected.values().next().value]);
  let left=width,right=0,top=map.height,bottom=0;
  for(const i of visited){
    left=Math.min(i%width,left);right=Math.max(i%width,right);
    top=Math.min(Math.floor(i/width),top);bottom=Math.max(Math.floor(i/width),bottom);
    for(const n of neighbors(i))if(selected.has(n))visited.add(n);
  }
  if(visited.size!==selected.size)return $r("Die Zellen müssen über gemeinsame Kanten verbunden sein.");
  if((right-left+1)*(bottom-top+1)===selected.size){
    const anchorCell=tableStart+map.map[top*width+left],headCell=tableStart+map.map[bottom*width+right];
    if(!editor.chain().setCellSelection({anchorCell,headCell}).mergeCells().run())return $r("Diese Auswahl lässt sich nicht verbinden.");
    editor.commands.focus();
    return;
  }
  if(selected.size!==offsets.size)return $r("Teile rechteckige Zellen vor dem Verbinden einer freien Form.");
  const id=crypto.randomUUID(),tr=editor.state.tr;
  for(const i of selected){
    const off=map.map[i],attrs=table.nodeAt(off).attrs;
    const adjacent=neighbors(i);
    const inside=toolkitTableSides.filter((side,index)=>selected.has(adjacent[index]));
    tr.setNodeMarkup(tableStart+off,undefined,{...attrs,kulinnaCell:{borders:{},...attrs.kulinnaCell,group130:{id,inside}}});
  }
  editor.view.dispatch(tr);
  editor.commands.focus();
}

let contextCells130;
window.addEventListener('pointerdown',event=>{
  if(event.button===2&&event.target.closest?.('.writer-document :is(td,th)'))contextCells130=selectedGroup130();
  else contextCells130=null;
},true);
window.addEventListener('contextmenu',event=>{
  const cell=event.target.closest?.('.writer-document :is(td,th)');
  if (!cell||event.target.closest?.(".writer-image-object")||event.shiftKey||!De?.editor?.isEditable||!De.editor.view.dom.contains(cell))return;
  const editor=De.editor;
  const doc=editor.state.doc;
  const pos=doc.resolve(editor.view.posAtDOM(cell,0));
  if(!['tableCell','tableHeader'].includes(pos.parent.type.name))return;
  const tableStart=pos.start(pos.depth-2),offset=pos.before()-tableStart;
  let picked=contextCells130??selectedGroup130();
  if(picked?.doc!==doc||picked.tableStart!==tableStart||!picked.offsets.has(offset)) {
    picked={doc,editor,tableStart,offsets:new Set([offset])};
    editor.commands.setTextSelection(pos.pos+1);
  }
  contextCells130=null;
  event.preventDefault();
  event.stopImmediatePropagation();
  sd({x:event.clientX,y:event.clientY,anchor:cell,restoreFocus:editor.view.dom,items:[
    {label:"Zusammenlegen",icon:"plus",disabled:picked.offsets.size<2,action:()=>changeGroup130(picked,'merge')},
    {label:"Teilen",icon:"minus",action:()=>changeGroup130(picked,'split')},
    null,
    ...objectClipboard131(editor,tableStart-1,doc.nodeAt(tableStart-1)).slice(0,2).map(item=>({...item,label:"Tabelle "+item.label.toLowerCase()})),
    {label:"Zellfarben",icon:"palette",action:()=>tableColors130("writer")},
    {label:"Rahmen und Linien",icon:"table",action:()=>toolkitWriterFormatTable(true)},
    {label:"Zellgröße",icon:"settings",action:()=>dimensions86("writer")},
    {label:"Tabellenvorlage",icon:"table",action:()=>toolkitWriterFormatTable(false)},
    null,
    ...["copy","cut","paste"].map((cmd,i)=>({label:["Kopieren","Ausschneiden","Einfügen"][i],icon:cmd,action:()=>{
      editor.view.focus();
      if(!document.execCommand(cmd))$r("Verwende "+["Strg+C","Strg+X","Strg+V"][i]+".");
    }}))
  ].slice(0,picked.marks?2:undefined)});
},true);
