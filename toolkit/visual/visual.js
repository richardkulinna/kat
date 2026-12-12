;(()=>{
  const root=document.documentElement, rail=document.getElementById('at-rail');
  if(root.dataset.toolkitIsolated)rail.querySelector(".at-logo").disabled=true;
  const motion=()=>root.dataset.motion!=='reduce' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const peek=document.createElement('div');
  peek.id='kt-peek';
  peek.hidden=true;
  peek.setAttribute('aria-hidden','true');
  document.body.append(peek);
  let timer, transition;
  function dismiss(){
    clearTimeout(timer);
    peek.hidden=true;
    peek.replaceChildren();
  }
  for(const btn of rail.querySelectorAll('[data-at]')){
    btn.removeAttribute('title');
    btn.addEventListener('pointerenter',e=>{
      dismiss();
      if(e.pointerType==='touch'||innerWidth<620)return;
      timer=setTimeout(()=>{
        const scene=window.ktScene(btn.dataset.at);
        peek.innerHTML=scene||'<div>'+window.atCovers.join('')+'</div>';
        const title=document.createElement('strong');
        title.textContent=btn.getAttribute('aria-label');
        peek.prepend(title);
        peek.hidden=false;
        peek.style.left=(rail.getBoundingClientRect().right+10)+'px';
        peek.style.top=Math.max(8,Math.min(innerHeight-peek.offsetHeight-8,btn.getBoundingClientRect().top-10))+'px';
      },380);
    });
    btn.addEventListener('pointerleave',dismiss);
  }
  for(const name of ['pointerdown','keydown','blur','resize','scroll'])window.addEventListener(name,dismiss,{capture:true,passive:true});
  window.ktSwap=action=>{
    dismiss();
    if(!motion()||!document.startViewTransition)return action();
    transition?.skipTransition();
    root.classList.add('kt-moving');
    const t=transition=document.startViewTransition(action);
    t.ready.catch(()=>{});
    t.finished.finally(()=>{
      if(t===transition){transition=null;root.classList.remove('kt-moving')}
    });
  };
  const reveals=new MutationObserver(records=>{
    if(transition||!motion())return;
    for(const node of new Set(records.map(r=>r.target))){
      if(!node.hidden && node.getClientRects().length){
        node.animate([{opacity:.55,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    }
  });
  document.querySelectorAll('body>section[id$="-workspace"],#app-overview,#toolkit-preferences,[role=tabpanel]').forEach(n=>reveals.observe(n,{attributeFilter:['hidden']}));
})();
