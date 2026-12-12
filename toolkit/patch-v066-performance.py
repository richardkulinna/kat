"""Pack the offline voice engine and reuse parsed button glyphs."""

import base64
import json
import zlib


def change(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Unexpected Toolkit performance anchor: {old[:90]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    # Preserve the exact bytes used for the module worker. The voice data
    # itself is already compressed and remains untouched.
    tag = '<script type="application/json" id="toolkitSpeechWorkerSource-payload">'
    before, found, after = header.partition(tag)
    raw, end, rest = after.partition('</script>')
    if not found or not end or tag in rest:
        raise ValueError("Expected one embedded speech module")
    source = json.loads(raw).encode("utf-8")
    compressor = zlib.compressobj(9, wbits=-15)
    packed = compressor.compress(source) + compressor.flush()
    if zlib.decompress(packed, wbits=-15) != source:
        raise ValueError("Speech module verification failed")
    header = (before + tag.replace("application/json", "application/octet-stream") +
              base64.b64encode(packed).decode("ascii") + end + rest)

    # Reuse the PDF worker's base64 decoder and the existing fflate module.
    # Blob accepts the inflated byte array directly without UTF-16 conversion.
    bundle = change(bundle,
                    'function toolkitPdfWorkerBytes(){\n  const packed = document.getElementById("toolkit-pdf-worker").textContent;',
                    '''function toolkitPdfWorkerBytes(){
  return toolkitPackedWorkerBytes("toolkit-pdf-worker");
}
function toolkitPackedWorkerBytes(id){
  const packed = document.getElementById(id).textContent;''')
    bundle = change(bundle,
                    'return toolkitSpeechWorkerSourceCache ??= JSON.parse(document.getElementById("toolkitSpeechWorkerSource-payload").textContent);',
                    '''if (!toolkitSpeechWorkerSourceCache) {
    Nm();
    toolkitSpeechWorkerSourceCache = ire(toolkitPackedWorkerBytes("toolkitSpeechWorkerSource-payload"));
  }
  return toolkitSpeechWorkerSourceCache;''')

    # Only cache the static shorthand icons. Each live button still owns its
    # own SVG, so changing one control cannot affect any other control.
    bundle = change(bundle, '  function paintButton(button) {', '''  const shorthandGlyphs = new Map();
  const glyphParser = document.createElement("template");
  function paintButton(button) {''')
    bundle = change(bundle, '''    const fragment = document.createElement("template");
    fragment.innerHTML = _t(icon);
    const svg = fragment.content.firstElementChild;
    if (!svg) return;
    svg.classList.add("toolkit-added-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    button.prepend(svg);''', '''    let svg = shorthandGlyphs.get(icon);
    if (!svg) {
      glyphParser.innerHTML = _t(icon);
      svg = glyphParser.content.firstElementChild;
      if (!svg) return;
      svg.classList.add("toolkit-added-icon");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      shorthandGlyphs.set(icon, svg);
    }
    button.prepend(svg.cloneNode(true));''')
    return header, bundle
