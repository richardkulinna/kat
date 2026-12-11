#!/usr/bin/env python3
"""Render inward glass bevels on the canonical Toolkit app vectors and package Windows icons."""

import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
SVG = "http://www.w3.org/2000/svg"
WHITE = "#F8FAFB"
NAVY = "#0F1728"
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


def channels(color):
    return tuple(int(color[index:index + 2], 16) for index in (1, 3, 5))


def mixed_paint(color, other, amount):
    return "#" + "".join(f"{round(base + (tint - base) * amount):02X}"
                         for base, tint in zip(channels(color), channels(other), strict=True))


def inset_depth(defs, name, color, tile):
    # Offsets come from the individual path's alpha, including any holes or stroke geometry.
    # Compositing back into that alpha keeps the approved front silhouette and its placement.
    effect = child(defs, "filter", id=name, **{"color-interpolation-filters":"sRGB", "filterUnits":"userSpaceOnUse",
                                            "x":"-24", "y":"-24", "width":"176", "height":"176"})
    distance = 4 if tile else 1.65
    red, green, blue = channels(color)
    brightness = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
    if brightness >= .85:
        depth, shade = "#B8D5F0", .24
    elif brightness >= .28:
        depth, shade = mixed_paint(color, NAVY, .32), .49 if tile else .39
    else:
        depth, shade = NAVY, .76 if tile else .47
    reflection = mixed_paint(color, WHITE, .68)
    rims = (
        ("depth", -distance, depth, shade),
        ("reflection", distance, reflection, .32),
        ("highlight", distance * .38, "#FFFFFF", .90),
    )
    for rim, offset, pigment, opacity in rims:
        child(effect, "feOffset", **{"in":"SourceAlpha", "dx":str(offset / 2),
                                    "dy":str(offset), "result":"offset"})
        child(effect, "feComposite", **{"in":"SourceAlpha", "in2":"offset", "operator":"out", "result":"rim"})
        child(effect, "feFlood", **{"flood-color":pigment, "flood-opacity":str(opacity), "result":"paint"})
        child(effect, "feComposite", **{"in":"paint", "in2":"rim", "operator":"in", "result":rim})
    merge = child(effect, "feMerge")
    for layer in ("SourceGraphic", *(rim for rim, *_ in rims)):
        child(merge, "feMergeNode", **{"in":layer})


def glass(original):
    root = ET.parse(original).getroot()
    shapes = list(root.iter(f"{{{SVG}}}path"))
    defs = element("defs")
    root.insert(0, defs)
    materials = {}
    for index, shape in enumerate(shapes):
        tile = index == 0
        color = shape.get("fill", "none")
        solid_fill = color.startswith("#")
        pigment = color if solid_fill else shape.get("stroke", WHITE)
        if (pigment, tile) not in materials:
            suffix = str(len(materials) + 1)
            glass_material(defs, "glass-paint-" + suffix, pigment, tile)
            inset_depth(defs, "glass-depth-" + suffix, pigment, tile)
            materials[(pigment, tile)] = suffix
        suffix = materials[(pigment, tile)]
        if solid_fill:
            shape.set("fill", f"url(#glass-paint-{suffix})")
        shape.set("filter", f"url(#glass-depth-{suffix})")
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
