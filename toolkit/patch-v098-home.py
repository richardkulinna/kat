"""Start and library surfaces, shared between desktop and browser."""
from pathlib import Path


def apply(header, bundle):
    style = Path(__file__).with_name("home-098.css").read_text(encoding="utf-8")
    assert '</head>' in header and '#at-covers' in header + bundle
    return header.replace('</head>', '<style id="home-098">'+style+'</style></head>', 1), bundle
