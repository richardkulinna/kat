"""Read-only, page-aligned PDF comparison in the View ribbon."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    insert = '<form id="pdf-search-form"'
    install = 'function toolkitInstallCommentReview() {'
    if header.count(insert) != 1 or bundle.count(install) != 1:
        raise ValueError("PDF comparison integration point changed")
    header = header.replace(insert,
        '<button id="compare110" type="button" data-ui-icon="columns-2" aria-haspopup="dialog" '
        'data-pdf-needs-document disabled>Vergleichen</button>\n      ' + insert)
    style = (root / "compare-110.css").read_text(encoding="utf-8")
    script = (root / "compare-110.js").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style>\n" + style + "\n</style>\n</head>", 1)
    bundle = bundle.replace(install, install + "\n" + script + "\n")
    return header, bundle
