"""Keep optional offline worker payloads outside the startup script."""

from base64 import b64decode, b64encode
import json
import re
import struct
import zlib


def woff_font(ttf):
    """Wrap the original SFNT tables in WOFF without altering their contents."""
    flavor, count = struct.unpack_from(">4sH", ttf)
    tables = sorted(
        struct.unpack_from(">4sIII", ttf, 12 + index * 16)
        for index in range(count)
    )
    header_size = 44
    data_offset = header_size + 20 * count
    sfnt_size = 12 + 16 * count
    directory = bytearray()
    contents = bytearray()

    for tag, checksum, start, length in tables:
        original = ttf[start:start + length]
        if len(original) != length:
            raise ValueError(f"Truncated embedded font table: {tag!r}")
        compressed = zlib.compress(original, 9)
        data = compressed if len(compressed) < length else original
        directory.extend(struct.pack(">4sIIII", tag, data_offset + len(contents), len(data), length, checksum))
        contents.extend(data)
        contents.extend(b"\0" * (-len(data) % 4))
        sfnt_size += (length + 3) & ~3

    header = struct.pack(">4s4sIHHIHHIIIII", b"wOFF", flavor, data_offset + len(contents),
                         count, 0, sfnt_size, 1, 0, 0, 0, 0, 0, 0)
    return header + directory + contents


def encode_fonts(header):
    def pack(match):
        woff = b64encode(woff_font(b64decode(match[1], validate=True))).decode("ascii")
        return f'url(data:font/woff;base64,{woff}) format("woff")'

    header, count = re.subn(r'url\(data:font/ttf;base64,([A-Za-z0-9+/=]+)\) format\("truetype"\)', pack, header)
    if count != 4:
        raise ValueError(f"Expected four original TrueType faces, found {count}")
    # All supported engines (including WebView2) support WOFF2. Keep the
    # standalone WOFF faces and remove only redundant second sources.
    return re.sub(r'format\("woff2"\),url\(data:font/woff;base64,[A-Za-z0-9+/=]+\) format\("woff"\)',
                  'format("woff2")', header)


def move_payloads(header, bundle):
    assets = []
    for name in ("toolkitSpellPack", "toolkitSpellWorkerSource", "toolkitSpeechWorkerSource", "toolkitSpeechAssets"):
        payload = re.search(rf"^const {name} = (.+);$", bundle, re.MULTILINE)
        if payload is None:
            raise ValueError(f"Missing offline startup asset {name}")
        # Escape raw less-than signs so data cannot close its own script tag.
        data = json.dumps(json.loads(payload[1]), ensure_ascii=True, separators=(",", ":")).replace("<", "\\u003c")
        asset_id = f"{name}-payload"
        assets.append(f'<script type="application/json" id="{asset_id}">{data}</script>')
        loader = f'''let {name}Cache;
function {name}() {{
  return {name}Cache ??= JSON.parse(document.getElementById("{asset_id}").textContent);
}}'''
        bundle = bundle[:payload.start()] + loader + bundle[payload.end():]

    for old, new in {
        "[toolkitSpellWorkerSource]": "[toolkitSpellWorkerSource()]",
        "...toolkitSpellPack[locale]": "...toolkitSpellPack()[locale]",
        "[toolkitSpeechWorkerSource]": "[toolkitSpeechWorkerSource()]",
        "assets: toolkitSpeechAssets}": "assets: toolkitSpeechAssets()}",
    }.items():
        if bundle.count(old) != 1:
            raise ValueError(f"Missing offline worker reference {old}")
        bundle = bundle.replace(old, new, 1)

    prefix, script, suffix = header.rpartition("<script>")
    if not script or suffix.strip():
        raise ValueError("Missing main Toolkit startup script")
    return prefix + "\n".join(assets) + "\n" + script + suffix, bundle


def apply(header, bundle):
    return move_payloads(encode_fonts(header), bundle)
