  // This panel is shared with the other editors. All selection state belongs
  // to the current PDF dialog, except the saved keys on the project itself.
  const toolbar100 = Po("section","","round100");
  toolbar100.setAttribute("aria-label","Prüfrunde");
  const hint100 = Po("p");
  hint100.setAttribute("role","status");
  const actions100 = Po("div");
  function button100(name, key, icon, action) {
    const button = Po("button");
    button.type = "button";
    button.id = "round100-"+key;
    button.append(kv(icon), Po("span",name));
    button.onclick = action;
    return button;
  }
  function caption100(button, text) {
    button.lastElementChild.textContent = text;
  }
  const inPdf100 = () => session?.scope.area==="pdf" && toolkitCommentReviewCurrent(session.scope);
  const key100 = row => row.mark92 ? "note/"+row.anchor.pdfSource+"/"+row.mark92.id : "comment/"+row.id;
  const members100 = () => {
    const ids = new Set(Be.project.reviewRound100);
    return records.filter(row=>ids.has(key100(row)));
  };

  function order100(row) {
    const page = Be.project.pages[row.page92];
    if(!page)return;
    const rect = row.anchor.pdfBoxes?.[0] ?? row.anchor.pdfPoint ?? row.mark92 ??
      page.marks.find(mark=>mark.id===row.anchor.markId);
    if(!rect)return;
    return rect92({x:rect.x,y:rect.y,width:rect.width||0,height:rect.height||0},page.rotation);
  }
  function compare100(a,b) {
    if(a.page92!==b.page92)return a.page92-b.page92;
    const pa=order100(a),pb=order100(b);
    if(!pa||!pb)return Number(!!pb)-Number(!!pa);
    return pa.y-pb.y || pa.x-pb.x;
  }

  function resetView100(view) {
    filter = view.filter;
    inputs.get(filter).checked = true;
    search.value = view.query;
    resetCopy();
    status.textContent = "";
    render();
  }

  const edit100 = button100("Prüfrunde erstellen","edit","list-checks",()=>{
    if(!inPdf100())return;
    if(session.draft100) {
      session.draft100 = null;
      resetView100(session.before100);
    } else {
      session.before100 = {filter,query:search.value};
      session.draft100 = new Set(members100().map(key100));
      resetView100({filter:"all",query:""});
    }
    edit100.focus();
  });
  const save100 = button100("Auswahl speichern","save","check",()=>{
    if(!inPdf100()||!session.draft100)return;
    const ids = records.map(key100).filter(id=>session.draft100.has(id));
    // Replace instead of mutating the array; PDF history shares snapshots.
    ic(()=>{ Be.project.reviewRound100 = ids; });
    session.draft100 = null;
    session.roundOnly100 = ids.length>0;
    resetView100({filter:"all",query:""});
    rememberView();
    status.textContent = ids.length ? "Auswahl übernommen. Als KPDF speichern, um die Runde mitzunehmen." : "Prüfrunde entfernt. Alle Kommentare bleiben erhalten.";
    (first100.hidden ? edit100 : first100).focus();
  });
  const toggle100 = button100("Nur Prüfrunde","filter","list-filter",()=>{
    if(!inPdf100())return;
    session.roundOnly100 = !session.roundOnly100;
    resetView100({filter:"all",query:""});
    rememberView();
  });
  const first100 = button100("Erste offene Stelle","continue","locate-fixed",()=>{
    if(!inPdf100())return;
    const next = members100().find(row=>!row.resolved);
    if(next)void jump100(next,first100);
  });
  actions100.append(edit100,save100,toggle100,first100);
  toolbar100.append(hint100,actions100);
  toolbar100.hidden = true;
  search.id = "round100-search";
  search.after(toolbar100);

  function refreshRound100() {
    toolbar100.hidden = !inPdf100();
    if(toolbar100.hidden)return records;
    const selected = members100();
    const pending = selected.filter(row=>!row.resolved);
    const draft = session.draft100;
    const hasRound = selected.length>0;
    if(!hasRound)session.roundOnly100 = false;
    edit100.disabled = !records.length && !draft;
    if (edit100.getAttribute("aria-expanded") !== String(!!draft)) {
      edit100.setAttribute("aria-expanded",String(!!draft));
      edit100.firstElementChild.replaceWith(kv(draft ? "x" : "list-checks"));
    }
    caption100(edit100,draft?"Abbrechen":hasRound?"Auswahl ändern":"Prüfrunde erstellen");
    save100.hidden = !draft;
    toggle100.hidden = !!draft || !hasRound;
    caption100(toggle100,session.roundOnly100?"Alle Kommentare":"Nur Prüfrunde");
    first100.hidden = !!draft || !pending.length;
    hint100.hidden = !draft && !hasRound;
    if(draft) {
      const current = new Set(records.map(key100));
      for(const id of draft)if(!current.has(id))draft.delete(id);
      hint100.textContent = "Kommentare auswählen · "+draft.size+" von "+records.length;
      save100.disabled = !draft.size&&!hasRound;
      caption100(save100,!draft.size&&hasRound?"Runde entfernen":"Auswahl speichern");
    } else if(hasRound) {
      hint100.textContent = pending.length ?
        "Prüfrunde · "+pending.length+" von "+selected.length+" offen" :
        "Prüfrunde abgeschlossen · "+selected.length+" erledigt";
    }
    return session.roundOnly100&&!draft ? selected : records;
  }

  function picker100(row,location,message) {
    const pick = Po("label","","round100-pick");
    const box = Po("input");
    box.type = "checkbox";
    box.checked = session.draft100.has(key100(row));
    box.addEventListener("change",()=>{
      const draft = session?.draft100;
      if(!inPdf100()||!draft)return;
      if(box.checked) draft.add(key100(row));
      else draft.delete(key100(row));
      refreshRound100();
    });
    if(row.resolved)location.textContent += " · Erledigt";
    pick.append(box,location,message);
    return pick;
  }

  // The default Open filter removes a completed row immediately. Keep its
  // inverse action accessible until the next interaction, including for notes.
  function reopen100(scope,row) {
    const undo = button100("Wieder öffnen","reopen","undo-2",async()=>{
      if(!inPdf100()||session.scope.key!==scope.key)return;
      const current = records.find(item=>key100(item)===key100(row));
      if(!current?.resolved) {
        status.textContent = "Der Kommentar ist nicht mehr erledigt.";
        return;
      }
      undo.disabled = true;
      try {
        if(current.mark92) {
          if(!Be.project.pages[current.page92]?.marks.includes(current.mark92))throw Error();
          ic(()=>{current.mark92.resolved92=false;});
        } else await toolkitCommentToggleStatus(scope,current,undo);
        if(session?.scope.key!==scope.key || !dialog.open)return;
        await load();
        status.textContent = "Kommentar wieder geöffnet.";
        const target = [...list.children].find(li=>li.dataset.commentReviewId===row.id);
        (target?.querySelector(".toolkit-comment-status-action")??inputs.get(filter)).focus();
      } catch {
        if(session?.scope.key===scope.key)status.textContent = "Kommentar konnte nicht wieder geöffnet werden.";
      }
    });
    status.append(" ",undo);
  }
