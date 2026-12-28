"""Browse unopened apps in a single launcher. Preserve the owning editor on Windows."""
def apply(header, bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(f'launcher anchor {key[:70]} occurs {bundle.count(key)} times')
        bundle=bundle.replace(key,replacement,1)

    # The sidebar should only raise a *known* editor window. A hub message
    # for any other area used to create an empty HWND on Bridge 5.
    edit('function toolkitOpenWorkspaceOverview(workspace, details = {}) {',
         'function toolkitOpenWorkspaceOverview(workspace, details = {}, fromBar109 = false) {')
    edit('toolkitGuardWorkspaceChange(() => toolkitOpenWorkspaceOverview(workspace, details))',
         'toolkitGuardWorkspaceChange(() => toolkitOpenWorkspaceOverview(workspace, details, fromBar109))')
    edit('if (details.view !== "overview" && !details.sourceId && workspace !== "home" && window.toolkitNativeHub?.(workspace)) return;',
         '''if (details.view !== "overview" && !details.sourceId && workspace !== "home" &&
      (!fromBar109 || toolkitPeerWindowAreas.has(workspace)) && window.toolkitNativeHub?.(workspace)) return;
  if (fromBar109 && caller91) dismiss91();''')
    edit('toolkitOpenWorkspaceOverview(workspace, {view: "overview"});',
         'toolkitOpenWorkspaceOverview(workspace, {view: "overview"},true);')
    edit('toolkitWorkspaceClickTimer = setTimeout(() => toolkitOpenWorkspaceOverview(workspace), 420);',
         'toolkitWorkspaceClickTimer = setTimeout(() => toolkitOpenWorkspaceOverview(workspace,{},true), 420);')
    edit('} else toolkitOpenWorkspaceOverview(workspace);','} else toolkitOpenWorkspaceOverview(workspace,{},true);')
    edit('action: () => toolkitOpenWorkspaceOverview(workspace)}];','action: () => toolkitOpenWorkspaceOverview(workspace,{},true)}];')
    edit('toolkitOpenWorkspaceOverview(button.dataset.workspace, {view:"overview"});',
         'toolkitOpenWorkspaceOverview(button.dataset.workspace, {view:"overview"},true);')
    edit('function toolkitWindowWorkspace(activeWorkspace, documents) {','''var launcherArea109;
function launcherVisible109(area) {
  return !!launcherArea109 && launcherArea109===area &&
    (document.body.dataset.overview===area || ["invoice","references"].includes(area) && _u===area && !document.body.dataset.overview);
}
function toolkitWindowWorkspace(activeWorkspace, documents) {
  if (go && !documents.length && launcherVisible109(activeWorkspace) &&
      !toolkitBorrowedDocumentsOverview && !toolkitWindowHadDocument)
    return toolkitAssignedWindowWorkspace="home";''')
    # Preserve the shell identity of the underlying document when showing
    # an overview, but request its temporary launcher icon on capable hosts.
    edit('workspace:f,windowWorkspace,documentsHub:', '''workspace:f,windowWorkspace,launcher109:launcherVisible109(f)&&!h.some(row=>row.workspace===f),documentsHub:''')
    key='const forceOverview = details.view === "overview";'
    edit(key,key+'''
  launcherArea109=fromBar109 && !isolated && !details.sourceId && toolkitIsEditorArea(workspace) &&
    !toolkitPeerWindowAreas.has(workspace) && !Ls[workspace]?.documents().length ? workspace : undefined;''')
    edit('const name = toolkitIconAliases[area] || area;', '''const name = !hub && launcherVisible109(body.dataset.overview || area) &&
      !Ls[body.dataset.overview || area]?.documents().length ? "kulinna-toolkit" : toolkitIconAliases[area] || area;''')
    edit('["data-active-workspace","data-app-icon-style"],childList:true', '["data-active-workspace","data-app-icon-style","data-overview"],childList:true')
    edit('const watcher = new MutationObserver(refresh);\n  watcher.observe(document.body, {attributeFilter:["data-active-workspace","data-app-icon-style","data-overview"]',
         '''document.addEventListener("kulinna:documents",()=>{
    if(launcherArea109 && Ls[launcherArea109]?.documents().length){ launcherArea109=undefined; refresh(); }
  });
  const watcher = new MutationObserver(refresh);
  watcher.observe(document.body, {attributeFilter:["data-active-workspace","data-app-icon-style","data-overview"]''')
    # Apply preview to the actual live windows, not just the preference form.
    # A discarded choice restores the last persisted pack, also after a storage event.
    edit('function closeSettings(refocus = true, returnToPrevious = true) {\n  if (n.hidden) return;', '''r.addEventListener("change",event=>{
  const field=event.target;
  if (!n.hidden && field.name==="appIconStyle" && field.checked &&
      ["original","symbols","glass"].includes(field.value))toolkitApplyAppIconStyle(field.value);
});
function closeSettings(refocus = true, returnToPrevious = true) {
  if (n.hidden) return;
  if(document.body.dataset.appIconStyle!==i.appIconStyle)toolkitApplyAppIconStyle(i.appIconStyle);''')
    return header,bundle
