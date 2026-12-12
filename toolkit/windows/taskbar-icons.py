"""Regenerate the Windows shell source assets from the canonical glass icons (Pillow)."""
from io import BytesIO
from pathlib import Path
import argparse

from PIL import Image, ImageFilter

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
