"""Close only the emptied editor. Keep the Toolkit host identity tied to its view."""
from pathlib import Path

def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError((key,bundle.count(key)))
        bundle=bundle.replace(key,replacement)
    edit('let toolkitNativeHubs = false;', 'let toolkitNativeHubs = false, closeAnchor101 = false;')
    edit('      toolkitNativeHubs = true;', '      toolkitNativeHubs = true;\n      closeAnchor101 = data.closeAnchor101===true;')
    # Previous Bridge-5 hosts do not retire their main WebView on close-empty.
    # Route launches to a normal editor window there, preserving other editors.
    edit('    if (idle && !docs) {','    if (idle && !docs && (closeAnchor101 || !toolkitIsNativeDocumentsStartup())) {')
    edit('  if (toolkitNativeHubs && !local.length && toolkitAssignedWindowWorkspace === "home" && !toolkitPeerWindowAreas.has(workspace)) return false;',
         '''  if (toolkitNativeHubs && !local.length && toolkitAssignedWindowWorkspace === "home" && !toolkitPeerWindowAreas.has(workspace))
    return !closeAnchor101 && toolkitIsNativeDocumentsStartup() && toolkitIsEditorArea(workspace);''')
    edit('  if(go&&caller91)return toolkitAssignedWindowWorkspace;',
         '''  if(go && documents.length){
    const visible=documents.find(d=>d.workspace===activeWorkspace&&d.active) ||
      documents.find(d=>d.workspace===toolkitAssignedWindowWorkspace) || documents.find(d=>d.active) || documents[0];
    if(toolkitIsEditorArea(visible.workspace))return toolkitAssignedWindowWorkspace=visible.workspace;
  }
  if(go&&caller91)return toolkitAssignedWindowWorkspace;''')
    edit('    if (go && toolkitIsNativeDocumentsStartup()) return;','''    if (go && toolkitIsNativeDocumentsStartup() && !closeAnchor101) return;''')
    edit('      if (go) bE({type: "kulinna.close-empty"});','''      if(Object.values(Ls).some(app=>app.pendingChanges?.()))return;
      if (go) bE({type: "kulinna.close-empty"});''')
    header=header.replace('</head>','<style id="hierarchy101">'+(Path(__file__).parent/'hierarchy-101.css').read_text()+'</style></head>')
    return header,bundle
