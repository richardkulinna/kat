// The command list and ribbon both use the same local, active document.
async function toolkitSaveOverview() {
  const fields = toolkitStripDocuments(Ls).filter(item=>!item.nativeWindow).map(item=>{
    const on = toolkitDocumentAutosave.enabled(item.workspace,item.id);
    const status = on ? "Automatisch · lokal" : "Manuell";
    return {message: item.title + " · " + status + (item.dirty ? " · Ungesicherte Änderungen" : "")};
  });
  await Kt("Speicherübersicht", fields.length ? fields : [{message:"In diesem Fenster ist kein Dokument geöffnet."}], "Schließen");
}

function toolkitInstallAutosaveButton() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "kt-autosave";
  button.setAttribute("role","switch");
  button.setAttribute("aria-label","Automatisch speichern");
  button.innerHTML = '<span class="kt-save-label">Automatisch speichern</span><span class="kt-save-track" aria-hidden="true"></span>';
  let queued = false;
  function refresh() {
    queued = false;
    const target = toolkitVersionActiveDocument();
    const rail = target && document.querySelector(toolkitAdvancedRibbons[target.workspace]);
    if (!rail || !toolkitDocumentAutosave.supports(target.workspace, target.id)) {
      button.remove();
      return;
    }
    const active = toolkitDocumentAutosave.enabled(target.workspace,target.id);
    const state = String(active);
    if (button.getAttribute("aria-checked") !== state) button.setAttribute("aria-checked",state);
    const title = "Automatisch speichern für „" + target.title + "“ " + (active ? "ausschalten" : "einschalten");
    if (button.title !== title) button.title = title;
    // A sibling keeps the switch out of the horizontally scrolling tab list.
    if (rail.nextElementSibling !== button) rail.after(button);
  }
  function queue() {
    if (!queued) { queued = true; queueMicrotask(refresh); }
  }
  button.addEventListener("click", async event=>{
    event.stopPropagation();
    const target = toolkitVersionActiveDocument();
    if (!target || button.hasAttribute("aria-busy")) return;
    button.setAttribute("aria-busy","true");
    try {
      const {workspace,id} = target;
      const previous = toolkitDocumentAutosave.enabled(workspace,id);
      const next = await toolkitDocumentAutosave.set(workspace,id,!previous);
      if (previous !== next) e4(next ? "Lokal gespeichert. Weitere Änderungen werden automatisch gespeichert." : "Automatisches Speichern ist aus.");
    } catch (error) {
      e4("Die Speichereinstellung konnte nicht geändert werden. " + error.message);
    } finally {
      button.removeAttribute("aria-busy");
      refresh();
    }
  });
  for (const event of ["kulinna:documents","kulinna:workspace-changed","kulinna:overview"]) document.addEventListener(event,queue);
  window.addEventListener("toolkit-autosave-change",queue);
  const observer = new MutationObserver(queue);
  observer.observe(document.body,{attributes:true,attributeFilter:["data-active-workspace","data-overview"]});
  observer.observe(va("toolkit-preferences"),{attributes:true,attributeFilter:["hidden"]});
  va("references-workspace")?.addEventListener("click",queue);
  queue();
}
queueMicrotask(toolkitInstallAutosaveButton);
