"""Mount Boards in the shared Notes/Boards window."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v070-boards.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v070-boards.js").read_text(encoding="utf-8")
    marker = "/* KT_HUB70_REGISTER */"
    if bundle.count(marker) != 1:
        raise ValueError("Missing Hub 0.70 registration anchor")
    return header.replace("</head>", "<style>" + css + "</style></head>", 1), bundle.replace(marker, js + "\n" + marker, 1)
