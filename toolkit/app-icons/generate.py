#!/usr/bin/env python3
"""Regenerate the approved Toolkit app silhouettes and their Windows icon resources."""

import argparse
from html import escape
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
SVG = "http://www.w3.org/2000/svg"
NAVY = "#0F1728"
WHITE = "#F8FAFB"


def mix(a, b, weight):
    rgb = [round(int(a[i:i+2],16)*(1-weight) + int(b[i:i+2],16)*weight) for i in (1,3,5)]
    return "#" + "".join(f"{n:02X}" for n in rgb)


def pill(x, y, w, h):
    r = h / 2
    return (f"M{x+r} {y}h{w-h}a{r} {r} 0 0 1 0 {h}h{-w+h}"
            f"a{r} {r} 0 0 1 0 {-h}Z")


def rounded(w, h, r):
    return (f"M{r} 0H{w-r}Q{w} 0 {w} {r}V{h-r}Q{w} {h} {w-r} {h}"
            f"H{r}Q0 {h} 0 {h-r}V{r}Q0 0 {r} 0Z")


def folder(tab, w, h, shoulder):
    return (f"M14 0H{tab}Q{tab+6} 0 {tab+10} 5L{tab+16} {shoulder-3}"
            f"Q{tab+20} {shoulder} {tab+25} {shoulder}H{w-14}"
            f"Q{w} {shoulder} {w} {shoulder+14}V{h-16}Q{w} {h} {w-16} {h}"
            f"H16Q0 {h} 0 {h-16}V14Q0 0 14 0Z")


def sheet(w, h, fold):
    return (f"M15 0H{w-fold-5}Q{w-fold} 0 {w-fold+4} 4L{w-4} {fold-4}"
            f"Q{w} {fold} {w} {fold+5}V{h-15}Q{w} {h} {w-15} {h}H15"
            f"Q0 {h} 0 {h-15}V15Q0 0 15 0Z")


def quote(x, y):
    return (f"M{x+5} {y}h24q5 0 5 5v15q0 8 -6 15l-10 10q-2 2 -6 0"
            "q-3 -2 0 -6l8 -11H"+str(x+5)+"q-5 0 -5 -5V"+str(y+5)+"q0 -5 5 -5Z")


