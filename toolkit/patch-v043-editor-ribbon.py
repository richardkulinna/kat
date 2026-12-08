"""Share editor ribbon states and expose genuine clipped controls through overflow."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    anchor = "var va=t=>document.getElementById(t),yct="
    if bundle.count(anchor) != 1 or header.count("</head>") != 1:
        raise ValueError("Editor ribbon insertion anchor changed")
    source = (ROOT / "toolkit-v043-editor.js").read_text(encoding="utf-8")
    style = (ROOT / "toolkit-v043-editor.css").read_text(encoding="utf-8")
    return (header.replace("</head>", "<style>\n" + style + "\n</style>\n</head>", 1),
            bundle.replace(anchor, source + "\n" + anchor, 1))
