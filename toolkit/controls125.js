function installControls125(){
  const controls='.toolkit-footer-zoom > button:nth-child(2),#motion-zoom-reset,#design-zoom-fit,[data-view-level],button[data-zoom="0"]';
  const fields='input:is([type=number],[inputmode=decimal],[inputmode=numeric])';
  let drag=null,block=null,editing=null;
  function edit(node){
    if(editing===node)return;
    editing?.removeAttribute('data-text129');
    editing=node;
    if(node){
      node.dataset.text129='';
      window.KulinnaFall129.stop(node);
    }
  }
  // Focus alone can come from the zoom dialog, or from the initial press
  // of a drag. A completed click or keyboard entry starts text editing.
  document.addEventListener('pointerdown',e=>{
    if(editing&&editing!==e.target)edit(null);
  },true);
  document.addEventListener('keydown',e=>{
    if(!drag&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.matches?.(fields))edit(e.target);
    if(e.key==='Tab')edit(null);
  },true);
  document.addEventListener('beforeinput',e=>{
    if(e.target.matches?.(fields))edit(e.target);
  },true);
  const zoomValue=el=>{
    const level=el.closest('.toolkit-footer-zoom')?.children[1]||el;
    const displayed=Number.parseInt(level.textContent,10);
    if(Number.isFinite(displayed))return displayed;
    if(act()==='design'&&Re)return Math.round((Re.zoom??elt()*100));
    return toolkitWorkspaceZoomLevels.get(act())||100;
  };
  for(const g of document.querySelectorAll('.toolkit-footer-zoom')){
    const [minus,level,plus]=g.querySelectorAll('button');
    if(!level||!plus||g.querySelector('[data-scale125]'))continue;
    level.dataset.toolkitNoIcon='';
    level.title='Ziehen zum Zoomen · Klick zum Zurücksetzen · Rechtsklick für Stufen';
    const bar=document.createElement('input');
    bar.type='range';bar.min='25';bar.max='400';bar.step='1';
    bar.dataset.scale125='';
    bar.setAttribute('aria-label','Dokumentzoom in Prozent');
    bar.title='Dokumentzoom · 25 bis 400 %';
    // Keep the three original button positions for the editors and their shortcuts.
    g.append(bar);
    function refresh(){
      if(!g.isConnected)return;
      const v=zoomValue(level);
      const text=v+' %';
      if(bar.value!==String(v))bar.value=String(v);
      if(bar.getAttribute('aria-valuetext')!==text)bar.setAttribute('aria-valuetext',text);
      if(bar.disabled!==(minus.disabled&&plus.disabled))bar.disabled=minus.disabled&&plus.disabled;
      bar.style.setProperty('--pos125', (Math.min(400,Math.max(25,v))-25)/3.75+'%');
    }
    const observer=new MutationObserver(refresh);
    observer.observe(level,{childList:true,subtree:true,characterData:true});
    for(const node of [minus,plus])observer.observe(node,{attributes:true,attributeFilter:['disabled']});
    refresh();
    let frame=0;
    function apply(){
      frame=0;
      if(g.closest('[id$="-workspace"]')?.id!==act()+'-workspace')return;
      const goal=Number(bar.value);
      Wke(goal<zoomValue(level)?-1:1,undefined,undefined,goal);
      refresh();
    }
    bar.addEventListener('input',()=>{if(!frame)frame=requestAnimationFrame(apply)});
    bar.addEventListener('change',()=>{if(frame){cancelAnimationFrame(frame);apply()}});
  }
  function descriptor(node){
    if(node.matches(':disabled,[readonly]')||node.closest('[inert],.ProseMirror,.cm-content,[contenteditable=true]'))return;
    if(node.matches(controls)){
      const start=zoomValue(node);
      return {node,zoom:true,start,min:25,max:400,step:1,area:act()};
    }
    if(!node.matches(fields)||!['text','number'].includes(node.type))return;
    const raw=node.value.trim() || (node.matches('#writer-size,#slides-quick-size') ? node.placeholder.trim() : '');
    if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(raw))return;
    const start=Number(raw.replace(',','.'));
    if(!Number.isFinite(start)||Math.abs(start)>Number.MAX_SAFE_INTEGER)return;
    const decimal=node.inputMode==='decimal',price=node.dataset.toolkitCommentInvoiceColumn==='price';
    const unit=Number(node.step)>0?Number(node.step):price ? 0.01 : decimal ? 0.1 : 1;
    const low=node.min!==''?Number(node.min):node.id==='pdf-jump-page'?1:decimal&&start>=0?0:-Infinity;
    const high=node.max!==''?Number(node.max):Infinity;
    const precision=n=>{const [m,e]=String(n).split('e');return Math.max(0,(m.split('.')[1]?.length||0)-Number(e||0))};
    return {node,start,original:node.value,price,min:low,max:high,step:unit,digits:Math.min(12,Math.max(precision(start),precision(unit))),comma:raw.includes(',')};
  }
  function update(d,value){
    const node=d.node;
    if(!node.isConnected||node.closest('[inert]')||node.readOnly)return;
    if(d.zoom){
      if(act()!==d.area)return;
      if(value!==zoomValue(node))Wke(value<zoomValue(node)?-1:1,undefined,undefined,value);
      return;
    }
    const formatted=d.price&&d.digits<=2?value.toFixed(2):String(Number(value.toFixed(d.digits)));
    const next=value===d.start?d.original:formatted.replace('.',d.comma?',':'.');
    if(node.value===next||(node.maxLength>0&&next.length>node.maxLength))return;
    node.value=next;
    node.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function advance(d,count){
    const value=Math.min(d.max,Math.max(d.min,d.last+count*d.step));
    d.last=d.zoom?value:Number(value.toFixed(d.digits));
    update(d,d.last);
  }
  function flush(d){
    if(d.frame)cancelAnimationFrame(d.frame);
    d.frame=0;
    if(d.delta){advance(d,d.delta);d.delta=0}
  }
  function finish(cancel){
    const d=drag;if(!d)return;
    drag=null;
    if(!d.active)return;
    if(cancel){cancelAnimationFrame(d.frame);update(d,d.start)}else flush(d);
    if(d.node.hasPointerCapture(d.pointer))d.node.releasePointerCapture(d.pointer);
    d.node.removeAttribute('data-drag125');
    block={node:d.node,until:performance.now()+400};
    if(!cancel&&!d.zoom&&d.node.isConnected&&d.node.value!==d.original)
      d.node.dispatchEvent(new Event('change',{bubbles:true}));
  }
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||drag)return;
    block=null;
    const node=e.target.closest?.(fields+','+controls);
    if(node===editing)return;
    const d=node&&descriptor(node);
    if(!d)return;
    drag={...d,pointer:e.pointerId,x:e.clientX,y:e.clientY,last:d.start,delta:0,frame:0};
  },true);
  // A preselected value (e.g. direct zoom) would otherwise start a
  // native text drag before the first full adjustment step.
  document.addEventListener('dragstart',e=>{
    if(drag&&e.target===drag.node)e.preventDefault();
  },true);
  document.addEventListener('pointermove',e=>{
    const d=drag;
    if(!d||e.pointerId!==d.pointer)return;
    if(!(e.buttons&1)){finish(false);return}
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.active&&Math.abs(dy)>7&&Math.abs(dy)>Math.abs(dx)){drag=null;return}
    const steps=Math.trunc(dx/8);
    if(!steps)return;
    if(!d.active){
      if(!d.node.isConnected){drag=null;return}
      d.active=true;
      d.node.setPointerCapture(e.pointerId);
      d.node.dataset.drag125='';
    }
    d.x+=steps*8;d.delta+=steps;
    if(!d.frame)d.frame=requestAnimationFrame(()=>flush(d));
    if(e.cancelable)e.preventDefault();
    e.stopPropagation();
  },true);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,e=>{if(drag?.pointer===e.pointerId)finish(type!=='pointerup')},true);
  }
  document.addEventListener('click',e=>{
    if(block&&performance.now()<block.until&&e.detail&&block.node.contains(e.target)){
      block=null;e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.matches?.(fields))edit(e.target);
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&drag?.active){
      e.preventDefault();e.stopImmediatePropagation();finish(true);
    }
  },true);
  window.addEventListener('blur',()=>finish(true));
  document.addEventListener('wheel',e=>{
    if(!e.deltaY||e.defaultPrevented||drag||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const node=e.target.closest?.(controls+','+fields);
    if(!node)return;
    if(node===editing){
      // Native number steppers also consume the wheel on a focused field.
      if(node.type==='number'&&document.activeElement===node)e.preventDefault();
      return;
    }
    const d=descriptor(node);if(!d)return;
    e.preventDefault();e.stopPropagation();
    d.last=d.start;
    advance(d,-Math.sign(e.deltaY));
    if(!d.zoom&&node.value!==d.original)window.KulinnaFall129(node,d.original||node.placeholder,node.value);
    if(!d.zoom&&node.value!==d.original)node.dispatchEvent(new Event('change',{bubbles:true}));
  },{capture:true,passive:false});
}