def document_icons():
    return {
        "documents": ("Documents", "#FB0C7F", 126, 97, folder(36,126,97,15), folder(43,126,97,20),
            [("light","M29 38H48Q53 38 56 41L63 47H93Q96 47 96 50Q96 53 93 53H60L49 45H29Q25 45 25 41.5Q25 38 29 38Z"),
             ("light",pill(37,66,54,8))], ""),
        "write": ("Write", "#0C7FFB", 98, 125, sheet(98,125,23), rounded(98,125,17),
            [("light",pill(20,33,38,7)),("light",pill(20,48,30,7)),("light",pill(20,63,22,7)),
             ("light","M38 96L44 79L70 50Q74 46 78 49L84 54Q88 58 84 62L58 91Q56 93 52 94L40 99Q36 100 38 96Z"),
             ("light",pill(41,105,24,7))], "M75 5L93 24H81Q75 24 75 18Z"),
        "present": ("Present", "#FC4D4D", 142, 83, rounded(142,83,17), rounded(142,83,17),
            [("light","M43 23V42H61A19 19 0 1 1 43 23Z"),
             ("accent","M49 22A19 19 0 0 1 63 36H49Z"),
             ("light",pill(77,29,39,7)),("light",pill(77,43,33,7)),("light",pill(77,57,22,7))], ""),
        "data": ("Data", "#04DEA6", 111, 105, rounded(111,105,19), rounded(111,105,19),
            [("accent",pill(22,25,67,8)),
             *[("light",pill(x,y,w,7)) for y in (45,60,75) for x,w in ((22,15),(44,45))]], ""),
        "pdf": ("PDF", "#FC4D4D", 100, 119, sheet(100,119,29), rounded(100,119,18),
            [("light",pill(21,46,52,7)),("light",pill(21,61,40,7)),
             ("accent",pill(20,78,59,15) + pill(28,83,43,5))], "M71 5L95 29H80Q71 29 71 20Z"),
        "code": ("Code", "#0C7FFB", 132, 91, rounded(132,91,18), rounded(132,91,18),
            [("accent","M32 29Q35 26 39 29L60 45Q64 48 60 51L39 66Q35 69 32 66Q28 62 32 59L48 48L32 36Q28 33 32 29Z"),
             ("light",pill(73,58,27,8))], ""),
        "references": ("References", "#7D67FC", 117, 106, rounded(117,106,22), rounded(117,106,22),
            [("accent",quote(18,31)),("light",quote(62,31))], ""),
        "design": ("Design", "#7D67FC", 113, 109,
            "M18 0H94Q113 0 113 19V66Q113 72 109 76L79 105Q75 109 68 109H18Q0 109 0 91V18Q0 0 18 0Z",
            "M18 0H94Q113 0 113 19V69Q113 76 108 81L83 105Q79 109 73 109H18Q0 109 0 91V18Q0 0 18 0Z",
            [("light","M24 70C34 70 40 62 48 51C59 35 70 29 88 29V37C73 37 65 43 54 57C45 70 37 78 24 78Z"),
             ("light","M20 53a5 5 0 1 1 10 0a5 5 0 0 1-10 0Z"),
             ("light","M78 53a5 5 0 1 1 10 0a5 5 0 0 1-10 0Z")], ""),
        "motion": ("Motion", "#FBA529", 125, 92,
            "M20 0H109Q125 0 122 17L111 76Q108 92 93 92H15Q0 92 1 77L6 17Q7 0 20 0Z",
            "M19 0H111Q125 0 123 15L114 78Q112 92 97 92H15Q0 92 2 77L6 16Q8 0 19 0Z",
            [("light","M88 18Q93 16 92 21L72 43L84 44Q88 45 85 48L43 76Q38 79 40 74L55 52L43 51Q39 50 42 46Z"),
             ("light",pill(24,30,21,6)),("light",pill(21,42,13,6))], ""),
        "rechnungen": ("Rechnungen", "#FFCF46", 97, 121,
            "M15 0H82Q97 0 97 15V112Q97 120 90 116L82 111L74 117Q71 119 68 117L58 111L48 117Q45 119 42 117L33 111L25 117Q22 119 19 117L12 112L7 116Q0 120 0 111V15Q0 0 15 0Z",
            rounded(97,121,17),
            [("light",pill(20,25,39,8)),("light",pill(20,45,24,7)),("light",pill(60,45,16,7)),
             ("light",pill(20,61,24,7)),("light",pill(60,61,16,7)),("accent",pill(20,81,56,10))], ""),
        "kulinna-toolkit": ("Kulinna Toolkit", "#FB0C7F", 117, 108, rounded(117,108,22), rounded(117,108,22),
            [("light","M59 21L90 35L59 49L28 35Z"),
             ("light","M27 48L59 62L91 48V57L59 72L27 57Z"),
             ("light","M23 66L59 82L95 66V75L59 92L23 75Z")], ""),
    }


def svg(content,w=192,h=192):
    content = "\n".join(line.rstrip() for line in content.splitlines())
    return f'<svg xmlns="{SVG}" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n{content}\n</svg>\n'


def position(w,h):
    return (107-w/2,109-h/2 + w*.09)


def linear(id_, stops):
    return '<linearGradient id="'+id_+'" x2="95%" y2="100%">' + "".join(
        f'<stop offset="{position}%" stop-color="{color}"/>' for position,color in stops
    ) + "</linearGradient>"


