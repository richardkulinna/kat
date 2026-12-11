"""Run limited samples in the real browser app inside the isolated portal frame."""

from pathlib import Path


def apply(header, bundle):
    anchors = {
        'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){':
            'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){if(!toolkitWebsitePreviewAllows(t))return;',
        'function Act(t){return Zke=Zke.then(async()=>{let e=t.workspace;':
            'function Act(t){return Zke=Zke.then(async()=>{let e=t.workspace;if(toolkitIsWebsitePreview())return;',
        'function toolkitOpenWorkspaceOverview(workspace, details = {}) {':
            'function toolkitOpenWorkspaceOverview(workspace, details = {}) {\n  if (toolkitIsWebsitePreview()) return toolkitWebsiteOpenSample(workspace);',
        'async function AL(t){\n': 'async function AL(t){\n  if(toolkitIsWebsitePreview())return;\n',
        'function H(L){if(L==="references"){r(L);return}':
            'function H(L){if(toolkitIsWebsitePreview())return toolkitWebsiteOpenSample(L);if(L==="references"){r(L);return}',
    }
    for old,new in anchors.items():
        if bundle.count(old)!=1:
            raise ValueError(f"Original preview anchor changed: {old}")
        bundle = bundle.replace(old,new,1)
    marker = 'installToolkitOverviewScenes();'
    if bundle.count(marker)!=1:
        raise ValueError("Original preview startup anchor changed.")
    source = Path(__file__).with_name("toolkit-v055-original-preview.js").read_text(encoding="utf-8")
    bundle = bundle.replace(marker, marker+"\n"+source+'''
if (toolkitIsWebsitePreview()) {
  toolkitInstallWebsitePreview();
  void toolkitLaunchView.then(() => toolkitWebsiteOpenSample("writer"));
}
''',1)
    return header,bundle
