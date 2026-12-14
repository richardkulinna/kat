"""Use the native catalogue when the installed host exposes its capability."""
from pathlib import Path


def apply(header, bundle):
    anchor = 'function toolkitDocumentVersionScope() {'
    if bundle.count(anchor) != 1 or 'rows=await toolkitIndex85(rows)' not in bundle:
        raise ValueError('Missing document index bridge anchor')
    bridge = Path(__file__).with_name('toolkit-v085-index.js').read_text(encoding="utf-8")
    return header, bundle.replace(anchor, bridge + '\n' + anchor)
