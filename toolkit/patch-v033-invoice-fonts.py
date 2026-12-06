"""Include a local, pinned PDF font engine without loading code over the network."""

import hashlib
from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    vendor = ROOT / "fonts" / "vendor"
    javascript = (vendor / "fontkit.umd.min.js").read_bytes().replace(b"\r\n", b"\n")
    if hashlib.sha256(javascript).hexdigest() != "d8df561b9fba98e24f2e5130e40948809281bbbc55a20c412359f1a0a5eb35a6":
        raise ValueError("The PDF font engine does not match @pdf-lib/fontkit 1.1.1.")
    license_text = (vendor / "FONTKIT-LICENSE.txt").read_text(encoding="utf-8")
    engine = f"""/* @pdf-lib/fontkit 1.1.1
{license_text}*/
let toolkitInvoiceFontEngine;
const toolkitInvoiceFontkit = {{
  create(bytes) {{
    if (!toolkitInvoiceFontEngine) toolkitInvoiceFontEngine = toolkitLoadInvoiceFontEngine();
    return toolkitInvoiceFontEngine.create(bytes);
  }},
}};
function toolkitLoadInvoiceFontEngine() {{
  const module = {{exports: {{}}}};
  const exports = module.exports;
{javascript.decode("utf-8")}
  return module.exports;
}}
"""
    anchor = "const toolkitInvoiceKey = "
    if bundle.count(anchor) != 1:
        raise ValueError("Could not locate the invoice font engine insertion point.")
    return header, bundle.replace(anchor, engine + anchor, 1)
