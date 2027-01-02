// Keep table gestures in the editor transaction history.
(()=>{
  let hold, blockMenuUntil=0;
  const marker=document.createElement("div");
  marker.style.cssText="position:fixed;z-index:2147483640;pointer-events:none;background:var(--toolkit-selection-accent,#0c7ffb);border-radius:1px";
  function stop(){
    hold=null;
    marker.remove();
  }
  function tableAt(cell){
    const editor=De?.editor;
    if(!editor?.isEditable||!editor.view.dom.contains(cell))return;
    const doc=editor.state.doc,p=doc.resolve(editor.view.posAtDOM(cell,0));
    if(!["tableCell","tableHeader"].includes(p.parent.type.name))return;
    const start=p.start(p.depth-2),node=doc.nodeAt(start-1),map=So.get(node);
    const offset=p.before()-start;
    return {editor,doc,node,start,map,offset,...map.findCell(offset)};
  }
  window.addEventListener("pointerdown",e=>{
    stop();
    if(e.button!==2||e.shiftKey)return;
    blockMenuUntil=0;
    const cell=e.target.closest?.(".writer-document :is(td,th)");
    if(!cell)return;
    const info=tableAt(cell);
    if(!info)return;
    const selected=selectedGroup130(), indices=[];
    if(selected?.tableStart===info.start && selected.offsets.has(info.offset)){
      info.map.map.forEach((v,i)=>{if(selected.offsets.has(v))indices.push(i)});
    }
    const rows=indices.map(i=>Math.floor(i/info.map.width)),cols=indices.map(i=>i%info.map.width);
    hold={...info,x:e.clientX,y:e.clientY,id:e.pointerId,table:cell.closest("table"),rows,cols};
  },true);
  window.addEventListener("pointermove",e=>{
    const h=hold;
    if(!h||e.pointerId!==h.id)return;
    if(!(e.buttons&2)||h.editor.state.doc!==h.doc||!h.table.isConnected)return stop();
    const dx=Math.abs(e.clientX-h.x),dy=Math.abs(e.clientY-h.y);
    if(!h.axis && Math.max(dx,dy)<6)return;
    if(!h.axis){
      JU?.(false); // Some browsers open the context menu on button-down.
      const fullRows=h.cols.length&&new Set(h.cols).size===h.map.width;
      const fullCols=h.rows.length&&new Set(h.rows).size===h.map.height;
      h.axis=fullRows&&!fullCols?"y":fullCols&&!fullRows?"x":dx>dy?"x":"y";
    }
    const vertical=h.axis==="y",key=vertical?"top":"left",size=vertical?"height":"width";
    let cell=document.elementFromPoint(e.clientX,e.clientY)?.closest("td,th");
    // Editor handles and decorations may sit above a cell near the edge.
    if(cell?.closest("table")!==h.table){
      const inBox=el=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
      if(inBox(h.table)){
        const row=Array.from(h.table.rows).find(inBox);
        cell=row&&Array.from(row.cells).find(inBox);
      }
    }
    h.to=null;
    if(cell?.closest("table")!==h.table){marker.remove();return}
    const target=tableAt(cell);
    if(!target||target.start!==h.start)return;
    const box=cell.getBoundingClientRect(),tableBox=h.table.getBoundingClientRect();
    const after=(vertical?e.clientY:e.clientX)>box[key]+box[size]/2;
    h.to=after?target[vertical?"bottom":"right"]:target[key];
    const edge=box[key]+(after?box[size]:0);
    Object.assign(marker.style,{top:(vertical?edge-1:tableBox.top)+"px",left:(vertical?tableBox.left:edge-1)+"px",
      width:(vertical?tableBox.width:2)+"px",height:(vertical?2:tableBox.height)+"px"});
    if(!marker.isConnected)document.body.append(marker);
    e.preventDefault();
  },true);
  window.addEventListener("pointerup",e=>{
    const h=hold;
    if(!h||e.pointerId!==h.id)return;
    stop();
    if(!h.axis)return;
    blockMenuUntil=performance.now()+400;
    e.preventDefault();e.stopImmediatePropagation();
    if(h.to==null||De?.editor!==h.editor||h.editor.state.doc!==h.doc)return;
    const vertical=h.axis==="y",n=vertical?h.map.height:h.map.width;
    const selected=new Set(vertical?h.rows:h.cols);
    if(!selected.size)selected.add(vertical?h.top:h.left);
    const original=Array.from({length:n},(_,i)=>i),move=original.filter(i=>selected.has(i));
    const order=original.filter(i=>!selected.has(i));
    order.splice(order.filter(i=>i<h.to).length,0,...move);
    if(order.every((x,i)=>x===i))return;
    const rows=Array.from({length:h.map.height},(_,i)=>h.node.child(i));
    // Never slice through a span or invalidate the interior edges of a free-form group.
    const groups=new Map();
    for(let i=0;i<h.map.map.length;i++){
      const offset=h.map.map[i],cell=h.node.nodeAt(offset),group=cell.attrs.kulinnaCell?.group130?.id;
      if(!group&&cell.attrs.colspan===1&&cell.attrs.rowspan===1)continue;
      const id=group||offset,old=vertical?Math.floor(i/h.map.width):i%h.map.width;
      const delta=order.indexOf(old)-old;
      if(groups.has(id)&&groups.get(id)!==delta)return $r("Diese Verschiebung würde verbundene Zellen trennen. Teile sie zuerst.");
      groups.set(id,delta);
    }
    const next=vertical?order.map(i=>rows[i]):rows.map((row,i)=>{
      const cells=[];
      for(const j of order){
        const off=h.map.map[i*h.map.width+j],rect=h.map.findCell(off);
        if(rect.top===i&&rect.left===j)cells.push(h.node.nodeAt(off));
      }
      return row.type.createChecked(row.attrs,cells,row.marks);
    });
    const updated=h.node.type.createChecked(h.node.attrs,next,h.node.marks);
    clearPick130();
    h.editor.view.dispatch(h.editor.state.tr.replaceWith(h.start-1,h.start-1+h.node.nodeSize,updated));
    h.editor.view.focus();
  },true);
  window.addEventListener("contextmenu",e=>{
    if((hold?.axis||performance.now()<blockMenuUntil)&&e.target.closest?.(".writer-document")){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  window.addEventListener("pointercancel",stop);
  window.addEventListener("blur",stop);
  window.addEventListener("keydown",e=>{if(e.key==="Escape")stop()});
})();
function resetTable131(picked){
  const {editor,doc,tableStart}=picked;
  if(De?.editor!==editor||editor.state.doc!==doc)return;
  const table=doc.nodeAt(tableStart-1),tr=editor.state.tr;
  table.forEach((row,r)=>{
    if(row.attrs.height86)tr.setNodeMarkup(tableStart+r,undefined,{...row.attrs,height86:null});
    row.forEach((cell,c)=>{
      if(cell.attrs.colwidth)tr.setNodeMarkup(tableStart+r+1+c,undefined,{...cell.attrs,colwidth:null});
    });
  });
  if(tr.docChanged)editor.view.dispatch(tr);
  editor.view.focus();
}

// Snap the edited trailing edge, in ruler units, without rounding untouched dimensions.
function snapTableSize131(editor,doc,start,map,row,column,w,h,width,height){
  if(editor?.isDestroyed||editor?.state.doc!==doc)return [w,h];
  const guides=layout86.manual101("writer");
  if(!guides)return [w,h];
  const offset=map.map[row*map.width+column],cell=editor.view.nodeDOM(start+offset);
  if(!cell?.isConnected||cell.colSpan>1||cell.rowSpan>1)return [w,h];
  const box=layout86.bounds101("writer",cell.getBoundingClientRect());
  function edge(axis,value,old,px,length,min){
    if(!value||value===old||!px||!length||!guides[axis]?.length)return value;
    const target=box[axis]+value*length/px;
    const snapped=layout86.guideSnap101("writer",axis,target,0,{altKey:false});
    if(!guides[axis].some(line=>Math.abs(line-snapped)<.001))return value;
    return Math.max(min,Math.min(4096,Math.round((snapped-box[axis])*px/length)));
  }
  return [edge("x",w,width,cell.offsetWidth,box.width,24),edge("y",h,height,cell.offsetHeight,box.height,12)];
}
