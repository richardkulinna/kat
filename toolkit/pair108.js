  // Keep the two identities, not titles or editor content. The window prefix
  // changes on restart, so use it only to disambiguate concurrent copies.
  if (!toolkitIsWebsitePreview()) {
    const storageKey=()=>"kulinna.toolkit.pair108"+toolkitDocumentUiScope();
    const available=()=>Array.from(rail86.children).filter(row=>row.dataset.documentKey && row.dataset.documentId);
    const identity=row=>[row.dataset.appAppearance,row.dataset.documentId,row.dataset.documentKey];
    const tab=row=>row.querySelector('[role="tab"]');
    function readPair(rows) {
      let pair;
      try {pair=JSON.parse(localStorage.getItem(storageKey()))} catch {}
      if(!Array.isArray(pair)||pair.length!==2||!pair.every(Array.isArray))return [];
      return pair.map(([area,id,key])=>{
        const matches=rows.filter(row=>row.dataset.appAppearance===area && row.dataset.documentId===id);
        return matches.length===1?matches[0]:matches.find(row=>row.dataset.documentKey===key);
      });
    }
    function choosePair(preferred) {
      if(document.querySelector("dialog:modal")||document.hidden)return;
      const rows=available(), pair=readPair(rows);
      const active=rows.find(row=>row.dataset.documentKey===(preferred||key86()));
      const selected=new Set(pair.filter(Boolean));
      if(preferred && active && !selected.has(active))selected.clear();
      if(!selected.size&&active)selected.add(active);
      if(rows.length===2)rows.forEach(row=>selected.add(row));
      const dialog=Po("dialog");
      dialog.id="pair108";
      dialog.setAttribute("aria-labelledby","pair108-title");
      const heading=Po("h2","Dokumentenpaar");
      heading.id="pair108-title";
      const instructions=Po("p",rows.length<2?"Öffne zuerst zwei Dokumente.":"Wähle zwei offene Dokumente. Mit F8 wechselst du zwischen ihnen. Umschalt + F8 ändert das Paar.");
      const list=Po("div","","pair108-list");
      const status=Po("p");
      status.setAttribute("role","status");
      const controls=Po("div","","pair108-actions");
      const action=(parent,text,fn)=>{
        const button=Po("button",text);
        button.type="button";
        button.onclick=fn;
        parent.append(button);
        return button;
      };
      const savePair=items=>{
        try {
          if(items.length)localStorage.setItem(storageKey(),JSON.stringify(items.map(identity)));
          else localStorage.removeItem(storageKey());
        }catch{
          status.textContent="Die Auswahl konnte nicht gespeichert werden.";
          return;
        }
        dialog.close();
      };
      if(pair.length)action(controls,"Paar lösen",()=>savePair([]));
      action(controls,"Abbrechen",()=>dialog.close());
      const save=action(controls,"Paar merken",()=>{
        const items=[...selected];
        if(items.length!==2||items.some(row=>!available().includes(row))){
          status.textContent="Die offenen Dokumente haben sich geändert. Öffne die Auswahl erneut.";
          return;
        }
        savePair(items);
      });
      const refresh=()=>{
        save.disabled=selected.size!==2;
        status.textContent=selected.size+" von 2 ausgewählt";
        rows.forEach((row,i)=>list.children[i].setAttribute("aria-pressed",String(selected.has(row))));
      };
      for(const row of rows){
        const area=row.dataset.appAppearance;
        const button=action(list,"",()=>{
          if(selected.has(row))selected.delete(row);
          else if(selected.size<2)selected.add(row);
          else {status.textContent="Wähle zuerst ein Dokument ab.";return}
          refresh();
        });
        button.innerHTML=toolkitTabLogo(area);
        button.append(Po("span",tab(row)?.getAttribute("aria-label")||"Unbenannt"),Po("small",apps[area]?.name||area));
      }
      refresh();
      dialog.append(heading,instructions,list,status,controls);
      dialog.addEventListener("close",()=>dialog.remove(),{once:true});
      dialog.onclick=event=>{if(event.target===dialog)dialog.close()};
      toolkitStopDocumentPeek();
      document.body.append(dialog);
      dialog.showModal();
    }
    document.addEventListener("kulinna:pair108",event=>choosePair(event.detail));
    document.addEventListener("kulinna:account-change",()=>document.getElementById("pair108")?.close());
    window.addEventListener("keydown",event=>{
      if(event.key!=="F8"||event.metaKey||event.altKey||event.ctrlKey||event.defaultPrevented||
          event.isComposing||document.hidden||document.querySelector("dialog:modal"))return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if(event.repeat)return;
      const pair=readPair(available());
      if(event.shiftKey||!pair[0]||!pair[1]||pair[0]===pair[1])return choosePair();
      const target=pair.find(row=>row.dataset.documentKey!==key86());
      const {documentKey,appAppearance}=target.dataset;
      // Preserve the live ProseMirror/CodeMirror selection and undo history.
      // Do not dispatch a second selection transaction on the next frame.
      tab(target).click();
      function focusPair(){
        if(key86()!==documentKey||_u!==appAppearance||document.body.dataset.overview||
            document.querySelector("dialog:modal"))return false;
        if(_u==="writer")De?.editor.view.focus();
        else if(_u==="text")zn?.focus();
        else if(_u==="data")document.getElementById("data-scroll")?.focus({preventScroll:true});
        return true;
      }
      if(!focusPair())requestAnimationFrame(()=>{
        const focused=document.activeElement;
        if(focused===document.body||rail86.contains(focused)||focused.closest("[inert],[hidden]"))focusPair();
      });
    },true);
  }
