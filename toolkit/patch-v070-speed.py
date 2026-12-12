"""Defer unused tab and grid layout. Unpack offline spell checking on demand."""
import base64
import json
import zlib


def apply(header, bundle):
    def change(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected startup anchor: {old[:70]}")
        bundle = bundle.replace(old, new, 1)

    # After first use the renderer still runs its normal cleanup on closing.
    change("function Iye(t,e,n,r,i){let{width:o,",
           "function Iye(t,e,n,r,i){if(!e&&!t.style.width&&!t.hasChildNodes())return;let{width:o,")
    change('const rail = tabs.parentElement;\n  const canvas = document.createElement("canvas").getContext("2d");',
           'const rail = tabs.parentElement;\n  let canvas;')
    change('const font = getComputedStyle(labels[0].label);',
           'canvas ??= document.createElement("canvas").getContext("2d");\n      const font = getComputedStyle(labels[0].label);')

    tag = '<script type="application/json" id="toolkitSpellWorkerSource-payload">'
    before, found, after = header.partition(tag)
    raw, end, rest = after.partition('</script>')
    if not found or not end or tag in rest:
        raise ValueError("Missing or repeated spelling payload")
    source = json.loads(raw).encode("utf-8")
    encoder = zlib.compressobj(9, wbits=-15)
    packed = encoder.compress(source) + encoder.flush()
    if zlib.decompress(packed, wbits=-15) != source:
        raise ValueError("Spelling worker round trip failed")
    header = (before + tag.replace("application/json", "application/octet-stream") +
              base64.b64encode(packed).decode("ascii") + end + rest)
    change('return toolkitSpellWorkerSourceCache ??= JSON.parse(document.getElementById("toolkitSpellWorkerSource-payload").textContent);',
           '''if (!toolkitSpellWorkerSourceCache) {
    Nm();
    toolkitSpellWorkerSourceCache = ire(toolkitPackedWorkerBytes("toolkitSpellWorkerSource-payload"));
  }
  return toolkitSpellWorkerSourceCache;''')
    return header, bundle
