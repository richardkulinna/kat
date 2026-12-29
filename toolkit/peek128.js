// A peek is an inert view of an open tab. Only an explicit confirmation
// dispatches the same click as a regular tab activation.
const peek128=(()=>{
  const byTab=new WeakMap();
  const selector="#global-document-tabs [data-document-key] [role=tab]";
  const key=button=>button?.closest("[data-document-key]")?.dataset.documentKey;
  const tabs=()=>[...document.querySelectorAll(selector)].filter(b=>byTab.has(b)&&!b.disabled);
  let held,previous,touch,suppress,live;
  const allowed=()=>window===top&&!document.hidden&&!toolkitIsWebsitePreview()&&
    !document.body.dataset.overview&&!document.querySelector("dialog:modal")&&
    document.getElementById("toolkit-preferences")?.hidden;
  function end(confirm=false){
    const state=held;
    if(!state)return;
    held=null;
    state.button.removeAttribute("data-peeking128");
    toolkitStopDocumentPeek(state.button);
    if(live)live.textContent="";
    if(confirm&&state.button.isConnected&&key(state.button)===state.key&&allowed())
      state.button.click();
  }
  function begin(button,kind,id){
    if(!button?.isConnected||!byTab.has(button)||!allowed()||
       button.getAttribute("aria-selected")==="true")return false;
    const target=byTab.get(button)();
    if(!target||target.exists===false)return false;
    end();
    toolkitStopDocumentPeek();
    window.ktCancelRail118?.();
    const owner=held={button,kind,id,key:key(button)};
    button.dataset.peeking128="";
    toolkitShowDocumentPeek(button,byTab.get(button),null,0,true);
    const signal=toolkitActiveDocumentPeek?.controller.signal;
    if(!signal){end();return false}
    signal.addEventListener("abort",()=>{if(held===owner)end()},{once:true});
    return true;
  }
  function cancelKey(e){e.preventDefault();e.stopImmediatePropagation()}
  window.addEventListener("keydown",event=>{
    if(event.isComposing||event.defaultPrevented)return;
    const code=event.key;
    if(held){
      if(code==="Escape"||code==="Enter"){
        cancelKey(event);end(code==="Enter");return;
      }
      if(code==="ArrowLeft"||code==="ArrowRight"){
        cancelKey(event);
        const choices=tabs().filter(b=>b.getAttribute("aria-selected")!=="true");
        const index=choices.indexOf(held.button);
        if(choices.length>1)begin(choices[(index+(code==="ArrowLeft"?-1:1)+choices.length)%choices.length],held.kind,held.id);
        return;
      }
      if(code==="F9"){cancelKey(event);return}
      if(!["Alt","Shift","Control","Meta"].includes(code))end();
      return;
    }
    if(code!=="F9"||event.repeat||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!allowed())return;
    const candidates=tabs(),active=candidates.find(b=>b.getAttribute("aria-selected")==="true");
    if(!active)return;
    const others=candidates.filter(b=>b!==active);
    const target=others.find(b=>b===document.activeElement)||others.find(b=>key(b)===previous)||others[0];
    if(begin(target,"key"))cancelKey(event);
  },true);
  window.addEventListener("keyup",event=>{
    if(event.key==="F9"&&held?.kind==="key"){cancelKey(event);end()}
  },true);
  function clearTouch(){clearTimeout(touch?.timer);touch=null}
  function release(e){
    if(touch?.id===e.pointerId)clearTouch();
    if(held?.id===e.pointerId)end();
  }
  function stop(){clearTouch();end()}
  window.addEventListener("pointerdown",e=>{
    suppress=null;
    stop();
    if(!e.isPrimary||e.button!==0||!(e.target instanceof Element))return;
    const button=e.target.closest(selector);
    if(!button||button.getAttribute("aria-selected")==="true"||!allowed())return;
    const id=e.pointerId;
    if(e.pointerType==="touch"||e.pointerType==="pen"){
      const timer=setTimeout(()=>{
        touch=null;
        if(begin(button,"touch",id))suppress=button;
      },330);
      touch={timer,id,x:e.clientX,y:e.clientY};
    }else if(e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&begin(button,"mouse",id)){
      suppress=button;cancelKey(e);
    }
  },true);
  window.addEventListener("pointermove",e=>{
    if(touch?.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>9)clearTouch();
    if(!held||held.id!==e.pointerId)return;
    const next=document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);
    if(next&&next!==held.button)begin(next,held.kind,held.id);
  },true);
  for(const name of ["pointerup","pointercancel"])window.addEventListener(name,release,true);
  for(const name of ["contextmenu","mousedown","click","dragstart"])window.addEventListener(name,e=>{
    if(!suppress||!suppress.contains(e.target)||(name==="click"&&e.detail===0))return;
    cancelKey(e);
    if(name==="click")suppress=null;
  },true);
  window.addEventListener("blur",stop);
  document.addEventListener("visibilitychange",stop);
  function state128(local){
    if(!local)return {};
    const {workspace:area,id}=local;
    const info={};
    if(area==="writer"){
      const row=Ui.find(t=>t.documentId===id);
      if(!row||row.editor?.isDestroyed)return info;
      const {state,view}=row.editor,head=state.selection.head;
      info.version=state.doc;
      info.head=head;
      info.zoom=row===De?kh:row.zoom86;
      info.start=Math.floor(Math.max(0,head-1)/1200);
      const gaps=view.dom.querySelectorAll(".writer-page-spacer");
      if(view.dom.isConnected){
        let low=0,high=gaps.length;
        while(low<high){
          const mid=(low+high)>>1;
          if(view.posAtDOM(gaps[mid],0)<=head)low=mid+1;else high=mid;
        }
        info.label="Seite "+(low+1);
      }
    }else if(area==="slides"){
      const row=Pc.get(id);
      if(!row)return info;
      info.version=id===zi?ff:row.deckRevision;
      info.zoom=id===zi?c0:row.zoom;
      info.start=(id===zi?Jr:row.activeIndex)||0;
      info.label="Folie "+(info.start+1);
    }else if(area==="text"){
      const row=wi.find(t=>t.id===id);
      if(!row)return info;
      const state=row===nt?zn.state:row.state,head=state.selection.main.head;
      info.zoom=row===nt?bB:row.zoom98;
      info.version=state.doc;
      info.start=Math.floor(head/1000);
      info.label="Zeile "+state.doc.lineAt(head).number;
    }else if(area==="data"){
      const row=ei.find(t=>t.id===id);
      if(!row?.selected)return info;
      const {row:r,column:c}=row.selected;
      info.zoom=row===ve?Oh:row.zoom86;
      info.label=Ma(r,c);info.row=r;info.col=c;
    }else if(area==="pdf"){
      const file=gm.find(t=>t.id===id);
      if(!file)return info;
      info.start=file.page||0;
      info.label="Seite "+(info.start+1);
      info.zoom=Number(file.zoom)*100;
      info.version=file.project;
    }
    return info;
  }
  function mount(owner,get,record,filename,readBlob,viewport,status){
    const {anchor:button,panel,controller}=owner;
    const signal=controller.signal;
    const kind=held?.button===button?held.kind:"";
    const caption=Po("div","","caption128"),name=Po("strong"),place=Po("span");
    const help=Po("div","","help128");
    caption.append(name,place);
    panel.prepend(caption);
    panel.append(help);
    if(kind){
      panel.dataset.held128=kind;
      help.textContent=kind==="key"?"← → wechseln · Eingabe öffnet · Loslassen schließt":
        kind==="touch"?"Loslassen schließt · Antippen öffnet":"Loslassen schließt · Eingabe öffnet";
      if(!live){
        live=Po("span","","peek-note128");
        live.setAttribute("role","status");live.setAttribute("aria-atomic","true");
        document.body.append(live);
      }
    }else help.textContent="F9 halten für einen kurzen Blick · ← → wechseln";
    let view,task,revision,prior,frame,dirty=false;
    const render=async()=>{
      frame=0;
      if(signal.aborted||!button.isConnected)return;
      const current=get?.()||record;
      if(!current||current.exists===false){toolkitStopDocumentPeek(button);return}
      const source=toolkitDocumentPeekSource(current,filename);
      let info;
      try{info=state128(source.local)}catch{info={}}
      const title=current.title||current.filename||filename;
      const token=[source.revision,current.revision,info.version,info.start,info.label,info.zoom,title];
      if(!dirty&&prior&&token.every((part,i)=>Object.is(part,prior[i])))return;
      prior=token;dirty=false;
      task?.abort();
      const worker=task=new AbortController();
      const active=AbortSignal.any([signal,worker.signal]);
      const next=Po("div","","toolkit-document-peek-scroll");
      const loaded=()=>{
        if(active.aborted||task!==worker)return;
        if(view!==next){
          viewport.replaceChildren(next);
          view=next;
        }
        name.textContent=title;
        place.textContent=[info.label,info.zoom>0&&Math.round(info.zoom)+" %"].filter(Boolean).join(" · ");
        if(kind&&live)live.textContent="Kurzer Blick · "+title+" · "+place.textContent+" · "+help.textContent;
        status.hidden=true;
        toolkitPositionDocumentPeek();
      };
      try{
        const local=source.local;
        if(local&&["writer","slides","data","text","pdf"].includes(local.workspace)){
          viewport.append(next);
          if(toolkitLazyPeek86(local,next,active,!!kind,info)){loaded();return}
          next.remove();
        }
        const timed=AbortSignal.any([active,AbortSignal.timeout(12000)]);
        const available=await toolkitFillDocumentPeek(current,filename,next,timed,readBlob,source);
        timed.throwIfAborted();
        if(available){loaded();return}
      }catch{if(active.aborted)return;next.remove()}
      if(!active.aborted&&!view){
        name.textContent=title;
        status.hidden=false;status.textContent="Keine Vorschau verfügbar.";
      }
    };
    const update=e=>{
      if(e.type==="input")dirty=true;
      if(!frame&&!signal.aborted)frame=requestAnimationFrame(render);
    };
    for(const event of ["kulinna:documents","kulinna:zoom","input","kulinna:archive-changed"])
      document.addEventListener(event,update,{capture:true,signal});
    signal.addEventListener("abort",()=>{
      cancelAnimationFrame(frame);task?.abort();
    },{once:true});
    render();
  }
  return {bind(button,get){
    byTab.set(button,get);
    button.setAttribute("aria-keyshortcuts",((button.getAttribute("aria-keyshortcuts")||"")+" F9").trim());
  },owner:()=>held?.button,previous:key=>{previous=key},mount};
})();
