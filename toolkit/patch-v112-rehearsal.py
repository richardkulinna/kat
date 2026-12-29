"""Preserve slide takes, including repeat visits, and rehearse Motion keyframes."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    script = (root / "rehearsal-112.js").read_text(encoding="utf-8")
    style = (root / "rehearsal-112.css").read_text(encoding="utf-8")

    def before(anchor, html):
        nonlocal header, bundle
        if header.count(anchor) + bundle.count(anchor) != 1:
            raise ValueError(f"Rehearsal markup changed: {anchor}")
        header = header.replace(anchor, html + anchor)
        bundle = bundle.replace(anchor, html + anchor)

    before('<button type="button" id="slides-record-play"',
           '<button type="button" id="slides-record-last112" data-icon="repeat-2" class="present-command-tall" '
           'title="Mit denselben Klickabständen und Foliensprüngen wiederholen" disabled>Letzte Probe</button>')
    before('<label>Bildformat <select id="motion-format">',
           '<button type="button" id="motion-rehearse112" data-ui-icon="timer" aria-haspopup="dialog">Probelauf</button>')
    header = header.replace('</head>', '<style>' + style + '</style></head>', 1)
    start = bundle.index("function BNe({presenter:t,")
    end = bundle.index("function LNe({activeSlide:t,", start)
    bundle = bundle[:start] + script + "\n" + bundle[end:]
    for anchor, replacement in [
        ("...Er(t),slides:i.length?", "...Er(t),...readRoute112(t.route112,i),slides:i.length?"),
        ("...toolkitMotion72.camera(t.studio72),alignSnap:", "...toolkitMotion72.camera(t.studio72),...readMotion112(t.take112,t.duration),alignSnap:"),
        ('toolkitSaveCommands.set("motion",Ynn)', 'e("rehearse112",openMotion112),toolkitSaveCommands.set("motion",Ynn)'),
    ]:
        if bundle.count(anchor) != 1:
            raise ValueError(f"Rehearsal hook changed: {anchor}")
        bundle = bundle.replace(anchor, replacement)
    return header, bundle
