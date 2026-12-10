"""Load Project HQ's local attachment store beside Documents."""

from pathlib import Path


def apply(header, bundle):
    source = (Path(__file__).parent / "toolkit-v054-project-files.js").read_text(encoding="utf-8")
    anchor = "function toolkitDocumentsFolders(entries) {"
    if bundle.count(anchor) != 1:
        raise ValueError("Project files need the Documents archive workflow.")
    return header, bundle.replace(anchor, source + "\n" + anchor, 1)
