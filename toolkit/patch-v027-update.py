"""Show the Windows installer that is available from the public download page."""


def apply(header, bundle):
    previous_banner = "border:1px solid #dac5ce;border-inline-start:3px solid #a60050;border-radius:6px;background:#fff9fc"
    themed_banner = (
        "border:1px solid var(--studio-rule);border-inline-start:3px solid var(--studio-action);"
        "border-radius:6px;background:var(--studio-sheet);color:var(--studio-ink)"
    )
    if header.count(previous_banner) != 1:
        raise ValueError("Expected the existing Windows update banner colors.")
    header = header.replace(previous_banner, themed_banner, 1)
    edits = (
        ('Kke={available:"Update herunterladen",',
         'Kke={"manual-available":"Windows-Setup öffnen",available:"Update herunterladen",'),
        ('check:"Kulinna Tools und GitHub werden gepr\\xFCft\\u2026"',
         'check:"Windows-Version wird geprüft …"'),
        ('let b={current:"Du verwendest die aktuelle Version.",available:',
         'let b={current:"Du verwendest die aktuelle Version.","manual-available":"Update verfügbar · Version "+s,available:'),
        ('l==="host"?window.open(Qrn,"_blank","noopener"):',
         '(l==="host"||l==="manual-available")?window.open(Qrn,"_blank","noopener"):'),
    )
    for old, new in edits:
        if bundle.count(old) != 1:
            raise ValueError(f"Expected a single Windows notification anchor: {old}")
        bundle = bundle.replace(old, new, 1)
    return header, bundle
