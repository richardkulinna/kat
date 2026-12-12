;(()=>{
  const root=document.documentElement, rail=document.getElementById('at-rail');
  if(root.dataset.toolkitIsolated)rail.querySelector(".at-logo").disabled=true;

  const peek=document.createElement('div');
  peek.id='kt-peek';
  peek.hidden=true;
  peek.setAttribute('aria-hidden','true');
  document.body.append(peek);
  let timer;
  function dismiss(){
    clearTimeout(timer);
    peek.hidden=true;
    peek.replaceChildren();
  }
  for(const btn of rail.querySelectorAll('[data-at]')){
    btn.removeAttribute('title');
    function preview(e){
      dismiss();
      if(e.pointerType==='touch'||innerWidth<620||e.type==='focus'&&!btn.matches(':focus-visible'))return;
      timer=setTimeout(()=>{
        if(!btn.isConnected||btn.hidden||!btn.getClientRects().length)return;
        const scene=window.ktScene(btn.dataset.at);
        peek.innerHTML=scene||'<div>'+window.atCovers.join('')+'</div>';
        const title=document.createElement('strong');
        title.textContent=btn.getAttribute('aria-label');
        peek.prepend(title);
        peek.hidden=false;
        peek.style.left=(rail.getBoundingClientRect().right+10)+'px';
        peek.style.top=Math.max(8,Math.min(innerHeight-peek.offsetHeight-8,btn.getBoundingClientRect().top-10))+'px';
      },380);
    }
    btn.addEventListener('pointerenter',preview);
    btn.addEventListener('focus',preview);
    btn.addEventListener('blur',dismiss);
    btn.addEventListener('pointerleave',dismiss);
  }
  for(const name of ['pointerdown','keydown','blur','resize','scroll'])window.addEventListener(name,dismiss,{capture:true,passive:true});
  window.ktSwap=action=>{
    dismiss();
    // Dispatch synchronously. A compositor snapshot delayed document activation
    // and the outgoing image could cover an already interactive workspace.
    return action();
  };
})();