def artwork(key, data, kind):
    name, accent, w, h, front, rear, marks, fold = data
    mono = kind == "mono"
    id_ = key + "-" + kind
    label = escape(name + (" · Symbol" if mono else " · Glas"))
    x,y = position(w,h)
    f = f"matrix(1 -.18 0 1 {x:g} {y:g})"
    r = f"matrix(1 -.18 0 1 {x-21:g} {y-23:g})"
    title = f"<title>{label}</title>"
    if mono:
        margin = f" translate({w/2:g} {h/2:g}) scale(1.063) translate({-w/2:g} {-h/2:g})"
        cut = " ".join(path for _,path in marks)
        if fold:
            cut += " "+fold
        # The rear is clipped just outside the front. The compound front path cuts the motif out.
        ink = "#000000"
        return title+f'''
<defs><clipPath id="{id_}-seam" clipPathUnits="userSpaceOnUse"><path clip-rule="evenodd"
  transform="{f}{margin}" d="M-400 -400H400V400H-400Z {front}"/></clipPath></defs>
<g fill="{ink}">
  <g clip-path="url(#{id_}-seam)"><path d="{rear}" transform="{r}"/></g>
  <path fill-rule="evenodd" d="{front} {cut}" transform="{f}"/>
</g>'''

    special = key == "design"
    shell = NAVY if key == "pdf" else accent
    # Design uses the approved violet as its central visible surface.
    front_stops = [(0,mix(shell,WHITE,.14)),(36,shell),(61,shell),(100,mix(shell,NAVY,.21))] if special else [
        (0,mix(shell,NAVY,.43)),(47,mix(shell,NAVY,.72)),(72,mix(shell,NAVY,.58)),(100,mix(shell,NAVY,.29))]
    rear_stops = [(0,mix(shell,WHITE,.40 if key=="pdf" else .28)),(44,shell),(83,mix(shell,NAVY,.29)),(100,mix(shell,NAVY,.51))]
    edge = [(0,mix(shell,WHITE,.70)),(31,mix(shell,WHITE,.31)),(72,mix(shell,NAVY,.45)),(100,mix(shell,WHITE,.43))]
    marker = {"light": f"url(#{id_}-paper)", "accent":f"url(#{id_}-acc)"}
    front_marks = "\n".join(f'<path fill="{marker[tone]}" fill-rule="evenodd" d="{path}"/>' for tone,path in marks)
    extra = f'<path fill="url(#{id_}-paper)" d="{fold}"/>' if fold else ""
    vivid = accent
    return title+f'''
<defs>
  {linear(id_+"-rear",rear_stops)}
  {linear(id_+"-front",front_stops)}
  {linear(id_+"-edge",edge)}
  {linear(id_+"-paper", [(0,WHITE),(74,WHITE),(100,"#CFD7E8")])}
  {linear(id_+"-acc",[(0,mix(vivid,WHITE,.24)),(62,vivid),(100,vivid)])}
  <radialGradient id="{id_}-glow" cx="98%" cy="107%" r="80%">
    <stop stop-color="{mix(shell,WHITE,.48)}" stop-opacity=".65"/>
    <stop offset=".46" stop-color="{shell}" stop-opacity=".17"/>
    <stop offset="1" stop-color="{shell}" stop-opacity="0"/>
  </radialGradient>
  <filter id="{id_}-depth" x="-35%" y="-40%" width="170%" height="190%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="3.3"/><feOffset dx="0" dy="4"/>
    <feComponentTransfer><feFuncA type="linear" slope=".28"/></feComponentTransfer>
  </filter>
  <filter id="{id_}-mark" x="-25%" y="-28%" width="150%" height="155%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.25"/><feOffset dy="1.25"/>
    <feComponentTransfer><feFuncA type="linear" slope=".39"/></feComponentTransfer>
  </filter>
  <g id="{id_}-glyph">{front_marks}</g>
</defs>
<g transform="{r}">
  <path d="{rear}" filter="url(#{id_}-depth)"/>
  <path d="{rear}" transform="translate(0 2.0)" fill="{mix(shell,NAVY,.52)}" fill-opacity=".46"/>
  <path d="{rear}" fill="url(#{id_}-rear)" fill-opacity=".94" stroke="url(#{id_}-edge)" stroke-width="1.12"/>
</g>
<g transform="{f}">
  <path d="{front}" filter="url(#{id_}-depth)"/>
  <path d="{front}" transform="translate(0 2.2)" fill="{mix(shell,NAVY,.37)}" fill-opacity=".42"/>
  <path d="{front}" fill="url(#{id_}-front)" fill-opacity=".87"/>
  <path d="{front}" fill="url(#{id_}-glow)" stroke="url(#{id_}-edge)" stroke-width="1.45"/>
  {extra}
  <use href="#{id_}-glyph" filter="url(#{id_}-mark)"/>
  <use href="#{id_}-glyph"/>
</g>'''


def native_icons(paths):
    from PIL import Image

    sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
    with TemporaryDirectory(prefix="toolkit-icon-render-") as temporary:
        raster = Path(temporary) / "icon.png"
        for path in paths:
            subprocess.run(["inkscape", str(path), "--export-type=png", "--export-width=512", "--export-height=512",
                            f"--export-filename={raster}"], check=True, capture_output=True)
            with Image.open(raster) as source:
                rendered = source.convert("RGBA").resize((256, 256), Image.Resampling.LANCZOS)
            variants = [(path.parent.name, rendered)]
            if path.parent.name == "symbols":
                white = Image.new("RGBA", rendered.size, "white")
                white.putalpha(rendered.getchannel("A"))
                variants.append(("symbols-dark", white))
            for folder, image in variants:
                target = ROOT / "windows" / folder / f"{path.stem}.ico"
                target.parent.mkdir(parents=True, exist_ok=True)
                image.save(target, sizes=[(size, size) for size in sizes])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ico", action="store_true", help="Render Windows resources with Inkscape and Pillow.")
    args = parser.parse_args()
    paths = []
    for key, data in document_icons().items():
        for kind, folder in (("color", "glass"), ("mono", "symbols")):
            path = ROOT / folder / f"{key}.svg"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(svg(artwork(key, data, kind)), encoding="utf-8")
            paths.append(path)
    if args.ico:
        native_icons(paths)


if __name__ == "__main__":
    main()
