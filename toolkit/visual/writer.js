;(() => {
  const workspace=document.getElementById('writer-workspace');
  if(!workspace||!Element.prototype.animate)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const active=new Set();
  let pending=null;
  const skip=()=>reduced.matches||document.documentElement.dataset.motion==='reduce'||document.hidden;
  function stop(){
    if(pending)cancelAnimationFrame(pending.frame);
    pending=null;
    for(const animation of active)animation.cancel();
    active.clear();
  }
  reduced.addEventListener('change',stop);
  window.addEventListener('beforeprint',stop);
  workspace.addEventListener('beforeinput',stop,true);

  // Measure only the visible text blocks affected by this command. ProseMirror may
  // replace a paragraph when applying alignment. The text node's path survives it.
  function path(block,root){
    const steps=[];
    for(let n=block;n&&n!==root;n=n.parentElement){
      let index=0;
      for(let prev=n.previousElementSibling;prev;prev=prev.previousElementSibling)index++;
      steps.push(index);
    }
    return steps.reverse();
  }
  function ink(block){
    const r=document.createRange();
    r.selectNodeContents(block);
    const rects=r.getClientRects();
    if(!rects.length)return;
    const first=rects[0],last=rects[rects.length-1];
    const frame=block.getBoundingClientRect();
    const scale=frame.width/block.offsetWidth;
    if(!scale||!Number.isFinite(scale))return;
    return {start:(first.left-frame.left)/scale,end:(last.right-frame.left)/scale,
      lines:Math.abs(first.top-last.top)>Math.max(first.height,last.height)*.6,
      align:getComputedStyle(block).textAlign};
  }
  function animateChange(root,list){
    if(skip()||!root.isConnected)return;
    const tasks=[];
    for(const {original,location,old,text} of list){
      const block=original.isConnected?original:location.reduce((el,i)=>el?.children[i],root);
      if(!block||block.textContent!==text)continue;
      const next=ink(block);
      if(!next||(!old.interrupted&&old.align===next.align))continue;
      const delta=(old.start-next.start+old.end-next.end)/2;
      // Wrapped lines must not sweep through the page margins during reflow.
      const distance=old.lines||next.lines?Math.max(-8,Math.min(8,delta)):delta;
      if(Math.abs(distance)<.5&&!old.lines&&!next.lines)continue;
      tasks.push({block,distance});
    }
    if(tasks.length)stop();
    for(const {block,distance} of tasks){
      const animation=block.animate([
        {translate:distance+'px 0',opacity:Math.abs(distance) < .5 ? .7 : .88},
        {translate:'0px 0',opacity:1}
      ],{duration:180,easing:'cubic-bezier(.22,.7,.25,1)'});
      active.add(animation);
      animation.onfinish=animation.oncancel=()=>active.delete(animation);
    }
  }
  // Existing alignment previews run on pointerenter/focus before click.
  // Read before they run, coalescing any preview + commit in the same frame.
  function begin(event){
    const command=event.target;
    if(!command.matches?.('.writer-tools button[data-cmd]'))return;
    if(event.type==='focus'&&!command.matches(':focus-visible'))return;
    if(!command||command.disabled||!['left','right','center','justify'].includes(command.dataset.cmd)||skip())return;
    const selection=document.getSelection();
    if(!selection?.rangeCount)return;
    const range=selection.getRangeAt(0);
    const parent=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
    const root=parent?.closest('.writer-document');
    if(!root||!workspace.contains(root)||!root.contains(range.endContainer))return;
    if(pending?.root===root)return;
    const selector='p,h1,h2,h3,h4,h5,h6,pre';
    const current=parent.closest(selector);
    const list=[];
    function capture(block){
      const rect=block.getBoundingClientRect();
      if(rect.bottom<0||rect.top>innerHeight||!rect.width||!block.textContent.trim()||
         block.querySelector('img,svg,video,canvas,.writer-positioned,[contenteditable=false]'))return;
      const old=ink(block);
      if(!old)return;
      // Preserve the on-screen position if a rapid second command interrupts a move.
      const moving=Array.from(active).find(a=>a.effect.target===block);
      if(moving){
        const x=parseFloat(getComputedStyle(block).translate)||0;
        old.start+=x;old.end+=x;
        old.interrupted=true;
      }
      list.push({original:block,old,text:block.textContent,location:path(block,root)});
    }
    if(current&&current.contains(range.endContainer))capture(current);
    else {
      const common=range.commonAncestorContainer;
      const walk=document.createTreeWalker(common,NodeFilter.SHOW_ELEMENT);
      for(let n=walk.nextNode(),remaining=750;n&&remaining-->0&&list.length<60;n=walk.nextNode()){
        if(n.matches(selector)&&range.intersectsNode(n))capture(n);
      }
    }
    if(list.length)pending={root,frame:requestAnimationFrame(()=>{
      pending=null;
      animateChange(root,list);
    })};
  }
  for(const name of ['pointerenter','pointerleave','focus','blur','click'])
    workspace.addEventListener(name,begin,true);
})();
