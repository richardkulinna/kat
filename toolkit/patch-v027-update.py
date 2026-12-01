"""Show the Windows installer that is available from the public download page."""


def apply(header, bundle):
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
