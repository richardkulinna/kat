"""Keep the document explorer and the launch page independently addressable."""
def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Navigation anchor changed: {old[:90]}")
        bundle = bundle.replace(old, new)

    header = header.replace('Zurück zu Documents', 'Zurück').replace('id="home-title">Documents</h1>', 'id="home-title">Toolkit</h1>')
    edit('explorer.replaceChildren(kv("folder"),"Explorer");', 'explorer.replaceChildren(kv("folder"),"Documents");')
    edit('const back = toolkitDocumentsControl("Documents","arrow-left",()=>showExplorer(false));',
         'const back = toolkitDocumentsControl("Toolkit","arrow-left",()=>toolkitOpenHub(false));')
    edit('heading.append(back,kv("chevron-right"),Po("h1","Explorer"));',
         '''heading.append(Po("h1","Documents"));
  back.setAttribute("aria-label","Documents schließen und zu Toolkit zurückkehren");
  back.setAttribute("aria-keyshortcuts","Alt+ArrowLeft");
  explorer.after(back);''')
    edit('''  explorer.onclick=()=>showExplorer(true);''', '''  home.toolkitShowDocuments=showExplorer;
  explorer.onclick=()=>toolkitOpenHub(true);''')
    edit('''  document.addEventListener("click",event=>{
    if (event.target.closest('[data-at="home"],.at-logo') && home.hasAttribute("data-docs-explorer")) showExplorer(false);
  },true);''','')
    edit('''      showExplorer(false);
    }
  });''','''      toolkitOpenHub(false);
    }
  });''')
    edit('function toolkitOpenPortalAppLink() {', '''function toolkitOpenHub(documents, direct = false) {
  if (toolkitIsolationArea() || (toolkitIsWebsitePreview() && !/^#demo=(home|documents)$/.test(location.hash))) return;
  const home = va("home-workspace");
  if (!home.toolkitShowDocuments) {
    if (document.readyState === "loading" || document.readyState === "interactive")
      document.addEventListener("DOMContentLoaded", () => toolkitOpenHub(documents,direct), {once:true});
    return;
  }
  if (toolkitGuardWorkspaceChange(() => toolkitOpenHub(documents,direct))) return;
  if (!direct && window.toolkitNativeHub?.(documents ? "documents" : "toolkit")) return;
  toolkitBorrowedDocumentsOverview = "";
  toolkitBorrowedEditorOverview = undefined;
  us("home", {focus:false});
  home.toolkitShowDocuments(documents);
  (documents ? va("docs-back") : va("home-title")).focus({preventScroll:true});
}
va("home-workspace").toolkitOpenHub = toolkitOpenHub;
va("toolkit-new-window").toolkitCreateDocument = area => {
  if (area === "references") {
    if (toolkitGuardWorkspaceChange(() => va("toolkit-new-window").toolkitCreateDocument(area)) ||
        toolkitRouteAppWindow(area,{view:"new"})) return;
    us(area, {focus:false});
    va("refs-new").click();
  } else void AL(area);
};
function toolkitOpenPortalAppLink() {
  const request = new URLSearchParams(location.hash.slice(1));
  if (["documents","toolkit"].includes(request.get("app")) && !request.has("vorschau-weiter")) {
    toolkitOpenHub(request.get("app") === "documents",true);
    return;
  }''')
    edit('if (area === "home") us("home", {focus:false});','if (area === "home") toolkitOpenHub(false,true);')
    edit('  const overview = !["home", "invoice", "references"].includes(workspace);',
         '''  if (details.view !== "overview" && !details.sourceId && workspace !== "home" && window.toolkitNativeHub?.(workspace)) return;
  const overview = !["home", "invoice", "references"].includes(workspace);''')
    # Both close paths restore the same view. A programmatic navigation still bypasses restoration.
    edit('e("toolkit-settings-back").onclick=()=>requestSettingsClose(()=>closeSettings(true,false));',
         'e("toolkit-settings-back").onclick=()=>requestSettingsClose();')
    edit('view:()=>({area:_u,overview:Q0?.area}),restore:previous=>previous?.overview?Q0.show(previous.overview):us(previous?.area??"home",{focus:!1})',
         '''view:()=>({area:_u,overview:Q0?.area,id:Ls[_u]?.documents().find(item=>item.active)?.id}),
restore:previous=>{
  if (previous.overview) return Q0.show(previous.overview);
  const app = Ls[previous.area];
  us(previous.area,{focus:false});
  if (previous.id && app?.documents().some(item=>item.id===previous.id && !item.active)) {
    app.openDocument?.(previous.id,{focus:false});
  }
  if (previous.area === "references") va("refs-search").focus({preventScroll:true});
  else app?.focus?.();
}''')
    edit('  priorTrigger = document.activeElement;', '''  priorTrigger = document.activeElement;
  const remembered = homeWorkspace.toolkitFocusBeforeSettings;
  if (remembered?.isConnected && remembered.closest("#"+priorView.area+"-workspace")) priorTrigger = remembered;
  delete homeWorkspace.toolkitFocusBeforeSettings;''')
    edit('  if (returnToPrevious && (priorView?.area !== "home" || priorView?.overview)) restore(priorView);',
         '''  if (returnToPrevious && (priorView?.area !== "home" || priorView?.overview)) {
    restore(priorView);
    if (priorView.overview) e("overview-title").focus({preventScroll:true});
    else {
      const workspace = e(priorView.area+"-workspace");
      if (workspace.contains(priorTrigger) && priorTrigger.getClientRects().length)
        priorTrigger.focus({preventScroll:true});
      if (!workspace.contains(document.activeElement)) {
        const tab = [...workspace.querySelectorAll('[role=tab][aria-selected=true],button[aria-pressed=true]')]
          .find(item => !item.disabled && item.getClientRects().length);
        if (!tab && !workspace.hasAttribute("tabindex")) workspace.tabIndex = -1;
        (tab || workspace).focus({preventScroll:true});
      }
    }
    return;
  }''')
    return header, bundle
