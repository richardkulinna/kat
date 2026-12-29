// Only positions in currently open tabs. No text, titles or document trees are cached.
var marks118=[];
function remember118(point,edit=false){
  if(!marks118||!point.id||document.body.dataset.overview)return;
  const last=marks118[0],now=Date.now();
  point.at=now;
  point.edit=edit;
  if(last?.area===point.area&&last.id===point.id){
    if(last.anchor===point.anchor&&last.head===point.head||
        edit&&last.edit&&now-last.at<1400&&Math.abs(last.head-point.head)<3)marks118.shift();
  }
  marks118.unshift(point);
  if(marks118.length>12)marks118.pop();
}
function trackWriter118(doc,tr){
  if(!marks118||!doc||!doc.editor||!tr.docChanged&&!tr.selectionSet)return;
  const id=doc.documentId;
  if(tr.docChanged){
    for(const entry of marks118)if(entry.area==="writer"&&entry.id===id){
      entry.anchor=tr.mapping.map(entry.anchor);
      entry.head=tr.mapping.map(entry.head);
    }
  }
  if(tr.docChanged&&doc===De&&_u==="writer"&&!doc.placeholder){
    const {anchor,head}=tr.selection;
    remember118({area:"writer",id,anchor,head,zoom:kh},true);
  }
}
function trackCode118(update){
  if(!marks118||!nt||!update.docChanged)return;
  const id=nt.id;
  for(const entry of marks118)if(entry.area==="text"&&entry.id===id){
    entry.anchor=update.changes.mapPos(Math.min(update.startState.doc.length,entry.anchor),1);
    entry.head=update.changes.mapPos(Math.min(update.startState.doc.length,entry.head),1);
  }
  if(_u==="text"){
    const {anchor,head}=update.state.selection.main;
    remember118({area:"text",id,anchor,head,zoom:bB},true);
  }
}
function keepPlace118(){
  if(!marks118||document.body.dataset.overview||document.querySelector("dialog:modal"))return;
  const area=_u;
  if(area==="writer"&&De&&!De.placeholder){
    const {anchor,head}=De.editor.state.selection;
    remember118({area,id:De.documentId,anchor,head,zoom:kh});
  }else if(area==="text"&&nt){
    const {anchor,head}=zn.state.selection.main;
    remember118({area,id:nt.id,anchor,head,zoom:bB});
  }else if(area==="data"&&ve?.selected){
    const {row,column}=ve.selected,base=ve.anchor||ve.selected;
    remember118({area,id:ve.id,anchor:base.row*80+base.column,head:row*80+column,zoom:Oh});
  }else if(area==="slides"&&zi&&ze?.slides?.[Jr]){
    remember118({area,id:zi,anchor:ze.slides[Jr].id,head:La,zoom:c0,ids:[...na]});
  }
}
function placeLabel118(entry){
  const {area,id,anchor,head}=entry;
  if(area==="text"){
    const doc=wi.find(file=>file.id===id);
    if(!doc)return;
    const text=(doc===nt?zn.state:doc.state).doc;
    if(Math.max(anchor,head)>text.length)return;
    const line=text.lineAt(head);
    const start=Math.max(line.from,head-16);
    const quote=text.sliceString(start,Math.min(line.to,start+52)).trim();
    return "Zeile "+line.number+(quote?" · "+(start>line.from?"…":"")+quote:"");
  }
  if(area==="writer"){
    const doc=Ui.find(file=>file.documentId===id)?.editor.state.doc;
    if(!doc||Math.max(anchor,head)>=doc.content.size||!doc.resolve(anchor).parent.inlineContent||!doc.resolve(head).parent.inlineContent)return;
    const pos=doc.resolve(Math.min(anchor,head)),start=Math.max(pos.start(),pos.pos-16);
    const quote=doc.textBetween(start,Math.min(doc.content.size,start+48)," ").trim()||doc.textBetween(Math.max(0,start-42),start," ").trim();
    return quote?(start>pos.start()?"…":"")+quote:"Position "+head;
  }
  if(area==="data"){
    const label=pos=>Ma(Math.floor(pos/80),pos%80);
    return anchor===head?"Zelle "+label(head):"Bereich "+label(anchor)+" – "+label(head);
  }
  if(area==="slides"){
    const slide=zi===id?ze.slides.findIndex(s=>s.id===anchor):-1;
    return slide>=0?"Folie "+(slide+1):"Folienposition";
  }
}
function goToPlace118(entry,target){
  const {area,id,anchor,head,zoom}=entry;
  target.querySelector('[role=tab]').click();
  let attempts=0;
  function restore(){
    if(document.querySelector("dialog:modal")||!target.isConnected)return;
    if(_u!==area||target.querySelector('[role=tab]')?.getAttribute("aria-selected")!=="true"){
      if(++attempts<4)requestAnimationFrame(restore);
      return;
    }
    if(area==="writer"&&De?.documentId===id){
      const view=De.editor.view;
      if(!placeLabel118(entry))return;
      if(kh!==zoom)iA(zoom);
      const {state}=view;
      view.dispatch(state.tr.setSelection(jt.create(state.doc,anchor,head)).setMeta("addToHistory",false).scrollIntoView());
      view.focus();
    }else if(area==="text"&&nt?.id===id){
      if(!placeLabel118(entry))return;
      if(zoom!==bB){bB=zoom;Cve()}
      zn.dispatch({selection:{anchor,head},effects:Dt.scrollIntoView(head,{y:"center"})});
      zn.focus();
    }else if(area==="data"&&ve?.id===id){
      if(Oh!==zoom)snn(1,{percent:zoom});
      toolkitDataSelections.delete(ve);
      ve.anchor={row:Math.floor(anchor/80),column:anchor%80};
      L1(Math.floor(head/80),head%80,true);
      document.getElementById("data-scroll")?.focus({preventScroll:true});
    }else if(area==="slides"&&zi===id){
      const index=ze.slides.findIndex(s=>s.id===anchor);
      if(index<0)return;
      Cy(index);
      const contains=value=>yt().objects.some(obj=>obj.id===value);
      for(const value of entry.ids)if(contains(value))na.add(value);
      if(contains(head))$O(head);
      if(c0!==zoom)R3(zoom);
    }
  }
  restore();
}
function places118(){
  if(document.querySelector("dialog:modal")||toolkitIsWebsitePreview()||window!==top)return;
  keepPlace118();
  toolkitStopDocumentPeek();
  const dialog=Po("dialog");
  dialog.id="places118";
  dialog.setAttribute("aria-labelledby","title118");
  const heading=Po("h2","Letzte Bearbeitungsstellen");
  heading.id="title118";
  const list=Po("div","","locations118");
  const close=Po("button","Schließen");
  close.type="button";
  close.onclick=()=>dialog.close();
  const reset=Po("button","Liste leeren");
  reset.type="button";
  reset.onclick=()=>{marks118=[];dialog.close()};
  const rows=[...document.querySelectorAll("#global-document-tabs [data-document-id]")];
  const visible=[];
  for(const entry of marks118){
    const {id,area}=entry;
    const row=rows.find(node=>node.dataset.documentId===id&&node.dataset.appAppearance===area);
    if(!row)continue;
    const label=placeLabel118(entry);
    if(!label||visible.some(e=>e.area===area&&e.id===id&&e.anchor===entry.anchor&&e.head===entry.head))continue;
    visible.push(entry);
    const button=Po("button");
    button.type="button";
    button.innerHTML=toolkitTabLogo(area);
    const caption=Po("span");
    caption.append(Po("strong",row.querySelector('[role=tab]')?.getAttribute("aria-label")||"Unbenannt"),Po("small",label));
    button.append(caption,Po("small",Math.round(entry.zoom)+" %"));
    button.onclick=()=>{
      if(!row.isConnected||row.dataset.documentId!==id){dialog.close();return}
      dialog.close();
      goToPlace118(entry,row);
    };
    list.append(button);
  }
  marks118=visible;
  const controls=Po("footer");
  if(visible.length)controls.append(reset);
  controls.append(close);
  dialog.append(heading,Po("p",visible.length?"Offene Dokumente in diesem Fenster · Alt + F8":"Wähle zuerst Text in Write oder Code, eine Zelle in Data oder eine Folie in Present."),list,controls);
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
}
if(window===top){
  function selected(){
    if(_u==="writer"&&De&&!De.editor.state.selection.empty||_u==="text"&&nt&&!zn.state.selection.main.empty)keepPlace118();
  }
  window.addEventListener("pointerup",e=>{
    if(e.target.closest?.(".ProseMirror,.cm-content"))queueMicrotask(selected);
  },true);
  window.addEventListener("keyup",e=>{
    if(e.key==="Shift"&&e.target.closest?.(".ProseMirror,.cm-content"))selected();
  },true);
  window.addEventListener("pointerdown",e=>{
    if(e.target.closest?.("#global-document-tabs,#at-rail,#toolkit-open-documents,.workspace-switch"))keepPlace118();
  },true);
  window.addEventListener("keydown",event=>{
    if(event.isComposing||event.defaultPrevented)return;
    if(event.key==="F8"&&event.altKey&&!event.ctrlKey&&!event.shiftKey&&!event.metaKey){
      if(document.querySelector("dialog:modal"))return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if(!event.repeat)places118();
    }else if(event.key==="F8"||event.ctrlKey&&["Tab","Backquote"].includes(event.code))keepPlace118();
  },true);
  document.addEventListener("kulinna:account-change",()=>{marks118=[];document.getElementById("places118")?.close()});
}
