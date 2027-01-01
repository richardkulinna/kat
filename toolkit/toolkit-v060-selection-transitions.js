const toolkitCaptionReduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");

function toolkitSelectionCaptionState(label) {
  return label && {text:label.textContent};
}

function toolkitExchangeSelectionCaption(label, previous, text, after) {
  label.textContent = text;
  if (!previous?.text || previous.text === text) { after?.(); return; }
  window.KulinnaFall129(label,previous.text,text,after);
}

function installToolkitSelectionTransitions() {
  const dropdown = "select:not([multiple], [size]:not([size='1']))";
  const values = new WeakMap();
  const caption = select => select.selectedOptions[0]?.label || "";
  const remember = select => values.set(select,caption(select));
  const reduced = () => toolkitCaptionReduced.matches || document.documentElement.dataset.motion==="reduce";
  const native = CSS.supports("appearance","base-select");
  const trigger = '.toolkit-menu-trigger-caption > span:not([aria-hidden]),#toolkit-writer-format > span:first-child,[data-tk-status-readout]';
  let reading=null;
  function clearReading() {
    if(!reading)return;
    const {label,button,frame}=reading;
    reading=null;
    cancelAnimationFrame(frame);
    label.scrollLeft=0;
    label.removeAttribute('data-read129');
    button?.remove();
  }
  // The host and the disclosure arrow stay still. Only clipped text travels.
  function read(host,label,button) {
    if(!host.matches(':hover,:focus-visible') || reduced() || label.scrollWidth<=label.clientWidth+1){
      button?.remove();
      return;
    }
    clearReading();
    const distance=label.scrollWidth-label.clientWidth;
    const start=performance.now()+360, duration=Math.max(850,distance*24);
    const job=reading={host,label,button};
    label.dataset.read129='';
    function move(now){
      if(!label.isConnected||reduced()||!host.matches(':hover,:focus-visible')){clearReading();return}
      const t=Math.max(0,Math.min(1,(now-start)/duration));
      label.scrollLeft=distance*t*t*(3-2*t);
      if(t<1)job.frame=requestAnimationFrame(move);
    }
    job.frame=requestAnimationFrame(move);
  }
  // A transient native button keeps the selected option and keyboard behavior
  // intact. Restore the browser's own rendering after motion and pointer exit.
  function nativeLabel(select) {
    if(!native || getComputedStyle(select).appearance!=="base-select")return;
    let button=select.firstElementChild;
    if(button?.localName==="button")return button.hasAttribute("data-toolkit-selection-view") ? button : null;
    button=document.createElement("button");
    button.type="button";
    button.dataset.toolkitNativeButton="";
    button.dataset.toolkitSelectionView="";
    const label=document.createElement("span");
    label.className="toolkit-native-selection-caption";
    label.textContent=caption(select);
    button.append(label);
    select.prepend(button);
    return button;
  }
  document.querySelectorAll(dropdown).forEach(remember);
  for (const event of ["focusin","pointerdown","keydown"]) document.addEventListener(event,({target})=>{
    const select=target.closest?.(dropdown);
    if(select)remember(select);
  },{capture:true,passive:true});
  for(const event of ['pointerover','focusin'])document.addEventListener(event,e=>{
    if(e.pointerType==='touch'||reduced())return;
    const host=e.target.closest?.(dropdown+',button,[data-tk-status-readout]');
    if(!host || host===reading?.host || host.contains(e.relatedTarget))return;
    if(host.matches(dropdown)){
      if(host.firstElementChild?.localName==='button')return;
      const button=nativeLabel(host);
      if(button)read(host,button.firstElementChild,button);
    }else{
      const label=host.matches(trigger)?host:host.querySelector(trigger);
      if(label)read(host,label);
    }
  },{capture:true,passive:true});
  for(const event of ['pointerout','focusout'])document.addEventListener(event,e=>{
    if(reading?.host.contains(e.target)&&!reading.host.contains(e.relatedTarget))clearReading();
  },true);
  function exchangeNative({target:select}) {
    if(!(select instanceof HTMLSelectElement)||!select.matches(dropdown))return;
    const previous=values.get(select);
    const text=caption(select);
    remember(select);
    if(previous===text)return;
    if(reading?.host===select)clearReading();
    if(!previous||!text||reduced()||document.hidden||!select.getClientRects().length)return;
    const button=nativeLabel(select);
    if(!button){
      if(!select.querySelector('button'))window.KulinnaFall129(select,previous,text);
      return;
    }
    const label=button.firstElementChild;
    toolkitExchangeSelectionCaption(label,{text:previous},text,()=>read(select,label,button));
  }
  document.addEventListener("input",exchangeNative,true);
  document.addEventListener("change",exchangeNative,true);
  const first = document.querySelector("#writer-home button[data-cmd='left']");
  if (!first) return;
  const group = first.parentElement;
  const choices = [...group.querySelectorAll(":scope > button:is([data-cmd='left'],[data-cmd='center'],[data-cmd='right'],[data-cmd='justify'])")];
  const marker = document.createElement("span");
  marker.className = "toolkit-writer-alignment-marker";
  marker.setAttribute("aria-hidden", "true");
  marker.hidden = true;
  group.dataset.toolkitWriterAlignment = "";
  group.append(marker);

  function align(animate) {
    const selected = choices.find(button => button.getAttribute("aria-pressed") === "true");
    const shown = Boolean(selected?.offsetWidth && selected?.offsetHeight);
    marker.toggleAttribute("data-toolkit-alignment-moving", shown && !marker.hidden && animate);
    marker.hidden = !shown;
    group.toggleAttribute("data-toolkit-alignment-painted", shown);
    if (!shown) return;
    marker.style.transform = `translate(${selected.offsetLeft}px, ${selected.offsetTop}px)`;
    marker.style.inlineSize = selected.offsetWidth + "px";
    marker.style.blockSize = selected.offsetHeight + "px";
  }

  const resize = new ResizeObserver(() => align(false));
  resize.observe(group);
  const state = new MutationObserver(() => align(true));
  for (const button of choices) {
    state.observe(button, {attributes:true, attributeFilter:["aria-pressed"]});
    resize.observe(button);
  }
  // ResizeObserver measures the initial selection before the first visible paint.
}
