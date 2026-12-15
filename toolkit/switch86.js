  const rail86=va("global-document-tabs");
  let current86,previous86;
  const key86=()=>rail86.querySelector('[aria-selected="true"]')?.closest('[data-document-key]')?.dataset.documentKey;
  function track86(){
    const id=key86();
    if(id&&id!==current86){ previous86=current86;current86=id; }
  }
  new MutationObserver(track86).observe(rail86,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-selected","data-document-key"]});
  track86();
  document.addEventListener("keydown",event=>{
    if(event.code!=="Backquote"||!event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.repeat||
       event.isComposing||document.querySelector("dialog:modal")||!previous86)return;
    const target=[...rail86.querySelectorAll("[data-document-key]")].find(node=>node.dataset.documentKey===previous86);
    if(!target)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const expected=previous86;
    target.querySelector('[role="tab"]')?.click();
    function refocus86(){
      if(key86()!==expected||document.querySelector("dialog:modal")||
          (document.activeElement!==document.body&&!rail86.contains(document.activeElement)&&!document.activeElement.closest("[hidden],[inert]")))return;
      const selector={writer:".writer-paper .ProseMirror",text:"#text-workspace .cm-content",data:"#data-scroll"}[document.body.dataset.activeWorkspace];
      if(selector)[...document.querySelectorAll(selector)].find(el=>el.getClientRects().length&&!el.closest("[inert]"))?.focus({preventScroll:true});
    }
    requestAnimationFrame(()=>{refocus86();requestAnimationFrame(refocus86)});
    const retry=setTimeout(refocus86,180);
    document.addEventListener("pointerdown",()=>clearTimeout(retry),{once:true,capture:true});
  },true);
  // Keep the live editor and its undo stack. Only release disposable preview
  // caches and a pristine offscreen Write placeholder under memory pressure.
  function trim86(){
    toolkitWarmThumbnails.clear();
    if(De?.placeholder && Ui.length===1 && !De.dirty && aa.hidden && De.editor.isEmpty){
      const empty=De;
      Ui.splice(0,1);
      De=null;
      empty.editor.destroy();
      empty.paper.remove();
      empty.tab.remove();
    }
  }
  window.addEventListener("memorypressure",trim86);
  document.addEventListener("visibilitychange",()=>{
    const mem=performance.memory;
    if(document.hidden&&mem&&mem.usedJSHeapSize>mem.jsHeapSizeLimit*.8)trim86();
  });
  document.addEventListener("kulinna:account-change",()=>{previous86=current86=null});
  // Preload the existing singletons on document intent as well as rail intent.
  let intent86;
  document.addEventListener("pointerover",event=>{
    const row=event.target.closest?.(".global-document-tab,.home-document");
    if(!row||row.contains(event.relatedTarget))return;
    clearTimeout(intent86);
    intent86=setTimeout(()=>{
      if(!row.matches(":hover")||navigator.connection?.saveData)return;
      const area=row.dataset.appAppearance||row.dataset.workspace;
      if(["pdf","design"].includes(area))toolkitEditors82?.preload(area);
    },90);
  },true);
