"""Extend the existing accessible command picker and its keyboard navigation."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v066-commands.css").read_text(encoding="utf-8")
    commands = (root / "toolkit-v066-commands.js").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style>" + css + "</style>\n</head>", 1)
    header = header.replace('placeholder="Befehl oder Dokument suchen …"',
                            'placeholder="> Befehle · @ Dokumente · # Apps"')
    start = bundle.index("function g(){let v=Xke(a.value.trim()),k=")
    end = bundle.index("s.replaceChildren(...u.map(", start)
    bundle = bundle[:start] + "function g(){u=toolkitCommandResults(c,a.value)," + bundle[end:]
    for old, new in [
        ("function pct({apps:t,workspaces:e,go:n,current:r})", commands + "\nfunction pct({apps:t,workspaces:e,go:n,current:r})"),
        ('{label:"Speicherübersicht",icon:"save"', '...toolkitExtraCommands(),{label:"Speicherübersicht",icon:"save"'),
        ("function b(v){let k=u[v];k&&(h(),o.close(),k.run())}", "function b(v){let k=u[v];k&&(toolkitRememberCommand(k),h(),o.close(),k.run())}"),
    ]:
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected command palette anchor: {old}")
        bundle = bundle.replace(old, new, 1)
    return header, bundle
