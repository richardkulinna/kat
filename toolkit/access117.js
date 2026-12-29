  // Inside the command palette. Enter remains the only keyboard confirmation.
  const speak117=document.createElement("span");
  speak117.className="sr117";
  speak117.setAttribute("role","status");
  speak117.setAttribute("aria-live","polite");
  speak117.setAttribute("aria-atomic","true");
  o.append(speak117);
  const help117=document.createElement("span");
  help117.id="command-help117";
  help117.className="sr117";
  help117.textContent="Mit Alt und einer Ziffer zu Treffer 1 bis 9 springen. Mit Bild auf oder Bild ab blättern. Mit Eingabe öffnen. F6 wechselt zwischen Suche und Fußzeile.";
  o.setAttribute("aria-describedby",help117.id);
  o.append(help117);
  const hint117=o.querySelector(".command-footer > span");
  if(hint117){
    const text=document.createElement("span");
    text.textContent=" · Alt+1–9 zum Treffer";
    hint117.append(text);
  }
  let timer117;
  function announce117(count){
    clearTimeout(timer117);
    if(!o.open||!count){speak117.textContent="";return} // The empty state has its own live role.
    timer117=setTimeout(()=>{
      if(o.open)speak117.textContent=count===1?"Ein Treffer":count+" Treffer";
    },240);
  }
  o.addEventListener("close",()=>{clearTimeout(timer117);speak117.textContent=""});
  a.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.shiftKey||!u.length)return;
    const direct=event.altKey&&/^[1-9]$/.test(event.key);
    if(!direct&&(event.altKey||!["PageDown","PageUp"].includes(event.key)))return;
    event.preventDefault();
    event.stopPropagation();
    if(direct&&Number(event.key)>u.length)return;
    const visible=Math.max(1,Math.floor(s.clientHeight/(s.children[d]?.offsetHeight||44)));
    const target=direct?Number(event.key)-1:Math.max(0,Math.min(u.length-1,d+(event.key==="PageDown"?visible:-visible)));
    m(target,true);
    s.children[target]?.scrollIntoView({block:"nearest",behavior:"instant"});
  },true);

  // Jump directly from form fields to the action row and back. No click,
  // save, discard or submission is triggered by moving focus.
  const previous117=new WeakMap();
  const actions117=".dialog-actions, .command-footer, footer, [data-actions117]";
  document.addEventListener("keydown",event=>{
    if(event.key!=="F6"||event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey)return;
    const dialog=event.target.closest?.("dialog[open]");
    if(!dialog||dialog.id==="slides-presentation")return;
    const focusable=node=>node&&!node.disabled&&!node.closest("[hidden],[inert]")&&node.getClientRects().length;
    const search=scope=>[...scope.querySelectorAll('button:not([disabled]),input:not([type=hidden]),select,textarea,a[href]')].filter(focusable);
    const groups=[...dialog.querySelectorAll(actions117)].map(search).filter(group=>group.length);
    if(!groups.length)return;
    const actions=groups.at(-1);
    let next;
    if(actions.includes(event.target)){
      const saved=previous117.get(dialog);
      next=saved&&dialog.contains(saved)&&focusable(saved)?saved:search(dialog).find(node=>!actions.includes(node));
    }else{
      previous117.set(dialog,event.target);
      next=event.shiftKey?actions.at(-1):actions.find(button=>button.matches(".primary,button[type=submit]"))||actions[0];
    }
    if(!next||next===event.target)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    next.focus({preventScroll:true});
    next.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
  },true);
  document.addEventListener("close",event=>previous117.delete(event.target),true);

  function reflow117(dialog){
    if(dialog.id==="slides-presentation")return;
    const zoom=Math.max(dialog.currentCSSZoom||1,document.documentElement.currentCSSZoom||1);
    const width=innerWidth/zoom,height=innerHeight/zoom;
    dialog.toggleAttribute("data-compact117",width<=480||height<=420);
    dialog.toggleAttribute("data-tiny117",width<260);
    if(dialog.hasAttribute("data-compact117")){
      dialog.style.setProperty("--width117",Math.floor(width-12)+"px");
      dialog.style.setProperty("--height117",Math.floor(height-12)+"px");
    }
  }
  document.addEventListener("beforetoggle",event=>{
    if(event.newState==="open"&&event.target.matches?.("dialog"))reflow117(event.target);
  },true);
  window.addEventListener("resize",()=>{
    for(const dialog of document.querySelectorAll("dialog[open]"))reflow117(dialog);
  });
  document.addEventListener("focusin",event=>{
    if(!event.target.matches?.(":focus-visible"))return;
    const dialog=event.target.closest("dialog[open][data-compact117]");
    if(!dialog)return;
    requestAnimationFrame(()=>{
      if(event.target===document.activeElement&&dialog.open)
        event.target.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
    });
  });
  // Keep the live node outside editor content and only update after navigation.
  const page117=speak117.cloneNode(false);
  page117.id="workspace-status117";document.body.append(page117);
  let frame117;
  document.addEventListener("kulinna:workspace-changed",()=>{
    cancelAnimationFrame(frame117);
    frame117=requestAnimationFrame(()=>{
      if(document.hidden||document.querySelector("dialog:modal"))return;
      const name=e[r()]?.name;
      if(name)page117.textContent=name+(document.body.dataset.overview?" · Übersicht":"");
    });
  });
