const toolkitHub70 = (() => {
  const labels = {boards:"Boards", notes:"Notes"};
  function hubMark(area){
    const paths={
      boards:'<rect x="3" y="4" width="12" height="15" rx="3" fill="#8061d8"/><rect x="10" y="7" width="11" height="14" rx="3" fill="#73e0bf"/><path d="M13 11h5m-5 3h3" stroke="#15423e" stroke-width="1.6" stroke-linecap="round"/>',
      notes:'<path d="M3 5q0-3 3-3h12q3 0 3 3v10l-7 7H6q-3 0-3-3Z" fill="#ffca65"/><path d="M14 22v-5q0-2 2-2h5" fill="#eb7253"/><path d="M7 7h10M7 11h6" stroke="#63310b" stroke-width="1.8" stroke-linecap="round"/>',
      flow:'<path d="M6 6h10q4 0 4 3t-4 3H8q-4 0-4 3t4 3h10" stroke="#a88afa" stroke-width="3" fill="none"/><circle cx="6" cy="6" r="4" fill="#fa639e"/><path d="M15 13l8 5-8 5Z" fill="#33ccab"/>'
    };
    if(!Object.hasOwn(paths,area))return null;
    const mark=document.createElementNS("http://www.w3.org/2000/svg","svg");
    mark.setAttribute("viewBox","0 0 24 24");mark.setAttribute("aria-hidden","true");
    mark.style.cssText="width:22px;height:22px;vertical-align:middle;flex:none;stroke:none";
    mark.innerHTML=paths[area];return mark;
  }
  const handlers = new Map();
  let active, launched = false, mounted = false, pending;
  const eligible = () => !toolkitIsolationArea() && !toolkitIsWebsitePreview();
  const valid = area => Object.hasOwn(labels,area);
  function register(area,render) {
    if (!valid(area) || typeof render !== "function") throw new TypeError("Ungültiger Arbeitsbereich");
    handlers.set(area,render);
    resume();
  }
  function resume() {
    if (!launched || !mounted || !pending || !handlers.has(pending.area)) return;
    const {area,id}=pending;
    pending=null;
    open(area,id);
  }
  function mount() {
    const actions = document.getElementById("at-actions");
    if (!actions || !eligible()) return;
    for (const [area,icon,description] of [["boards","layout-template","Aufgaben auf Boards organisieren"],["notes","file-text","Notizen schreiben"]]) {
      const button = toolkitDocumentsControl(labels[area],icon,()=>open(area));
      button.id = "kt-open-"+area;
      const mark=hubMark(area);
      if(mark){button.dataset.toolkitNoIcon="";button.querySelector("svg")?.remove();button.prepend(mark)}
      button.title = description;
      button.setAttribute("aria-haspopup","dialog");
      actions.append(button);
    }
    mounted=true;
    resume();
  }
  function ready() {
    launched=true;
    if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",mount,{once:true});
    else mount();
  }
  function route() {
    const params=new URLSearchParams(location.hash.slice(1));
    const area=params.get("app");
    if (valid(area) && eligible() && !params.has("vorschau-weiter")) {
      open(area,params.get("id") || undefined);
      return true;
    }
    if ((params.has("app") || active?.routed) && close()===false) return true;
    return false;
  }
  function finish(state,restore) {
    if (active!==state) return true;
    try {
      if (state.cleanup?.()===false) return false;
    } catch {
      state.status.hidden=false;
      state.status.textContent="Änderungen konnten nicht gesichert werden. Prüfe den lokalen Speicher.";
      return false;
    }
    active=null;
    if (state.dialog.open) state.dialog.close();
    state.dialog.remove();
    if (restore && state.origin?.isConnected && state.origin.getClientRects().length)
      state.origin.focus({preventScroll:true});
    return true;
  }
  function close() {
    pending=null;
    if (!active) return;
    if (!finish(active,true)) return false;
    const url = new URL(location.href);
    const params = new URLSearchParams(url.hash.slice(1));
    if (valid(params.get("app"))) {
      params.delete("app");
      params.delete("id");
      url.hash=params.toString();
      try { history.replaceState(history.state,"",url); } catch {}
    }
  }
  function open(area,id) {
    if (!valid(area) || !eligible()) return;
    if (!mounted || !launched || !handlers.has(area)) { pending={area,id}; return; }
    if (toolkitGuardWorkspaceChange(()=>open(area,id))) return;
    const origin=active?.origin || (document.activeElement===document.body ?
      document.getElementById("kt-open-"+area) : document.activeElement);
    const previous=active?.dialog.dataset.area;
    if (active && !finish(active,false)) return false;
    // pushState does not fire hashchange. This avoids applying a note transfer twice.
    // Back and Forward reopen saved items by ID, never by replaying their contents.
    const url=new URL(location.href);
    const params=new URLSearchParams(url.hash.slice(1));
    if (previous && previous!==area && params.get("app")===previous) {
      params.set("app",area);
      if (typeof id==="string" && id) params.set("id",id);
      else params.delete("id");
      url.hash=params.toString();
      try {history.pushState(null,"",url);} catch {}
    }
    const dialog=document.createElement("dialog");
    dialog.id="kt-hub70";
    dialog.dataset.area=area;
    dialog.setAttribute("aria-labelledby","kt-hub70-title");
    dialog.innerHTML='<header><h2 id="kt-hub70-title"></h2><small>Lokal auf diesem Gerät</small></header><div class="kt-hub70-body"></div><p role="status" hidden></p>';
    const heading=dialog.querySelector("h2");
    heading.textContent=labels[area];
    const emblem=hubMark(area);
    if(emblem){emblem.style.marginInlineEnd="8px";heading.prepend(emblem)}
    const exit=toolkitDocumentsControl("Schließen","x",close,true);
    exit.id="kt-hub70-close";
    heading.parentElement.append(exit);
    const state=active={dialog,origin,status:dialog.lastElementChild,routed:params.get("app")===area};
    dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
    dialog.addEventListener("close",()=>{if (active===state && close()===false) dialog.showModal();});
    document.body.append(dialog);
    dialog.showModal();
    const container=dialog.querySelector(".kt-hub70-body");
    const fail=()=>{
      if (active!==state) return;
      state.status.hidden=false;
      state.status.textContent="Öffnen fehlgeschlagen. Schließe das Fenster und versuche es erneut.";
    };
    try {
      const result=handlers.get(area)(container,id);
      const attach=cleanup=>{
        if (typeof cleanup!=="function") return;
        if (active===state) state.cleanup=cleanup;
        else cleanup();
      };
      if (result?.then) result.then(attach,fail);
      else attach(result);
    } catch { fail(); }
  }

  // Resolve only actual catalogue entries. A stored link never acts as a URL or file path.
  async function catalogue() {
    const records=toolkitHomeArchiveRecords(await Br("documents"),Ls);
    const live=sp(Ls);
    const byId=new Map(live.map(item=>[toolkitDocumentKey(item.workspace,item.id),item]));
    const rows=new Map();
    const saved=new Set();
    const allowed = record => Object.hasOwn(Ls,record.workspace) && toolkitAccountHasAccess(record.workspace);
    for (const record of records) {
      if (!allowed(record)) continue;
      const key="archive:"+record.id;
      const open=record.documentId && byId.get(toolkitDocumentKey(record.workspace,record.documentId));
      if (open) saved.add(open);
      rows.set(key,{title:toolkitHomeName(record,true),record:open||record,archived:!open});
    }
    for (const record of live) if (!saved.has(record) && allowed(record)) {
      rows.set("open:"+toolkitDocumentKey(record.workspace,record.id),{title:toolkitHomeName(record,false),record});
    }
    return rows;
  }
  async function documents() {
    return Array.from(await catalogue(),([id,item])=>({id,title:item.title}));
  }
  async function openDocument(id) {
    const state=active;
    if (!state || state.opening || typeof id!=="string") return false;
    state.opening=true;
    try {
      const item=(await catalogue()).get(id);
      if (active!==state) return false;
      if (!item) throw new Error();
      if (item.archived) await toolkitInstallFullText.openDocument70(item.record);
      else Fm(item.record,Ls,us);
      if (active===state) close();
      return true;
    } catch {
      state.status.hidden=false;
      state.status.textContent="Das Dokument ist nicht verfügbar. Prüfe, ob es noch in Documents liegt.";
      return false;
    } finally { state.opening=false; }
  }
  return {register,open,close,documents,openDocument,ready,route};
})();
