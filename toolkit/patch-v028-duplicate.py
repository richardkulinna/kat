"""Install native undo-aware object duplication and its optional slide geometry."""

from pathlib import Path


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single v0.28 object duplication anchor: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    # WU still applies the existing offset when called by ordinary duplicate buttons.
    bundle = replace(bundle, "function WU(t,e,n){", "function WU(t,e,n,u){")
    bundle = replace(bundle, "for(let s of a){s.id=r.get(s.id),r.has(s.captionFor)",
                     "for(let[index,s]of a.entries()){s.id=r.get(s.id),r.has(s.captionFor)")
    bundle = replace(bundle, "s.x+=20,s.y+=20}return a.map(s=>Ss(s,n))",
                     "u===undefined?(s.x+=20,s.y+=20):u&&Object.assign(s,u[index])}return a.map(s=>Ss(s,n))")
    script = Path(__file__).with_name("toolkit-power-duplicate.js").read_text()
    anchor = "var va=t=>document.getElementById(t),yct="
    return header, replace(bundle, anchor, script + "\n" + anchor)
