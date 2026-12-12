"""Documents start screen and its Explorer subpage."""
from pathlib import Path


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected Documents anchor {old[:80]}")
        bundle = bundle.replace(old, new, 1)

    base = Path(__file__).parent
    css = (base / "toolkit-v066-docs.css").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style media=\"screen\">\n" + css + "\n</style>\n</head>", 1)
    anchor = 'function toolkitInstallDocumentsExplorer('
    patch(anchor, (base / "toolkit-v066-docs.js").read_text(encoding="utf-8") + "\n" + anchor)
    anchor = 'function toolkitCompactDocumentVisual(main, record, filename, original, readBlob) {'
    patch(anchor, anchor + '\n  toolkitBindQuickLook(main, record, filename, readBlob);')
    patch('    folder = folders.has(id) ? id : "";',
          '    toolkitExplorerView.reset();\n    folder = folders.has(id) ? id : "";')
    patch('    records(records, search) {\n      renderFolders(search);',
          '''    refreshListing: render,
    records(records, search) {
      renderFolders(search);
      if (toolkitExplorerView.smart) {
        return MG(records.filter(toolkitExplorerView.smart), "", sort.value);
      }''')
    return header, bundle
