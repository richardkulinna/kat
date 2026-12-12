;(() => {
  const tabs='.app-ribbon-tabs,.slides-ribbon-tabs,.writer-sections,.invoice-workspace-tabs';
  const rails='.writer-tools,.slides-ribbon-panels,.motion-ribbon-panels,.data-ribbon,.design-ribbon-panels,.pdf-tools,.refs-ribbon-panels,.text-ribbon-tools,.app-ribbon-actions,.toolkit-custom-status';
  const observed=new WeakSet();
  function measure(row){
    const sel=row.querySelector(':scope > button[aria-selected=true],:scope > button.active,:scope > button[aria-pressed=true]');
    const width=sel?.offsetWidth;
    if(!width)return {row};
    return {row,start:(sel.offsetLeft+6)+'px',width:Math.max(12,width-12)+'px'};
  }
  function paint({row,start,width}){
    if (!width) {row.removeAttribute('data-no-ink');return}
    if(row.style.getPropertyValue('--no-start')!==start)row.style.setProperty('--no-start',start);
    if(row.style.getPropertyValue('--no-width')!==width)row.style.setProperty('--no-width',width);
    if(!row.hasAttribute('data-no-ink'))row.setAttribute('data-no-ink','');
  }
  let frame=0;
  const refresh=()=>{
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const pending=[];
      document.querySelectorAll(tabs).forEach(row=>{
        if(!observed.has(row)){
          observed.add(row);
          resize.observe(row);
          state.observe(row,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-selected','aria-pressed','hidden','class']});
        }
        if (!row.closest("[hidden]")) pending.push(measure(row));
      });
      pending.forEach(paint);
    });
  };
  const resize=new ResizeObserver(refresh),state=new MutationObserver(refresh);
  state.observe(document.body,{attributes:true,attributeFilter:['data-active-workspace','data-theme','data-overview']});
  refresh();
  document.fonts.addEventListener("loadingdone",refresh);
  const tip=document.createElement('div');
  tip.id='nocturne-command-hint';
  tip.setAttribute('aria-hidden','true');
  tip.hidden=true;
  document.body.append(tip);
  let hover=null,timer;
  function clean(){
    clearTimeout(timer);
    tip.hidden=true;
    tip.removeAttribute('data-show');
    hover=null;
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return;
    const target=e.target.closest('button');
    if(target===hover)return;
    clean();
    if(!target||!target.closest(rails)||target.closest('[role=menu],dialog,[popover]'))return;
    const title=target.getAttribute('aria-label')||target.title;
    if(!title||title.trim()===target.textContent.trim())return;
    hover=target;
    timer=setTimeout(()=>{
      if(!target.isConnected||!target.matches(':hover')||target.matches('[aria-expanded=true]'))return clean();
      const bounds=target.getBoundingClientRect();
      const parsed=title.match(/^(.+?)\s*\(((?:Strg|Shift|Alt|F\d).*)\)$/i);
      tip.textContent=parsed?parsed[1]:title;
      if(parsed){const kbd=document.createElement('kbd');kbd.textContent=parsed[2];tip.append(kbd)}
      tip.hidden=false;
      const w=tip.offsetWidth,h=tip.offsetHeight;
      tip.style.left=Math.max(6,Math.min(innerWidth-w-6,bounds.left+(bounds.width-w)/2))+'px';
      tip.style.top=Math.max(6,bounds.bottom+h+12>innerHeight?bounds.top-h-7:bounds.bottom+7)+'px';
      tip.setAttribute('data-show','');
    },520);
  },{passive:true});
  document.addEventListener('pointerout',e=>{if(hover&&!hover.contains(e.relatedTarget))clean()},{passive:true});
  for(const name of ['keydown','pointerdown','scroll','blur','resize'])window.addEventListener(name,clean,{capture:true,passive:true});
})();
