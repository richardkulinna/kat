"""Mount local workspaces after the regular launch and reuse Documents' file opener."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v070-hub.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v070-hub.js").read_text(encoding="utf-8")

    def edit(old,new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected hub anchor {old[:80]}")
        bundle=bundle.replace(old,new,1)

    anchor='function toolkitInstallFullText({apps, catalog, openArchive, go}) {'
    edit(anchor,anchor+'\n  toolkitInstallFullText.openDocument70 = openArchive;')
    anchor='function toolkitOpenPortalAppLink() {'
    edit(anchor,js+'\n/* KT_HUB70_REGISTER */\n'+anchor+'\n  if (toolkitHub70.route()) return;')
    anchor='void toolkitLaunchView.then(() => {\n  toolkitOpenPortalAppLink();'
    edit(anchor,'void toolkitLaunchView.then(() => {\n  toolkitHub70.ready();\n  toolkitOpenPortalAppLink();')
    # A direct workspace request takes priority over an automatic first-run tour.
    anchor='  try { if(localStorage.getItem(toolkitTourKey)==="done")return; } catch { return; }'
    edit(anchor,'  if (["boards","notes"].includes(new URLSearchParams(location.hash.slice(1)).get("app"))) return;\n'+anchor)
    return header.replace('</head>','<style media="screen">'+css+'</style>\n</head>',1),bundle
