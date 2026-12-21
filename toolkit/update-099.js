  // Active HTML and the executable can have different versions after a UI delta.
  const desktop99 = document.getElementById("desktop-version");
  desktop99.textContent = "Oberfläche " + installed;
  const host99 = document.createElement("span");
  host99.id = "host-version99";
  host99.textContent = go ? "Windows-Host · Version nicht gemeldet" : "Browser";
  desktop99.after(host99);
  desktop99.parentElement.classList.add("version-row99");
  let hostBuild99 = "", launch99 = false, failure99 = false, shown99 = false;
  const channel99 = "kulinna.toolkit.update." + (go ? "windows" : "browser") + ".";
  const revision99 = channel99 + "active";
  const reset99 = () => {
    try {
      for (const suffix of ["result","confirmed","attempted"]) localStorage.removeItem(key(suffix));
    } catch {}
  };
  if (self === top && !toolkitIsWebsitePreview()) {
    try {
      const previous = localStorage.getItem(revision99);
      if (previous !== installed) {
        reset99();
        if (validVersion(previous)) {
          for (const name of ["result","confirmed","attempted"])
            localStorage.removeItem(channel99+previous+"."+name);
        }
        localStorage.setItem(revision99,installed);
      }
    } catch {}
  }

  // Session snapshots are committed by toolkitCheckpointForUpdate. Only keep a
  // pointer here, never a file, path, title, credential or second document copy.
  const recoveryKey99 = () => channel99+"resume."+toolkitDocumentVersionScope()+"."+vh;
  const recoveryStore99 = () => go ? localStorage : sessionStorage;
  function checkpoint99(target) {
    try {
      const focus = JSON.parse(recoveryStore99().getItem("kulinna.update-focus87."+toolkitDocumentVersionScope()));
      const marker = {source:installed,target,at:Date.now(),id:crypto.randomUUID()};
      if (focus?.version === target) Object.assign(marker,{area:focus.workspace,doc:focus.id});
      recoveryStore99().setItem(recoveryKey99(),JSON.stringify(marker));
      return marker.id;
    } catch {}
  }
  function forget99(id) {
    if (!id) return;
    try {
      const store=recoveryStore99(), key=recoveryKey99();
      if (JSON.parse(store.getItem(key))?.id===id) store.removeItem(key);
    } catch {}
  }
  function resume99() {
    if (!launch99 || shown99 || self!==top || toolkitIsWebsitePreview()) return;
    let mark;
    try { mark=JSON.parse(recoveryStore99().getItem(recoveryKey99())); } catch {}
    if (mark && (mark.source!==installed || !newer(mark.target) ||
        !Number.isFinite(mark.at) || Date.now()-mark.at>7*86400000)) {
      forget99(mark.id);
      mark=null;
    }
    if (!mark && !failure99) return;
    const valid = () => mark && toolkitIsEditorArea(mark.area) &&
      wh[mark.area]?.documents().some(d=>d.id===mark.doc);
    const box=document.createElement("aside");
    box.id="resume99";box.popover="auto";box.setAttribute("role","region");
    box.setAttribute("aria-label","Update unterbrochen");
    const title=document.createElement("strong"), copy=document.createElement("p");
    title.textContent="Update unterbrochen";
    copy.textContent="Version "+installed+" läuft weiter. "+(valid() ?
      "Dein zuletzt bearbeitetes Dokument ist wieder geöffnet." :
      "Du kannst mit dem lokalen Stand weiterarbeiten.");
    const keep=document.createElement("button"), retry=document.createElement("button");
    keep.type=retry.type="button";
    keep.textContent=valid()?"Zum Dokument":"Weiterarbeiten";
    retry.textContent="Erneut prüfen";
    box.append(title,copy,keep,retry);
    function close99() {
      forget99(mark?.id);
      box.remove();
      document.removeEventListener("kulinna:account-change",close99);
    }
    keep.onclick=()=>{
      close99();
      if(valid()){
        us(mark.area,{focus:false});
        wh[mark.area].openDocument(mark.doc,{focus:true});
      }
    };
    retry.onclick=async()=>{
      if(busy) { retry.textContent="Prüfung läuft …"; return; }
      retry.disabled=true;
      try {
        await request("check",true);
        if (!trigger.hidden && banner.popover) {
          close99();banner.showPopover();
        } else copy.textContent=settingsStatus.textContent || "Versuche es später erneut.";
      } finally { retry.disabled=false; retry.textContent="Erneut prüfen"; }
    };
    const show = () => {
      const modal = document.querySelector("dialog:modal");
      if (modal) return modal.addEventListener("close",show,{once:true});
      document.body.append(box);
      box.addEventListener("toggle",e=>{ if(e.newState==="closed") close99(); });
      document.addEventListener("kulinna:account-change",close99);
      box.showPopover();
    };
    shown99=true;
    show();
  }
  const register99=()=>Promise.resolve(toolkitLaunchView).then(()=>{launch99=true;resume99();},()=>{});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",register99,{once:true});
  else queueMicrotask(register99);
