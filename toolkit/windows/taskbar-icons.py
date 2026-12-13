"""Regenerate the Windows shell source assets from the canonical glass icons (Pillow)."""
from io import BytesIO
from pathlib import Path
import argparse
import json
import runpy

from PIL import Image, ImageChops, ImageFilter, ImageStat

ROOT = Path(__file__).resolve().parent


def render(asset):
    with Image.open(asset) as source:
        sizes = sorted(source.ico.sizes())
        face = source.convert("RGBA")
    assert face.size == (256, 256)
    # Reserve room for a tight contact shadow plus a soft penumbra even at 20/24 px.
    face = face.resize((232, 232), Image.Resampling.LANCZOS)
    icon = Image.new("RGBA", (256, 256))
    for offset, blur, opacity in [(5, 6, .34), (3, 2, .44)]:
        alpha = Image.new("L", icon.size)
        alpha.paste(face.getchannel("A"), (12, 8 + offset))
        layer = Image.new("RGBA", icon.size, (6, 12, 25))
        layer.putalpha(alpha.filter(ImageFilter.GaussianBlur(blur)).point(lambda n: round(n * opacity)))
        icon.alpha_composite(layer)
    icon.alpha_composite(face, (12, 8))
    output = BytesIO()
    icon.save(output, format="ICO", sizes=sizes)
    return output.getvalue()


def verify_mark(name, data):
    # Looking only at the rim misses the blank 0.83 glass tiles. Compare the
    # inner 60% of each frame. Monochrome symbols carry contrast in alpha.
    sizes = {16, 20, 24, 32, 40, 48, 64, 96, 128, 256}
    with Image.open(BytesIO(data)) as icon:
        if icon.ico.sizes() != {(n, n) for n in sizes}:
            raise ValueError(f"{name}: incomplete taskbar icon sizes")
        for n in sorted(sizes):
            frame = icon.ico.getimage((n, n)).convert("RGBA")
            inset = n // 5
            # Measure local edges so even a strong, smooth gradient cannot
            # masquerade as a symbol. Old blank icons scored <10, approved >28.
            center = frame.crop((inset, inset, n - inset, n - inset)).resize((12, 12))
            origin = center.crop((0, 0, 11, 11))
            edges = (ImageChops.difference(origin, center.crop((x, y, x + 11, y + 11)))
                     for x, y in ((1, 0), (0, 1)))
            if max(max(ImageStat.Stat(edge).stddev) for edge in edges) < 18:
                raise ValueError(f"{name} at {n}px: missing or low-contrast symbol")


def validate(files):
    for name, data in files.items():
        verify_mark(name, data)
    if len(set(files.values())) != len(files):
        raise ValueError("Duplicate taskbar icons")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    folder = ROOT / "taskbar-icons"
    if not args.check:
        folder.mkdir(exist_ok=True)
    for asset in sorted((ROOT.parent / "app-icons/windows/glass").glob("*.ico")):
        path = folder / asset.name
        data = render(asset)
        if args.check:
            if data != path.read_bytes():
                raise SystemExit(f"Regenerate {path} with taskbar-icons.py")
        else:
            path.write_bytes(data)
    integration = runpy.run_path(str(ROOT / "app-icon-integration.py"))
    files = integration["assets" if args.check else "source_assets"]()
    validate(files)
    if not args.check:
        (ROOT / "taskbar-icons.json").write_text(
            json.dumps(integration["digests"](files), indent=2, sort_keys=True) + "\n", encoding="utf-8")
