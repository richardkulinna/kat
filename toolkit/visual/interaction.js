;(()=>{
  const root=document.documentElement;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const forced=matchMedia("(forced-colors: active)");
  const motion=()=>!forced.matches&&root.dataset.motion!=="reduce"&&!reduced.matches&&!document.hidden;
  const scrollport="#writer-scroll,#slides-viewport,#design-viewport,#motion-viewport,#pdf-viewer,#home-workspace,.overview-content,.invoice-editorial-paper-scroll";
  let scroll=0,active,goal=0,last=0;
  function cancel(){
    cancelAnimationFrame(scroll);
    scroll=0;active=null;
  }
  function frame(now){
    if(!active?.isConnected||!motion()||!root.hasAttribute("data-toolkit-smooth-scroll"))return cancel();
    const diff=goal-active.scrollTop;
    const alpha=1-Math.exp(-Math.max(1,now-last)/38);
    last=now;
    const before=active.scrollTop;
    active.scrollTo({top:Math.abs(diff)<3?goal:before+diff*alpha,behavior:"instant"});
    if(Math.abs(diff)<3||before===active.scrollTop)return cancel();
    scroll=requestAnimationFrame(frame);
  }
  // Keep high-resolution touchpad input, editor gestures and nested panes native.
  document.addEventListener("wheel",e=>{
    if(!motion()||!root.hasAttribute("data-toolkit-smooth-scroll")||e.defaultPrevented||!e.cancelable||
       e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.deltaX||!e.deltaY||e.deltaMode===2||
       (!e.deltaMode&&(!Number.isInteger(e.deltaY)||Math.abs(e.deltaY)<80))||
       e.target.closest("input,textarea,select,[role=listbox],dialog,[popover],.cm-editor"))return cancel();
    const el=e.target.closest(scrollport);
    if(!el)return cancel();
    for(let n=e.target;n&&n!==el;n=n.parentElement)
      if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))return cancel();
    const limit=el.scrollHeight-el.clientHeight;
    if(limit<=0||!/auto|scroll/.test(getComputedStyle(el).overflowY))return cancel();
    const dy=e.deltaY*(e.deltaMode?18:1);
    if(el!==active||Math.sign(goal-el.scrollTop)!==Math.sign(dy))goal=el.scrollTop;
    goal=Math.max(0,Math.min(limit,goal+dy));
    if(el.scrollTop===goal)return cancel();
    e.preventDefault();active=el;
    if(!scroll){last=performance.now();scroll=requestAnimationFrame(frame)}
  },{passive:false});
  for(const name of ["pointerdown","keydown","visibilitychange","kulinna:workspace-changed"])document.addEventListener(name,cancel,true);

  // Editors own Ctrl+wheel. The standalone workspaces are modal and cannot
  // use the editor event without also changing the document behind them.
  const surfaces='[id$="-workspace"],.kt-hub70-body,.overview-content';
  function axes(node){
    let x,y;
    const surface=node.closest(surfaces);
    if(!surface)return {};
    for(let n=node;n&&surface.contains(n);n=n.parentElement){
      const style=getComputedStyle(n);
      if(!x&&n.scrollWidth>n.clientWidth&&(/auto|scroll/.test(style.overflowX)||n.hasAttribute("data-sheet-fits")))x=n;
      if(!y&&n.scrollHeight>n.clientHeight&&/auto|scroll/.test(style.overflowY))y=n;
      if(x&&y)break;
    }
    return {x,y};
  }
  window.addEventListener("wheel",e=>{
    if(e.defaultPrevented||!e.cancelable||e.altKey||!(e.target instanceof Element))return;
    if(e.ctrlKey||e.metaKey){
      const hub=e.target.closest("#kt-hub70");
      const content=hub?.querySelector(".b70-plane,.kt-notes70,.kt-flow73");
      if(!content||!e.deltaY||hub.querySelector("dialog[open]"))return;
      e.preventDefault();e.stopPropagation();cancel();
      const old=Number(content.style.zoom)||1;
      const dz=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
      const zoom=Math.max(.25,Math.min(4,old*Math.exp(-dz*.0008)));
      const port=content.parentElement,box=port.getBoundingClientRect();
      const scale=box.width/port.offsetWidth||1;
      const x=(e.clientX-box.left)/scale,y=(e.clientY-box.top)/scale;
      const left=(port.scrollLeft+x)*zoom/old-x,top=(port.scrollTop+y)*zoom/old-y;
      content.style.zoom=zoom;
      port.scrollTo({left,top,behavior:"instant"});
      return;
    }
    if(!e.shiftKey||!e.deltaY||e.deltaX)return;
    const {x}=axes(e.target);
    if(!x)return;
    e.preventDefault();e.stopPropagation();cancel();
    x.scrollBy({left:e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?x.clientWidth:1),behavior:"instant"});
  },{capture:true,passive:false});

  // Only the document counts towards the width, never the surrounding pasteboard.
  const pages = new Map([
    ["#writer-scroll",".writer-sheet,.writer-paper"],
    ["#pdf-viewer",".pdf-sheet-frame"],
    ["#slides-viewport","#slides-stage"],
    ["#design-viewport","#design-artboard"],
    ["#motion-viewport","#motion-canvas"],
    [".invoice-editorial-paper-scroll",".invoice-editorial-paper"],
  ]);
  let barFrame=0;
  function refreshBars(){
    if(barFrame)return;
    barFrame=requestAnimationFrame(()=>{
      barFrame=0;
      for(const [selector,child] of pages){
        const port=document.querySelector(selector);
        if(!port?.clientWidth)continue;
        const sheet=port.querySelector(child);
        const width=sheet?.getBoundingClientRect().width;
        port.toggleAttribute("data-sheet-fits",!!width && width<=port.clientWidth+.5);
      }
    });
  }
  const watched=new WeakSet();
  const resize=new ResizeObserver(refreshBars);
  const transforms=new MutationObserver(refreshBars);
  function watchSheets(){
    for(const [selector,child] of pages){
      const port=document.querySelector(selector);
      if(!port)continue;
      if(!watched.has(port)){
        watched.add(port);
        resize.observe(port);
        new MutationObserver(records=>{
          if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches(child)||n.querySelector(child)))))watchSheets();
        }).observe(port,{subtree:true,childList:true});
      }
      for(let node=port.querySelector(child);node&&node!==port;node=node.parentElement){
        if(watched.has(node))continue;
        watched.add(node);
        resize.observe(node);
        transforms.observe(node,{attributeFilter:["style","class"]});
      }
    }
    refreshBars();
  }
  watchSheets();
  document.addEventListener("kulinna:workspace-changed",watchSheets);
  let drag;
  function endPan(){
    if(!drag)return;
    const {target,id}=drag;
    drag=null;
    root.removeAttribute("data-kt-pan");
    if(target.hasPointerCapture(id))target.releasePointerCapture(id);
  }
  window.addEventListener("pointerdown",e=>{
    if(e.button!==1||e.pointerType!=="mouse"||e.defaultPrevented||
       e.target.closest('a,button,[role=tab],input,select,[role=link]'))return;
    const {x,y}=axes(e.target);
    if(!x&&!y)return;
    e.preventDefault();e.stopPropagation();cancel();
    const target=x||y;
    target.setPointerCapture(e.pointerId);
    root.setAttribute("data-kt-pan","");
    const ratio=n=>n?n.offsetWidth/n.getBoundingClientRect().width:1;
    drag={x,y,target,id:e.pointerId,left:x?.scrollLeft,top:y?.scrollTop,
          startX:e.clientX,startY:e.clientY,sx:ratio(x),sy:ratio(y)};
  },true);
  window.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!(e.buttons&4)||!drag.target.isConnected)return endPan();
    e.preventDefault();e.stopPropagation();
    const {x,y,left,top,startX,startY,sx,sy}=drag;
    x?.scrollTo({left:left+(startX-e.clientX)*sx,behavior:"instant"});
    y?.scrollTo({top:top+(startY-e.clientY)*sy,behavior:"instant"});
  },true);
  for(const name of ["pointerup","pointercancel","lostpointercapture"])
    window.addEventListener(name,e=>{if(drag?.id===e.pointerId)endPan()},true);
  window.addEventListener("blur",endPan);
  document.addEventListener("kulinna:workspace-changed",endPan,true);

  // Paint selection feedback outside the document. Formatting may replace the
  // selected nodes, so use fresh client rectangles after the editor command.
  let previewFrame=0;
  const marks=new Set();
  function clearFormat(){
    cancelAnimationFrame(previewFrame);
    for(const node of marks)node.remove();
    marks.clear();
  }
  function format(e){
    if(!motion()||e.isComposing)return;
    let label;
    if(e.type==="keydown"){
      if(!(e.ctrlKey||e.metaKey)||e.altKey||e.repeat)return;
      label={b:"bold",i:"italic",u:"underline"}[e.key.toLowerCase()];
    }else{
      const b=e.target.closest("button,[role=menuitem]");
      if(!b||b.disabled||e.type==="pointerover"&&b.contains(e.relatedTarget))return;
      label=[b.title,b.ariaLabel,b.id,b.dataset.command,b.dataset.action].join(" ");
    }
    if(!/fett|kursiv|unterstreich|schriftfarbe|textfarbe|aufzähl|nummerier|liste|durchstreich|bold|italic|underline|strike/i.test(label))return;
    const underline=/unterstreich|underline/i.test(label);
    const strike=/durchstreich|strike/i.test(label);
    const hover=e.type==="pointerover";
    clearFormat();
    previewFrame=requestAnimationFrame(()=>{
      if(!motion())return;
      const selection=getSelection();
      if(!selection?.rangeCount)return;
      const range=selection.getRangeAt(0);
      const parent=range.startContainer.nodeType===3?range.startContainer.parentElement:range.startContainer;
      const editor=parent.closest?.("[contenteditable=true]");
      if(!editor||!editor.contains(range.endContainer))return;
      if(range.collapsed){
        const block=parent.closest("p,li,h1,h2,h3,h4,h5,h6,.cm-line");
        if(!block)return;
        const local=new Range();
        local.selectNodeContents(block);
        draw(local);
      }else draw(range);
    });
    function draw(range){
      const fragment=document.createDocumentFragment();
      let index=0;
      for(const rect of range.getClientRects()){
        if(!rect.width||!rect.height||rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth)continue;
        const mark=document.createElement("span");
        const line=underline||strike;
        mark.className="kt-format-ink";
        mark.setAttribute("aria-hidden","true");
        Object.assign(mark.style,{left:rect.left+"px",width:rect.width+"px",
          top:(underline?rect.bottom-2:strike?rect.top+rect.height*.5:rect.top)+"px",
          height:line?"2px":rect.height+"px"});
        marks.add(mark);fragment.append(mark);
        const alpha=(line?.85:.19)*(hover?.6:1);
        const animation=mark.animate([
          {transform:"scaleX(0)",opacity:alpha},
          {transform:"scaleX(1)",opacity:alpha,offset:.64},
          {transform:"scaleX(1)",opacity:0}
        ],{duration:hover?175:240,delay:Math.min(index*14,80),easing:"cubic-bezier(.2,.6,.35,1)",fill:"both"});
        animation.onfinish=animation.oncancel=()=>{mark.remove();marks.delete(mark)};
        if(++index>=48)break;
      }
      document.body.append(fragment);
    }
  }
  for(const name of ["scroll","beforeinput","visibilitychange","kulinna:workspace-changed"])document.addEventListener(name,clearFormat,true);
  for(const event of ["pointerover","click","keydown"])document.addEventListener(event,format,true);
})();
