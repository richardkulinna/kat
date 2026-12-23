"""Delegate first launches to a real app HWND on hosts with the old shell bug."""

def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError((key, bundle.count(key)))
        bundle = bundle.replace(key, replacement)
    # Older hosts re-add an invisible taskbar button when switching a former
    # editor back to the hidden coordinator. Keep the coordinator home-only
    # there. A host capability, not the UI version, determines the safe route.
    edit("let toolkitNativeHubs = false, closeAnchor101 = false;",
         "let toolkitNativeHubs = false, closeAnchor101 = false, parkLauncher102 = false;")
    edit("closeAnchor101 = data.closeAnchor101===true;",
         """closeAnchor101 = data.closeAnchor101===true;
      parkLauncher102 = closeAnchor101 && data.parkLauncher102===true;""")
    edit("if (idle && !docs && (closeAnchor101 || !toolkitIsNativeDocumentsStartup()))",
         "if (idle && !docs && (parkLauncher102 || !toolkitIsNativeDocumentsStartup()))")
    edit("return !closeAnchor101 && toolkitIsNativeDocumentsStartup() && toolkitIsEditorArea(workspace);",
         "return !parkLauncher102 && toolkitIsNativeDocumentsStartup() && toolkitIsEditorArea(workspace);")
    return header, bundle
