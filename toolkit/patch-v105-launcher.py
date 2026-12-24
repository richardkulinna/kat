"""Do not let Explorer cache the launcher's AppUserModelID on a new app."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        assert bundle.count(key)==1,key
        bundle=bundle.replace(key,replacement)
    # A Bridge 5 UI update must also work on the older native hosts. Use the
    # established native launch path. Retain the current HWND for existing docs.
    edit('if (idle && !docs && (parkLauncher102 || !toolkitIsNativeDocumentsStartup())) {',
         'if (idle && !docs && !toolkitIsNativeDocumentsStartup()) {')
    edit('return !parkLauncher102 && toolkitIsNativeDocumentsStartup() && toolkitIsEditorArea(workspace);',
         'return toolkitIsNativeDocumentsStartup() && toolkitIsEditorArea(workspace);')
    # A transient empty publish while switching or restoring a local editor must
    # not send the home identity. A real close has its own close-empty message.
    edit('if(go&&caller91)return toolkitAssignedWindowWorkspace;', '''if(go&&caller91)return toolkitAssignedWindowWorkspace;
  if(go && !documents.length && toolkitWindowHadDocument && !document.body.dataset.overview &&
     activeWorkspace==="home" && toolkitIsEditorArea(toolkitAssignedWindowWorkspace) &&
     !document.querySelector("#home-workspace[data-docs-explorer]"))return toolkitAssignedWindowWorkspace;''')
    return header,bundle
