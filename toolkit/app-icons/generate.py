#!/usr/bin/env python3
"""Render inward glass bevels on the canonical Toolkit app vectors and package Windows icons."""

import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)


def element(kind, **attrs):
    return ET.Element(f"{{{SVG}}}{kind}", attrs)


def child(parent, kind, **attrs):
    result = element(kind, **attrs)
    parent.append(result)
    return result


def glass_material(defs, name, color, tile):
    gradient = child(defs, "linearGradient", id=name, x1="16%", y1="0%", x2="76%", y2="100%")
    # The unshaded plateau retains the exact original paint. The rim transmits the surface below.
    if tile:
        stops = [(0, .68), (15, .81), (32, 1), (64, 1), (84, .89), (100, .73)]
    else:
        stops = [(0, .78), (24, 1), (72, 1), (100, .84)]
    for distance, opacity in stops:
        child(gradient, "stop", offset=f"{distance}%", **{"stop-color":color, "stop-opacity":str(opacity)})


def inset_depth(defs, name, distance, shine, shade):
    # Offsets come from the individual path's alpha, including any holes or stroke geometry.
    # Compositing back into that alpha keeps the approved front silhouette and its placement.
    effect = child(defs, "filter", id=name, **{"color-interpolation-filters":"sRGB", "filterUnits":"userSpaceOnUse",
                                            "x":"-24", "y":"-24", "width":"176", "height":"176"})
    for rim, direction, pigment, opacity in (("light", 1, "#F8FAFB", shine), ("depth", -1, "#0F1728", shade)):
        child(effect, "feOffset", **{"in":"SourceAlpha", "dx":str(direction * distance / 2),
                                    "dy":str(direction * distance), "result":"offset"})
        child(effect, "feComposite", **{"in":"SourceAlpha", "in2":"offset", "operator":"out", "result":"rim"})
        child(effect, "feFlood", **{"flood-color":pigment, "flood-opacity":str(opacity), "result":"paint"})
        child(effect, "feComposite", **{"in":"paint", "in2":"rim", "operator":"in", "result":rim})
    merge = child(effect, "feMerge")
    for layer in ("SourceGraphic", "depth", "light"):
        child(merge, "feMergeNode", **{"in":layer})


def glass(original):
    root = ET.parse(original).getroot()
    shapes = list(root.iter(f"{{{SVG}}}path"))
    defs = element("defs")
    root.insert(0, defs)
    inset_depth(defs, "glass-shell", distance=4, shine=.72, shade=.76)
    inset_depth(defs, "glass-mark", distance=1.65, shine=.67, shade=.47)
    materials = {}
    for index, shape in enumerate(shapes):
        tile = index == 0
        color = shape.get("fill", "none")
        if color.startswith("#"):
            if (color, tile) not in materials:
                name = "glass-paint-" + str(len(materials) + 1)
                glass_material(defs, name, color, tile)
                materials[(color, tile)] = name
            shape.set("fill", f"url(#{materials[(color, tile)]})")
        shape.set("filter", "url(#glass-shell)" if tile else "url(#glass-mark)")
    ET.indent(root)
    return ET.tostring(root, encoding="unicode") + "\n"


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
    for original in sorted((ROOT / "original").glob("*.svg")):
        target = ROOT / "glass" / original.name
        target.write_text(glass(original), encoding="utf-8")
        paths.extend([target, ROOT / "symbols" / original.name])
    if args.ico:
        native_icons(paths)


if __name__ == "__main__":
    main()
