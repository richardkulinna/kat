"""Add local project profile defaults using the existing Toolkit profiles and editors."""

from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    source = (root / "toolkit-v054-project-defaults.js").read_text(encoding="utf-8")
    anchor = "function toolkitDocumentsFolders(entries) {"
    if bundle.count(anchor) != 1:
        raise ValueError("Project defaults need the Documents archive workflow.")
    bundle = bundle.replace(anchor, source + "\n" + anchor, 1)
    style = """<style>
.toolkit-project-default-actions { display: flex; flex-wrap: wrap; gap: .45rem; }
.toolkit-project-default-actions button { min-block-size: 2.25rem; display: inline-flex; gap: .44rem; align-items: center; }
.toolkit-project-default-actions button > [aria-hidden="true"] {
  display: grid; place-items: center; inline-size: 1rem; block-size: 1rem; flex: none;
}
.toolkit-project-default-actions button > [aria-hidden="true"] svg { inline-size: 100%; block-size: 100%; }
.toolkit-project-default-caption { margin: 0 0 .4rem; }
.toolkit-project-default-feedback:empty { display: none; }
</style>
"""
    return header.replace("</head>", style + "</head>", 1), bundle
