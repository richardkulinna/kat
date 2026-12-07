"""Install the per-editor status preferences after the shared drawer and menu."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Status bar anchor changed: {old[:120]!r}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    anchor = "var va=t=>document.getElementById(t),yct="
    script = (ROOT / "toolkit-v039-status-bar.js").read_text(encoding="utf-8")
    bundle = replace(bundle, anchor, script + "\n" + anchor)
    menu_item = 'f.setAttribute("role","menuitem"),f.disabled=!!h.disabled'
    bundle = replace(bundle, menu_item,
        'f.setAttribute("role",typeof h.checked=="boolean"?"menuitemcheckbox":"menuitem"),typeof h.checked=="boolean"&&f.setAttribute("aria-checked",String(h.checked)),f.disabled=!!h.disabled')
    bundle = replace(bundle, "      status.before(panel);",
        "      status.closest('#toolkit-invoice-status').before(panel);")
    invoice = '<p id="invoice-feedback" role="status" aria-live="polite"></p>'
    header = replace(header, invoice, '<footer id="toolkit-invoice-status">' + invoice + '</footer>')
    styles = (ROOT / "toolkit-v039-status-bar.css").read_text(encoding="utf-8")
    return header.replace("</style>", "\n" + styles + "\n</style>", 1), bundle
