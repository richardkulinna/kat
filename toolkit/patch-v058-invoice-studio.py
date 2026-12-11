"""Style the invoice draft toolbar and its form navigation."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    anchor = "</head>"
    if header.count(anchor) != 1:
        raise ValueError("Invoice studio stylesheet requires one closing head tag.")
    css = (ROOT / "toolkit-v058-invoice-studio.css").read_text(encoding="utf-8")
    return header.replace(anchor, f"<style>\n{css}\n</style>\n{anchor}", 1), bundle
