"""Give the Toolkit glass theme dimensional headings and finite lighting effects."""

from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    style = (root / "toolkit-v058-3d.css").read_text(encoding="utf-8")
    source = (root / "toolkit-v058-3d.js").read_text(encoding="utf-8")
    anchor = "installToolkitOverviewScenes();"
    if header.count("</head>") != 1 or bundle.count(anchor) != 1:
        raise ValueError("Toolkit 3D theme installation anchors changed.")
    header = header.replace("</head>", "<style>\n" + style + "\n</style>\n</head>", 1)
    bundle = bundle.replace(anchor, anchor + "\n" + source + "\ninstallToolkitDepthTheme();", 1)
    return header, bundle
