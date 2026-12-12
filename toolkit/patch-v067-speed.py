"""Bundle bulk editor input and avoid redundant UI work while typing."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    code = (root / "toolkit-v067-code.js").read_text(encoding="utf-8")
    css = (root / "toolkit-v067-code.css").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style>" + css + "</style>\n</head>", 1)
    def replace(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected editor performance anchor: {old[:80]}")
        bundle = bundle.replace(old, new, 1)
    replace("function toolkitCodeHandleUpdate(update) {", code + "\nfunction toolkitCodeHandleUpdate(update) {")
    replace("  session.state = update.state;\n  const previousSources", """  session.state = update.state;
  if (update.docChanged || update.selectionSet) toolkitCodeQueueTools(!update.docChanged);
  const previousSources""")
    replace("const delay = large ? 115 : 60;", "const delay = large ? 210 : 90;")
    replace("if (!large) aA();", "if (!large && !transaction?.docChanged) aA();")
    replace('function aA(){_be||(_be=requestAnimationFrame(()=>{_be=null,De&&', 'function aA(){_be||(_be=requestAnimationFrame(()=>{_be=null,De&&!aa.hidden&&')
    replace('function toolkitIconLayers(workspace) {', '''var toolkitCachedLayers;
function toolkitIconLayers(workspace) {''')
    replace('  return Object.entries(toolkitIconAssets[name]).map(([variant, svg]) =>', '''  toolkitCachedLayers ??= new Map();
  if (toolkitCachedLayers.has(name)) return toolkitCachedLayers.get(name);
  const markup = Object.entries(toolkitIconAssets[name]).map(([variant, svg]) =>''')
    replace('base64,${svg}"/>\x60).join("");\n}', '''base64,${svg}"/>`).join("");
  toolkitCachedLayers.set(name, markup);
  return markup;
}''')
    replace('document.body.dataset.activeWorkspace=t;for(const area of Object.keys($k)){',
            'document.body.dataset.activeWorkspace!==t&&(document.body.dataset.activeWorkspace=t);for(const area of Object.keys($k)){')
    replace('for (const change of changes) for (const node of change.addedNodes) scan(node);',
            """for (const change of changes) {
      if (!change.addedNodes.length) continue;
      const parent = change.target;
      // Never traverse virtualized syntax spans, editable paragraphs or grid cells.
      // CodeMirror's find panel remains outside .cm-content.
      if (parent instanceof Element && parent.closest(".cm-content,.writer-paper,.data-grid-shell,.slide-surface,.design-surface,.pdf-sheet-slot")) continue;
      for (const node of change.addedNodes) {
        if (node instanceof Element && node.namespaceURI === "http://www.w3.org/1999/xhtml") scan(node);
      }
    }""")
    return header, bundle
