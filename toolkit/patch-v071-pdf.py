"""Install local PDF tools next to the standard PDF exporter."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v071-pdf.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v071-pdf.js").read_text(encoding="utf-8")
    anchor = 'async function Prn(mode,defaultFormat){'
    if bundle.count(anchor) != 1:
        raise ValueError("PDF tool anchor missing")
    return header.replace('</head>', '<style>' + css + '</style></head>', 1), bundle.replace(anchor, js + '\n' + anchor, 1)
