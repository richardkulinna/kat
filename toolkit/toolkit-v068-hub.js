// A launcher can turn into an editor. The actual Documents window stays independent.
let toolkitNativeHubs = false;
if (go) {
  window.chrome.webview.addEventListener("message", ({data}) => {
    if (data?.type === "kulinna.features" && data.separateHubs === true && !toolkitNativeHubs && !toolkitIsolationArea()) {
      toolkitNativeHubs = true;
      const home = document.getElementById("home-workspace");
      new MutationObserver(() => document.dispatchEvent(new Event("kulinna:documents")))
        .observe(home,{attributes:true,attributeFilter:["data-docs-explorer"]});
      document.dispatchEvent(new Event("kulinna:documents"));
    }
  });
  window.toolkitNativeHub = area => {
    if (!toolkitNativeHubs) return false;
    // A visible editor cannot be an empty launcher. Route a known peer
    // directly to the host without walking every application's documents.
    const hub = area === "documents" || area === "toolkit";
    if (!hub) {
      if (!toolkitIsEditorArea(area) || toolkitAssignedWindowWorkspace === area) return false;
      if (toolkitPeerWindowAreas.has(area)) {
        bE({type:"kulinna.hub",area});
        return true;
      }
    }
    const home = document.getElementById("home-workspace");
    const docs = home.hasAttribute("data-docs-explorer");
    const idle = !home.hidden && !document.body.dataset.overview && !ure(Ls).length;
    if (area === "documents" || area === "toolkit") {
      if (idle && docs === (area === "documents")) return false;
      bE({type:"kulinna.hub",area});
      return true;
    }
    if (idle && !docs) {
      toolkitAssignedWindowWorkspace = area;
      return false;
    }
    bE({type:"kulinna.hub",area});
    return true;
  };
}
