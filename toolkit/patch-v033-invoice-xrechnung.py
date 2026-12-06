"""Include the domestic XRechnung UBL generator in the Toolkit document."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    source = (ROOT / "toolkit-v033-xrechnung.js").read_text(encoding="utf-8")
    anchor = "const toolkitInvoiceKey = "
    if bundle.count(anchor) != 1:
        raise ValueError("Could not locate the XRechnung generator insertion point.")
    return header, bundle.replace(anchor, source + "\n" + anchor, 1)
