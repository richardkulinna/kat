"""Browse a Toolkit backup from Documents without replacing the open profile."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    script = (root / "archive-115.js").read_text(encoding="utf-8")
    css = (root / "archive-115.css").read_text(encoding="utf-8")
    attach = "shortcuts.append(media,recover);"
    helper = "function docs75Size(bytes) {"
    skip = "#csv93 [role=status],[contenteditable],textarea,pre,"
    for anchor in (attach, helper, skip):
        if bundle.count(anchor) != 1:
            raise ValueError(f"Archive hook changed: {anchor}")
    bundle = bundle.replace(helper, script + "\n" + helper)
    bundle = bundle.replace(attach, attach + """
  const browse115=toolkitDocumentsControl("Sicherung durchsuchen","folder-open",browseArchive115);
  browse115.id="docs-archive115";
  browse115.setAttribute("aria-haspopup","dialog");
  shortcuts.append(browse115);""")
    bundle = bundle.replace(skip, "#archive115," + skip)
    return header.replace("</head>", "<style>" + css + "</style></head>", 1),bundle
