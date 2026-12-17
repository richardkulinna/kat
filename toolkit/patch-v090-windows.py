"""Only offer the Documents folder when the installed host supports it."""


def apply(header, bundle):
    def edit(anchor, replacement):
        nonlocal bundle
        if bundle.count(anchor) != 1:
            raise ValueError(f"Windows 0.90: unexpected anchor {anchor!r}")
        bundle = bundle.replace(anchor, replacement)

    edit("shortcuts.append(media,recover);", """shortcuts.append(media,recover);
  const localFolder90 = toolkitDocumentsControl("Im Explorer öffnen","folder",async()=>{
    localFolder90.disabled=true;
    try { await qU("open-documents-folder"); }
    catch (error) { window.alert(error.message || "Ordner konnte nicht geöffnet werden."); }
    finally { localFolder90.disabled=false; }
  });
  localFolder90.id="docs-open-folder90";
  localFolder90.title="Toolkit-Ordner für automatisch gesicherte Dateien öffnen";
  if(document.documentElement.hasAttribute("data-documents-folder90")) shortcuts.prepend(localFolder90);
  else window.addEventListener("toolkit:documents-folder90",()=>shortcuts.prepend(localFolder90),{once:true});""")
    edit("data.diskAutosave === true) {", """data.diskAutosave === true) {
      if(data.openDocumentsFolder===true) {
        document.documentElement.setAttribute("data-documents-folder90","");
        window.dispatchEvent(new Event("toolkit:documents-folder90"));
      }""")
    return header, bundle
