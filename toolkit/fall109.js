// Display-only motion. Leave text nodes, accessible names and live editors intact.
(() => {
  if (!globalThis.Highlight || !CSS.highlights || !document.body) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const easing = 'linear('+Array.from({length:61},(_,i)=>{
    const t=i/60;
    return (t*t*t*(10+t*(-15+6*t))).toFixed(6);
  }).join(',')+')';
  const active=new Map(), mask=new Highlight();
  CSS.highlights.set('fall109',mask);
  const css=document.createElement('style');
  css.textContent='::highlight(fall109){color:transparent;text-shadow:none}';
  document.head.append(css);
  const stop=run=>{
    run.strip.remove();mask.delete(run.range);
    if(active.get(run.node)?.get(run.index)===run){
      const items=active.get(run.node);
      items.delete(run.index);
      if(!items.size)active.delete(run.node);
    }
  };
  function clear(){for(const items of active.values())for(const run of items.values())stop(run)}
  for(const name of ['scroll','resize','pagehide','pointerdown'])window.addEventListener(name,clear,{capture:true,passive:true});
  reduced.addEventListener('change',clear);
  const targets='button,output,[role=status],[role=menuitem],[role=tab],.dialog-actions,label,summary,.toolkit-status,#app-overview h2,#home-title,[data-fall109]';
  const skip='[contenteditable],textarea,pre,select,.toolkit-menu-trigger-caption,#toolkit-writer-format,.writer-paper,.cm-editor,.docs-paper,svg,[hidden],[inert],[aria-hidden=true],[data-private],.toolkit-home-filename,.global-document-tab,.toolkit-work-file-name,[role=status],[aria-live],.toolkit-status,[data-preview-project],[data-preview],#archive115,.docs-thumbnail,.toolkit-document-peek,[data-progress]';
  // Pair numeric runs from the units column, not the first digit.
  const groups=s=>s.match(/[0-9]+|[^0-9]+/gu)||[];
  function change(el,old){
    const node=el.firstChild;
    if(!node||node.nodeType!==3||el.childNodes.length!==1){
      for(const run of active.get(el)?.values()||[])stop(run);
      return;
    }
    const text=node.data;
    if(!old||!text||text===old||
       !el.isConnected||!el.closest(targets)||el.closest(skip))return;
    // Keep changing commands and long messages readable at their real width.
    // Brand display counters and short staged labels retain their full sequence.
    if(!el.closest('[data-fall109]') &&
      (text.length>36 || old.length>36 || (el.closest('button,[role=tab],[role=menuitem],label,summary')&&
       text.replace(/[0-9]+/g,'')!==old.replace(/[0-9]+/g,'')))){
      for(const run of active.get(el)?.values()||[])stop(run);
      return;
    }
    const a=groups(old),b=groups(text);
    let aligned=old;
    if(a.length===b.length)aligned=b.map((part,i)=>/^\d/.test(part)?a[i].padStart(part.length).slice(-part.length):a[i].padEnd(part.length).slice(0,part.length)).join('');
    const items=active.get(el)||new Map();
    for(const run of items.values())if(run.index>=text.length)stop(run);
    let style;
    for(let i=0;i<text.length;i++){
      const to=text[i],prev=items.get(i);
      if(!/[a-zA-Z0-9äöüÄÖÜß]/.test(to)){if(prev)stop(prev);continue}
      const range=new Range();
      if(!prev&&to===aligned[i])continue;
      range.setStart(node,i);range.setEnd(node,i+1);
      const box=range.getBoundingClientRect();
      if(!box.width||!box.height||box.bottom<0||box.top>innerHeight||box.left>innerWidth||box.right<0){if(prev)stop(prev);continue}
      style??=getComputedStyle(el);
      if(style.visibility!=='visible'){if(prev)stop(prev);continue}
      const place='position:fixed;pointer-events:none;z-index:2147483646;overflow:hidden;text-align:center;left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px;color:'+style.color+';font:'+style.fontWeight+' '+style.fontSize+'/'+box.height+'px '+style.fontFamily;
      if(prev?.to===to){
        mask.delete(prev.range);prev.range=range;mask.add(range);prev.strip.style.cssText=place;continue;
      }
      const strip=document.createElement('span');
      strip.setAttribute('aria-hidden','true');
      strip.style.cssText=place;
      let start=0,from=aligned[i]||' ',tail=[];
      if(prev){
        const y=Math.max(0,prev.letters.length-1-new DOMMatrixReadOnly(getComputedStyle(prev.track).transform).m42/(-prev.height));
        const idx=Math.min(prev.letters.length-1,Math.floor(y));
        start=y-idx;from=prev.letters[idx];if(start)tail=[prev.letters[idx+1]];
        stop(prev);
      }
      const alphabet=/\d/.test(to)?'0123456789':to===to.toLowerCase()?'abcdefghijklmnopqrstuvwxyz':'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const pool=[...alphabet].filter(c=>c!==to&&c!==from&&!tail.includes(c));
      const letters=[from,...tail,...pool.slice(0,3),to];
      const track=document.createElement('span');
      track.style.cssText='display:block;white-space:pre';
      for(const c of letters){const row=document.createElement('span');row.style.cssText='display:block;height:'+box.height+'px';row.textContent=c;track.prepend(row)}
      strip.append(track);
      const owner=el.closest('dialog[open],:popover-open')||document.body;
      owner.append(strip);
      // A transformed parent changes the containing block for fixed descendants.
      if(owner!==document.body){const r=strip.getBoundingClientRect();strip.style.left=2*box.left-r.left+'px';strip.style.top=2*box.top-r.top+'px'}
      const run={strip,range,track,to,node:el,index:i,letters,height:box.height};
      items.set(i,run);active.set(el,items);mask.add(range);
      const motion=track.animate([{transform:'translateY('+(-(letters.length-1-start)*box.height)+'px)'},{transform:'translateY(0px)'}],{duration:600,easing});
      motion.onfinish=motion.oncancel=()=>stop(run);
    }
  }
  new MutationObserver(records=>{
    if(reduced.matches||document.documentElement.dataset.motion==='reduce'||document.hidden){clear();return}
    for(const [el,items] of active)if(!el.isConnected||el.closest(skip))for(const run of items.values())stop(run);
    const changed=new Map();
    for(const r of records){
      const chars=r.type==='characterData',el=chars?r.target.parentElement:r.target;
      if(!el||el.nodeType!==1||changed.has(el))continue;
      const before=chars?r.oldValue:r.removedNodes.length===1&&r.removedNodes[0].nodeType===3?r.removedNodes[0].data:null;
      if(before)changed.set(el,before);
    }
    for(const [el,before] of changed)change(el,before);
  }).observe(document.body,{subtree:true,characterData:true,characterDataOldValue:true,childList:true});
})();
