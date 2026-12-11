"""Install the shared Toolkit interaction motion and exact control accents."""

from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    style = (root / "toolkit-v059-motion-ui.css").read_text(encoding="utf-8")
    source = (root / "toolkit-v059-motion-ui.js").read_text(encoding="utf-8")
    anchor = "installToolkitDepthTheme();"
    if header.count("</head>") != 1 or bundle.count(anchor) != 1:
        raise ValueError("Toolkit interaction motion installation anchors changed.")
    header = header.replace("</head>", "<style>\n" + style + "\n</style>\n</head>", 1)
    bundle = bundle.replace(anchor, anchor + "\n" + source + "\ninstallToolkitControlMotion();", 1)
    return header, bundle
