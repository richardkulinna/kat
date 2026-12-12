"""Large-icon Explorer, document thumbnails and featured templates."""
from pathlib import Path


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected Explorer anchor {old[:90]}")
        bundle = bundle.replace(old, new, 1)

    base = Path(__file__).parent
    css = (base / "toolkit-v067-docs.css").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style media=\"screen\">\n" + css + "\n</style>\n</head>", 1)
    anchor = 'function toolkitInstallDocumentsExplorer('
    patch(anchor, (base / "toolkit-v067-docs.js").read_text(encoding="utf-8") + "\n" + anchor)
    patch('actions.append(explorer,zip,delivery);','actions.append(explorer,zip); filters.append(delivery);')
    patch('    listing.hidden = !visible.length;', '''    listing.hidden = !visible.length;
    if (toolkitLargeExplorer()) toolkitExplorerFolders(listing, folder);''')
    patch('    refreshListing: render,','''    refreshListing: render,
    browse: id => select(id, true, false, false),
    showView(id) {
      const index = toolkitDocumentsExplorerViews.findIndex(view => view.id === id);
      if (index < 0) return;
      viewIndex = index;
      Cr("archive.explorer-view.home",id);
      drawViewButton();
      drawTree();
    },''')
    patch('if (project) projectHub.open(folder, focus);','if (project && !toolkitLargeExplorer()) projectHub.open(folder, focus);')
    patch('toolkitBindQuickLook(main, record, filename, readBlob);','''toolkitBindQuickLook(main, record, filename, readBlob);
  if (toolkitLargeExplorer() && main.classList.contains("home-document-open")) {
    toolkitExplorerThumbnail(main, record, filename, readBlob);
  }''')
    patch('    const next = range ?? (toolkitAdditiveSelection(event) ? current.includes(id) ? current.filter(item=>item!==id) : [...current,id] : []);',
          '''    const next = range ?? (toolkitAdditiveSelection(event) ? current.includes(id) ? current.filter(item=>item!==id) : [...current,id] : toolkitLargeExplorer() ? [id] : []);''')
    patch('Y.addEventListener("click",async()=>{Y.disabled=!0,z("");try{if(!ne)', '''Y.addEventListener("click",async event=>{
      if (toolkitExplorerSingleClick(event)) return;
      Y.disabled=!0,z("");try{if(!ne)''')
    patch('const button = toolkitDocumentsControl(title, icon, action);\n      button.classList.add("toolkit-documents-tree-name");',
          '''const button = toolkitDocumentsControl(title, icon, event => {
        if (key.startsWith("file:") && container.id==="home-documents-explorer" && toolkitExplorerSingleClick(event)) return;
        action(event);
      });
      button.classList.add("toolkit-documents-tree-name");''')
    patch('    heading.textContent = project?.name || "Noch kein Projekt";',
          '''    heading.textContent = project?.name || "Noch kein Projekt";
    toolkitProjectSummary(contents, project, project ? members(project.id) : []);''')
    patch("    toolkitRecords(project);", """    toolkitRecords(project);
    toolkitArrangeProjectCards(toolkitList, project);""")
    return header, bundle
