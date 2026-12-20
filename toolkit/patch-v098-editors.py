"""Refine the Toolkit editor chrome without touching document content."""
from pathlib import Path


def apply(header, bundle):
    style = Path(__file__).with_name("editors-098.css").read_text(encoding="utf-8")
    if "</head>" not in header:
        raise ValueError("Toolkit editor styles require an HTML head")
    return header.replace("</head>", f'<style id="toolkit-editor-098">{style}</style></head>', 1), bundle
