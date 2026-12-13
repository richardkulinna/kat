"""Install local PDF tools next to the standard PDF exporter."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v071-pdf.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v071-pdf.js").read_text(encoding="utf-8")
    anchor = 'async function Prn(mode,defaultFormat){'
    if bundle.count(anchor) != 1:
        raise ValueError("PDF tool anchor missing")
    css += (root / "toolkit-v077-pdf.css").read_text()
    start = bundle.index("async function SA(){let t=++mL")
    end = bundle.index("function LC(", start)
    layer = bundle[bundle.index("Dr=document.createElement",start):bundle.index(",Gk.replaceChildren(c)",start)]
    source = (root / "toolkit-v077-pdf.js").read_text().replace("/*PDF77_LAYER*/",layer+";")
    bundle = bundle[:start]+source+bundle[end:]
    bundle = bundle.replace("function LY(){yL()", "function LY(){pdf77Stop();yL()")
    bundle = bundle.replace("function Mrn(t){", "function Mrn(t){if(Dr?.closest('[data-pdf77]'))return;")
    bundle = bundle.replace("function LC(t,e=!1){U0=t,", """function LC(t,e=!1){for(const layer of Gk.querySelectorAll('.pdf-mark-layer'))layer.dataset.mode=t;U0=t,""")
    bundle = bundle.replace("async sourceMetadata(){let e=this.#t", "async chapters77(){return {doc:this.#t,outline:await this.#t.getOutline()}}async sourceMetadata(){let e=this.#t")
    return header.replace('</head>', '<style>' + css + '</style></head>', 1), bundle.replace(anchor, js + '\n' + anchor, 1)
