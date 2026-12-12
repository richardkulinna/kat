// A launcher can turn into an editor. The actual Documents window stays independent.
let toolkitNativeHubs = false;
if (go) {
  window.chrome.webview.addEventListener("message", ({data}) => {
    if (data?.type === "kulinna.features" && data.separateHubs === true && !toolkitIsolationArea()) {
      toolkitNativeHubs = true;
      const home = document.getElementById("home-workspace");
      new MutationObserver(() => document.dispatchEvent(new Event("kulinna:documents")))
        .observe(home,{attributes:true,attributeFilter:["data-docs-explorer"]});
      document.dispatchEvent(new Event("kulinna:documents"));
    }
  });
  window.toolkitNativeHub = area => {
    if (!toolkitNativeHubs) return false;
    const home = document.getElementById("home-workspace");
    const docs = home.hasAttribute("data-docs-explorer");
    const idle = !home.hidden && !document.body.dataset.overview && !ure(Ls).length;
    if (area === "documents" || area === "toolkit") {
      if (idle && docs === (area === "documents")) return false;
      bE({type:"kulinna.hub",area});
      return true;
    }
    if (!toolkitIsEditorArea(area) || toolkitAssignedWindowWorkspace === area) return false;
    if (idle && !docs && !toolkitPeerWindowAreas.has(area)) {
      toolkitAssignedWindowWorkspace = area;
      return false;
    }
    bE({type:"kulinna.hub",area});
    return true;
  };
}
