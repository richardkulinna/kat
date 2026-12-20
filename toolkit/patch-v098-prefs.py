"""0.98 · Settings and floating controls. No document or export styles."""
from pathlib import Path
import runpy


def apply(header, bundle):
    style = Path(__file__).with_name("prefs-098.css").read_text(encoding="utf-8")
    if "</head>" not in header:
        raise ValueError("Missing header for settings styles")
    header = header.replace("</head>", f"<style>{style}</style></head>", 1)
    # The sandbox reuses the current runtime. Refresh its pristine DOM after
    # all editor controls (including Present groups added in 0.90) exist.
    repack = runpy.run_path(str(Path(__file__).with_name("patch-v086-tourpack.py")))["apply"]
    return repack(header, bundle)
