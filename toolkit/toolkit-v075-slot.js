// Reserve the session before reading its directory. A duplicated tab inherits
// sessionStorage, so the Web Lock remains authoritative even after a reload.
var toolkitExtraSlot75;
const toolkitWindowSlot75 = (() => {
  if (document.documentElement.hasAttribute("data-kt-practice") || !navigator.locks) return Promise.resolve();
  const native=go;
  const key="kt-browser-session75:"+location.pathname+":"+vh;
  if (!native) {
    try {
      const previous=sessionStorage.getItem(key);
      if (previous && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(previous))
        vh=toolkitExtraSlot75=toolkitIsolationSlot(previous);
    } catch {}
  }
  let closing=false;
  window.addEventListener("pagehide",event=>{
    if (!event.persisted) {closing=true;yet?.()}
  });
  return new Promise(resolve=>{
    function reserve(slot){
      navigator.locks.request(Oet+slot,{ifAvailable:!native},lock=>{
        if (!lock) {
          const id=crypto.randomUUID();
          try {sessionStorage.setItem(key,id)} catch {}
          vh=toolkitExtraSlot75=toolkitIsolationSlot(id);
          reserve(vh);
          return;
        }
        if(toolkitExtraSlot75){
          Qtt=cl("documents","text");
          hst=cl("data-open-documents","data");
          vke=cl("motion-session","motion")+"/";
          plt=cl("motion-active-session","motion");
          Rat=cl("references.pending-form","references");
        }
        resolve();
        if (!closing) return new Promise(release=>{yet=release});
      }).catch(()=>{resolve()});
    }
    reserve(vh);
    // Keep the native host's original startup behavior and window identities.
    if(native)resolve();
  });
})();
