"""Pack only pristine markup and the in-memory IndexedDB shim, never user DOM."""
from pathlib import Path
from base64 import b64encode
import re
import zlib


def apply(header, bundle):
    vendor = Path(__file__).resolve().parent.parent / 'web/site-media/vendor'
    license_text = (vendor / 'fake-indexeddb.LICENSE').read_text(encoding='utf-8')
    shim = (vendor / 'fake-indexeddb.js').read_text(encoding='utf-8')
    body = header[header.index('<body'):header.index('<script type="application/json" id="toolkitSpellPack-payload"')]
    body = body.replace(" autofocus", "")
    source = '<script>/*' + license_text + '*/\n' + shim + '</script></head>' + body
    compressed = b64encode(zlib.compress(source.encode(), 9)[2:-4]).decode()
    head, end, rest = header.partition('</head>')
    head = re.sub(r'<style(?=[ >])', '<style data-kt-base', head)
    head += '<script id="kt-pristine" type="application/octet-stream">' + compressed + '</script>'
    return head + end + rest, 'const toolkitTourRuntime=document.currentScript;\n' + bundle
