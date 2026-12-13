#!/usr/bin/env python3
"""Render inward glass bevels on the canonical Toolkit app vectors and package Windows icons."""

import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
SVG = "http://www.w3.org/2000/svg"
WHITE = "#FFFFFF"
ET.register_namespace("", SVG)


def element(kind, **attrs):
    return ET.Element(f"{{{SVG}}}{kind}", attrs)


def child(parent, kind, **attrs):
    result = element(kind, **attrs)
    parent.append(result)
    return result


def glass_material(defs, name, color, tile):
    gradient = child(defs, "linearGradient", id=name, x1="10%", y1="0%", x2="82%", y2="100%",
                     **{"color-interpolation": "sRGB"})
    channels = [int(color[index:index + 2], 16) for index in (1, 3, 5)]
    # Keep the face opaque and the center at the original pigment. Every lighter stop adds pure white.
    light = (.15 if max(channels) <= 64 else .30) if tile else .12
    for distance, white in ((0, light), (13, light * .38), (31, 0), (100, 0)):
        pigment = "#" + "".join(f"{round(channel + (255 - channel) * white):02X}" for channel in channels)
        child(gradient, "stop", offset=f"{distance}%", **{"stop-color": pigment, "stop-opacity": "1"})


def inset_depth(defs, name, distance):
    # Offsets follow the original path and cutouts. Source-atop preserves the original edge alpha.
    effect = child(defs, "filter", id=name, **{"color-interpolation-filters":"sRGB", "filterUnits":"userSpaceOnUse",
                                            "x":"-24", "y":"-24", "width":"176", "height":"176"})
    underneath = "SourceGraphic"
    for rim, offset, opacity in (("reflection", distance, .18), ("highlight", distance * .34, .94)):
        child(effect, "feOffset", **{"in":"SourceAlpha", "dx":str(offset / 2),
                                    "dy":str(offset), "result":"offset"})
        child(effect, "feComposite", **{"in":"SourceAlpha", "in2":"offset", "operator":"out", "result":"rim"})
        child(effect, "feFlood", **{"flood-color":WHITE, "flood-opacity":str(opacity), "result":"paint"})
        child(effect, "feComposite", **{"in":"paint", "in2":"rim", "operator":"in", "result":"inset"})
        child(effect, "feComposite", **{"in":"inset", "in2":underneath, "operator":"atop", "result":rim})
        underneath = rim


def glass(original):
    root = ET.parse(original).getroot()
    shapes = list(root.iter(f"{{{SVG}}}path"))
    defs = element("defs")
    root.insert(0, defs)
    inset_depth(defs, "glass-shell", distance=4)
    inset_depth(defs, "glass-mark", distance=1.65)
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


def native_svg(path, temp):
    """Expand SVG2 shadows for Inkscape 1.4, which drops the entire filtered group."""
    tree = ET.parse(path)
    changed = False
    for effect in tree.iter(f"{{{SVG}}}filter"):
        shadow = effect.find(f"{{{SVG}}}feDropShadow")
        if shadow is None:
            continue
        if len(effect) != 1 or shadow.get("in", "SourceGraphic") != "SourceGraphic":
            raise ValueError(f"Unsupported composite drop shadow in {path}")
        effect.remove(shadow)
        child(effect, "feGaussianBlur", **{"in": "SourceAlpha", "stdDeviation": shadow.attrib["stdDeviation"]})
        child(effect, "feOffset", dx=shadow.attrib["dx"], dy=shadow.attrib["dy"], result="offset")
        child(effect, "feFlood", **{k: shadow.attrib[k] for k in ("flood-color", "flood-opacity")})
        child(effect, "feComposite", in2="offset", operator="in")
        merge = child(effect, "feMerge")
        child(merge, "feMergeNode")
        child(merge, "feMergeNode", **{"in": "SourceGraphic"})
        changed = True
    if not changed:
        return path
    target = Path(temp) / path.name
    tree.write(target, encoding="utf-8")
    return target


def native_icons(paths):
    from PIL import Image

    sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
    with TemporaryDirectory(prefix="toolkit-icon-render-") as temporary:
        raster = Path(temporary) / "icon.png"
        for path in paths:
            subprocess.run(["inkscape", str(native_svg(path, temporary)), "--export-type=png", "--export-width=512", "--export-height=512",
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
        assert target.is_file(), f"Missing hand-drawn glass asset {target}"
        paths.extend([original, target, ROOT / "symbols" / original.name])
    if args.ico:
        native_icons(paths)


if __name__ == "__main__":
    main()
