  // Entering the list never activates an editor. A released Ctrl commits once.
  // Browsers reserving Ctrl+Tab never forward it, so also expose Ctrl+period.
  let pending98;
  function choose98(index){
    const state=pending98;
    if(!state)return;
    const items=state.list.children;
    items[state.index]?.setAttribute("aria-selected","false");
    state.index=(index+items.length)%items.length;
    const selected=items[state.index];
    selected.setAttribute("aria-selected","true");
    state.list.setAttribute("aria-activedescendant",selected.id);
    selected.scrollIntoView({block:"nearest"});
  }
  function finish98(accept){
    const state=pending98;
    if(!state)return;
    pending98=null;
    state.panel.close();
    state.panel.remove();
    if(!accept)return;
    const wanted=state.keys[state.index];
    const tab=Array.from(rail86.children).find(row=>row.dataset.documentKey===wanted);
    if(!tab||key86()===wanted)return;
    tab.querySelector('[role="tab"]')?.click();
    requestAnimationFrame(()=>{
      if(key86()!==wanted||document.querySelector("dialog:modal")||
          document.activeElement!==document.body&&!rail86.contains(document.activeElement)&&
          !document.activeElement.closest("[inert],[hidden],#toolkit-open-documents"))return;
      if(_u==="writer")De?.editor.view.focus();
      else if(_u==="text")zn?.focus();
      else if(_u==="data")document.getElementById("data-scroll")?.focus({preventScroll:true});
    });
  }
  function open98(held,backward=false){
    if(pending98||document.querySelector("dialog:modal")||document.hidden)return false;
    track86();
    const available=new Map(Array.from(rail86.children).filter(el=>el.dataset.documentKey).map(el=>[el.dataset.documentKey,el]));
    if(available.size<2)return false;
    const keys=[...new Set([...Array.from(recent98).reverse().filter(id=>available.has(id)),...available.keys()])];
    const panel=Po("dialog");
    panel.id="recent98";
    panel.setAttribute("aria-labelledby","recent-title98");
    const title=Po("h2","Zuletzt aktiv");
    title.id="recent-title98";
    const hint=Po("p",held?"Strg loslassen zum Wechseln · Esc zum Abbrechen":"↑ ↓ auswählen · Eingabe zum Wechseln · Esc zurück");
    hint.id="recent-hint98";
    const list=Po("div","","recent-list98");
    list.id="recent-options98";
    list.setAttribute("role","listbox");
    list.setAttribute("aria-label","Offene Dokumente");
    list.setAttribute("aria-describedby",hint.id);
    list.tabIndex=0;
    list.autofocus=true;
    for(const [i,key] of keys.entries()){
      const tab=available.get(key),area=tab.dataset.appAppearance;
      const row=Po("div");
      row.id="recent-item98-"+i;
      row.setAttribute("role","option");
      row.setAttribute("aria-selected","false");
      row.innerHTML=toolkitTabLogo(area);
      const name=tab.querySelector('[role="tab"]')?.getAttribute("aria-label")||"Unbenannt";
      row.append(Po("span",name),Po("small",apps[area]?.name||area));
      row.onclick=()=>{choose98(i);finish98(true)};
      list.append(row);
    }
    const back=Po("button","Abbrechen");
    back.type="button";back.onclick=()=>finish98(false);
    const heading=Po("div","","recent-header98");
    heading.append(title,back);
    panel.append(heading,list,hint);
    panel.oncancel=e=>{e.preventDefault();finish98(false)};
    panel.onclick=e=>{if(e.target===panel)finish98(false)};
    toolkitStopDocumentPeek();
    document.body.append(panel);
    pending98={held,index:0,panel,list,keys};
    panel.showModal();
    choose98(backward?-1:key86()?1:0);
    return true;
  }
  document.addEventListener("kulinna:recent98",()=>open98(false));
  window.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||event.altKey||event.metaKey)return;
    const state=pending98;
    const cycle=event.ctrlKey&&(event.key==="Tab"||event.code==="Period");
    if(cycle){
      if(state)choose98(state.index+(event.shiftKey?-1:1));
      else if(!open98(true,event.shiftKey))return;
    }else if(!state)return;
    else if(event.key==="Escape")finish98(false);
    else if(event.target!==state.list)return;
    else if(event.key==="Enter"||event.key===" ")finish98(true);
    else if(event.key==="ArrowUp")choose98(state.index-1);
    else if(event.key==="ArrowDown")choose98(state.index+1);
    else if(event.key==="Home")choose98(0);
    else if(event.key==="End")choose98(-1);
    else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  window.addEventListener("keyup",event=>{
    if(event.key==="Control"&&!event.ctrlKey&&pending98?.held)finish98(true);
  },true);
  window.addEventListener("blur",()=>finish98(false));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)finish98(false)});
  document.addEventListener("kulinna:account-change",()=>{finish98(false);recent98.clear()});
