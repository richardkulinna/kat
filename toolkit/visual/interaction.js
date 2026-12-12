;(()=>{
  const root=document.documentElement;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const motion=()=>root.dataset.motion!=="reduce"&&!reduced.matches&&!document.hidden;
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

  // The actual edit is synchronous. Only the last painted glyph is overlaid.
  let ink,host,raf=0;
  function finish(){
    cancelAnimationFrame(raf);raf=0;
    if(ink){ink.remove();ink=null;CSS.highlights?.delete("kt-writing")}
    if(host){host.removeAttribute("data-kt-writing");host=null}
  }
  for(const event of ["pointerdown","beforeinput","compositionstart","focusout","scroll"])document.addEventListener(event,finish,true);
  // Use native editing in form controls. A transient caret uses the browser's own
  // wrapping metrics, without touching the field, its undo stack or its selection.
  function fieldCaret(el,glyph){
    if(!el.matches('textarea,input:not([type]),input[type=text],input[type=tel],input[type=url]')||
       el.value.length>4096||!el.closest('[id$="-workspace"]')||el.selectionStart!==el.selectionEnd)return;
    const end=el.selectionEnd;
    if(!end||el.value.slice(end-glyph.length,end)!==glyph)return;
    const style=getComputedStyle(el),box=el.getBoundingClientRect();
    if(style.direction!=="ltr"||!box.width||!box.height||!el.offsetWidth)return;
    const probe=document.createElement("div"),mark=document.createElement("span");
    for(const key of ["font","letterSpacing","textAlign","textTransform","lineHeight","padding","border","wordSpacing","tabSize"])
      probe.style[key]=style[key];
    Object.assign(probe.style,{position:"fixed",left:"0",top:"0",visibility:"hidden",pointerEvents:"none",
      boxSizing:"border-box",width:el.clientWidth+parseFloat(style.borderLeftWidth)+parseFloat(style.borderRightWidth)+"px",
      whiteSpace:el.tagName==="TEXTAREA"?"pre-wrap":"pre",overflowWrap:"break-word"});
    mark.textContent=glyph;
    probe.append(el.value.slice(0,end-glyph.length),mark,el.value.slice(end));
    document.body.append(probe);
    const r=mark.getBoundingClientRect(),origin=probe.getBoundingClientRect();
    probe.remove();
    const scale=box.width/el.offsetWidth,w=r.width*scale,h=r.height*scale;
    const left=box.left+(r.left-origin.left-el.scrollLeft)*scale;
    const top=el.tagName==="TEXTAREA"?box.top+(r.top-origin.top-el.scrollTop)*scale:box.top+(box.height-h)/2;
    if(!Number.isFinite(left+top)||!w||!h||left<box.left||left+w>box.right||top<box.top||top+h>box.bottom)return;
    ink=document.createElement("span");ink.className="kt-writing-ink";
    ink.setAttribute("aria-hidden","true");
    Object.assign(ink.style,{left:left+"px",top:top+"px",width:w+"px",height:h+"px",color:style.color});
    document.body.append(ink);
    host=el;host.dataset.ktWriting="";
    const current=ink;
    setTimeout(()=>{if(ink===current)finish()},55);
  }
  document.addEventListener("input",event=>{
    if(!event.isTrusted||!motion()||event.isComposing||event.inputType!=="insertText"||!event.data||
       [...event.data].length!==1||event.target.matches("input[type=password]"))return;
    const target=event.target;
    raf=requestAnimationFrame(()=>{
      if(!target.isConnected||!motion())return;
      if(!target.isContentEditable)return fieldCaret(target,event.data);
      if(!window.Highlight||!CSS.highlights)return;
      const selection=getSelection();
      if(!selection?.isCollapsed||!target.contains(selection.focusNode))return;
      const node=selection.focusNode,end=selection.focusOffset,start=end-event.data.length;
      if(node?.nodeType!==3||start<0||node.data.slice(start,end)!==event.data)return;
      const range=new Range();
      range.setStart(node,start);range.setEnd(node,end);
      const rect=range.getBoundingClientRect();
      if(!rect.width||!rect.height||rect.left<0||rect.right>innerWidth||rect.bottom>innerHeight)return;
      const style=getComputedStyle(node.parentElement);
      if(style.direction==="rtl"||style.writingMode!=="horizontal-tb")return;
      ink=document.createElement("span");ink.className="kt-writing-ink";
      ink.setAttribute("aria-hidden","true");ink.textContent=event.data;
      Object.assign(ink.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",
        font:style.font,fontSize:Math.min(parseFloat(style.fontSize)*(node.parentElement.getBoundingClientRect().width/node.parentElement.offsetWidth||1),rect.height)+"px",lineHeight:rect.height+"px",color:style.color,textDecoration:style.textDecoration});
      document.body.append(ink);
      CSS.highlights.set("kt-writing",new Highlight(range));
      host=target;host.dataset.ktWriting="";
      const current=ink;
      const a=ink.animate([{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0 0 0)"}],{duration:50});
      a.onfinish=a.oncancel=()=>{if(current===ink)finish()};
    });
  },true);
  // Format feedback also covers keyboard commands and hover previews without editing document markup.
  function format(e){
    if(!motion())return;
    if(e.type==="keydown"){
      if(!(e.ctrlKey||e.metaKey)||!["b","i","u"].includes(e.key.toLowerCase()))return;
    }else{
      const b=e.target.closest("button,[role=menuitem]");
      if(!b||e.type==="pointerover"&&b.contains(e.relatedTarget)||!/fett|kursiv|unterstreich|schriftfarbe|textfarbe|aufzähl|nummerier|liste|durchstreich|bold|italic|underline/i.test([b.title,b.ariaLabel,b.id].join(" ")))return;
    }
    const block=getSelection()?.anchorNode?.parentElement?.closest("p,li,h1,h2,h3,h4,h5,h6,.cm-line");
    if(block?.closest("[contenteditable=true]"))block.animate([{opacity:.78},{opacity:1}],{duration:95});
  }
  for(const event of ["pointerover","click","keydown"])document.addEventListener(event,format,true);
})();
