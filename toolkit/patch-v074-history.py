"""Mount a text and attachment history inside the collaboration view."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v074-history.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v074-history.js").read_text(encoding="utf-8")
    marker = "/* KT_HUB70_REGISTER */"
    if bundle.count(marker) != 1 or header.count("</head>") != 1:
        raise ValueError("Missing version history anchor")
    return header.replace("</head>", "<style>" + css + "</style></head>", 1), bundle.replace(marker, js + "\n" + marker, 1)
