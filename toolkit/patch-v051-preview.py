"""Load fixed, editable samples only inside the isolated website preview."""
from pathlib import Path


def apply(header, bundle):
    def replace_one(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Expected one website preview match for {old[:90]!r}")
        bundle = bundle.replace(old, new, 1)

    preview = Path(__file__).with_name("toolkit-v052-preview.js").read_text()
    router = 'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){'
    replace_one(router, preview + "\n" + router + "if(!toolkitWebsitePreviewAllows(t))return;")
    replace_one(
        'function Act(t){return Zke=Zke.then(async()=>{let e=t.workspace;',
        'function Act(t){return Zke=Zke.then(async()=>{let e=t.workspace;if(toolkitIsWebsitePreview())return;',
    )
    replace_one(
        'function toolkitOpenWorkspaceOverview(workspace, details = {}) {',
        'function toolkitOpenWorkspaceOverview(workspace, details = {}) {\n  if (toolkitIsWebsitePreview()) return toolkitWebsiteOpenSample(workspace);',
    )
    replace_one('async function AL(t){', 'async function AL(t){if(toolkitIsWebsitePreview())return;')
    overview = 'function H(L){if(L==="references"){r(L);return}'
    replace_one(overview, 'function H(L){if(toolkitIsWebsitePreview())return toolkitWebsiteOpenSample(L);if(L==="references"){r(L);return}')
    replace_one(
        'installToolkitOverviewScenes();',
        '''installToolkitOverviewScenes();
if (toolkitIsWebsitePreview()) {
  toolkitInstallWebsitePreview();
  toolkitLaunchView.then(() => toolkitWebsiteOpenSample("writer"));
}''',
    )
    return header, bundle
