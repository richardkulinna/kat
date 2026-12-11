"""Refine Toolkit chrome sizing, native dropdown alignment, and document close controls."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    style = (ROOT / 'toolkit-v058-chrome.css').read_text(encoding="utf-8")
    if header.count("</head>") != 1:
        raise ValueError("Toolkit chrome requires a single document head.")
    header = header.replace("</head>", "<style>\n" + style + "\n</style>\n</head>", 1)

    start = bundle.index("function toolkitPositionLinkedMenu(surface, invoker) {")
    end = bundle.index("function toolkitEmptyContextMenu(", start)
    menu = (ROOT / 'toolkit-v058-linked-menu.js').read_text(encoding="utf-8")
    bundle = bundle[:start] + menu + "\n" + bundle[end:]
    stale_refresh = "toolkitRefreshDocumentTabSizing(tabs);"
    if bundle.count(stale_refresh) != 1:
        raise ValueError("Expected the document tab resize callback.")
    bundle = bundle.replace(stale_refresh, "toolkitDocumentTabMetrics.get(tabs)?.update();", 1)
    return header, bundle
