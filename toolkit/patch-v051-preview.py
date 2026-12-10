"""Keep the public website's in-memory Toolkit preview within its four apps."""


def apply(header, bundle):
    def replace_one(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Expected one website preview match for {old[:90]!r}")
        bundle = bundle.replace(old, new, 1)

    router = 'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){'
    replace_one(router, '''function toolkitWebsitePreviewAllows(area) {
  return !document.documentElement.hasAttribute("data-toolkit-website-preview") ||
    ["writer", "slides", "data", "text"].includes(area);
}
''' + router + '''
  if (!toolkitWebsitePreviewAllows(t)) {
    if (t !== "home") return;
    t = toolkitWebsitePreviewAllows(_u) ? _u : "writer";
  }
''')
    replace_one(
        'function Act(t){return Zke=Zke.then(async()=>{let e=t.workspace;',
        'function Act(t){return Zke=Zke.then(async()=>{let e=t.workspace;if(!toolkitWebsitePreviewAllows(e))return;',
    )
    replace_one(
        'function toolkitOpenWorkspaceOverview(workspace, details = {}) {',
        'function toolkitOpenWorkspaceOverview(workspace, details = {}) {\n  if (!toolkitWebsitePreviewAllows(workspace)) return;',
    )
    replace_one('async function AL(t){', 'async function AL(t){if(!toolkitWebsitePreviewAllows(t))return;')
    overview = 'function H(L){if(L==="references"){r(L);return}'
    replace_one(overview, 'function H(L){if(!toolkitWebsitePreviewAllows(L))return;if(L==="references"){r(L);return}')
    replace_one(
        'return [...new Set([...preferred, ...areas])].filter(area => available.has(area));',
        'return [...new Set([...preferred, ...areas])].filter(area => available.has(area) && toolkitWebsitePreviewAllows(area));',
    )
    replace_one(
        'installToolkitOverviewScenes();',
        '''installToolkitOverviewScenes();
if(document.documentElement.hasAttribute("data-toolkit-website-preview"))
  toolkitLaunchView.then(() => toolkitOpenWorkspaceOverview("writer", {view:"overview"}));''',
    )
    return header, bundle
