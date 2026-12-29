"""Create a Windows interface manifest and optional verified binary deltas.

Only publish this manifest for releases that work with the stated Windows bridge.
"""

import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import struct
import sys

BLOCK = 32
MIN_MATCH = 48


def digest(data):
    return hashlib.sha256(data).hexdigest()


def version(data):
    match = re.search(rb'<meta name="kulinna-version" content="(\d{1,5}\.\d{1,5}\.\d{1,5})">', data[:4096])
    if not match:
        raise ValueError("Toolkit version declaration missing.")
    parts = match[1].decode().split(".")
    if any(str(int(part)) != part or int(part) > 65535 for part in parts):
        raise ValueError("Toolkit version declaration is invalid.")
    return ".".join(parts)


def common_length(old, new, left, right):
    limit = min(len(old) - left, len(new) - right)
    length = BLOCK
    for step in (8192, 256, 16, 1):
        while length + step <= limit and old[left+length:left+length+step] == new[right+length:right+length+step]:
            length += step
    return length


def encode(old, new):
    index = {}
    for start in range(0, len(old) - BLOCK + 1, BLOCK):
        offsets = index.setdefault(old[start:start+BLOCK], [])
        if len(offsets) < 3:
            offsets.append(start)
    output = bytearray(b"KTDELTA1" + struct.pack("<I", len(new)))

    def literal(before, after):
        if after > before:
            output.extend(struct.pack("<BI", 0, after - before))
            output.extend(new[before:after])

    position = literal_start = 0
    while position <= len(new) - BLOCK:
        candidates = index.get(new[position:position+BLOCK])
        if not candidates:
            position += 1
            continue
        length, start = max((common_length(old, new, offset, position), offset) for offset in candidates)
        if length < MIN_MATCH:
            position += 1
            continue
        shift = 0
        while position - shift > literal_start and start > shift and new[position-shift-1] == old[start-shift-1]:
            shift += 1
        literal(literal_start, position - shift)
        output.extend(struct.pack("<BII", 1, length + shift, start - shift))
        position += length
        literal_start = position
    literal(literal_start, len(new))
    return output


def decode(old, patch):
    expected = struct.unpack_from("<I", patch, 8)[0]
    output = bytearray()
    position = 12
    while position < len(patch):
        opcode, size = struct.unpack_from("<BI", patch, position)
        position += 5
        if opcode == 0:
            output.extend(patch[position:position+size])
            position += size
        else:
            offset = struct.unpack_from("<I", patch, position)[0]
            position += 4
            output.extend(old[offset:offset+size])
    if len(output) != expected:
        raise ValueError("The reconstructed release has a different size.")
    return output


def build(html_file, output, baselines, bridge, full_archive=None, compatible=()):
    html = html_file.read_bytes()
    target = version(html)
    if len(html) > 80 * 1024**2:
        raise ValueError("Toolkit HTML exceeds the Windows update limit.")
    if full_archive is not None:
        if full_archive.stat().st_size > 40 * 1024**2:
            raise ValueError("Compressed Toolkit HTML exceeds the Windows update limit.")
        full = full_archive.read_bytes()
        with gzip.GzipFile(fileobj=io.BytesIO(full)) as archive:
            if archive.read(len(html) + 1) != html:
                raise ValueError("The supplied archive does not contain the exact release HTML.")
    else:
        full = gzip.compress(html, compresslevel=9, mtime=0)
    if len(full) > 40 * 1024**2:
        raise ValueError("Compressed Toolkit HTML exceeds the Windows update limit.")
    output.mkdir(parents=True, exist_ok=True)
    manifest = {"version":target, "bridge":bridge, "fullSize":len(full), "fullSha":digest(full),
                "htmlSize":len(html), "htmlSha":digest(html), "patches":[]}
    # Old clients require an exact bridge match. Extra bridges are opt-in
    # only after the release HTML has been verified on each named host.
    if compatible:
        manifest["compatibleBridges"] = sorted(set(compatible) - {bridge})
    seen = set()
    for path in baselines:
        old = path.read_bytes()
        source = version(old)
        if tuple(map(int, source.split("."))) >= tuple(map(int, target.split("."))) or source in seen:
            raise ValueError(f"Invalid or duplicate baseline version {source}.")
        seen.add(source)
        delta = encode(old, html)
        if decode(old, delta) != html:
            raise ValueError(f"Reconstruction verification failed for {source}.")
        compressed = gzip.compress(delta, compresslevel=9, mtime=0)
        if len(compressed) < len(full):
            (output / f"from-{source}.gz").write_bytes(compressed)
            manifest["patches"].append({"from":source,"size":len(compressed),"sha":digest(compressed),"baseSha":digest(old)})
    # Legacy clients abort after 8192 bytes. Keep the newest direct deltas
    # and retain the verified full interface fallback for older baselines.
    manifest["patches"].sort(key=lambda p: tuple(map(int, p["from"].split("."))), reverse=True)
    def serialize():
        return (json.dumps(manifest, separators=(",",":")) + "\n").encode("utf-8")
    while len(serialize()) > 8192:
        if not manifest["patches"]:
            raise ValueError("Manifest exceeds the client size limit.")
        # 0.81 was the last host without protocol 1 on bridge 5. Keep
        # its entry available when newer sources can negotiate separately.
        keep81 = (bridge == 5 and len(manifest["patches"]) > 1 and
                  manifest["patches"][-1]["from"] == "0.81.0")
        dropped = manifest["patches"].pop(-2 if keep81 else -1)
        # Protocol 1 can request a specific additional patch while older
        # clients retain their original manifest size and fallback behavior.
        for tested in {bridge, *compatible}:
            file = output / f'bridge{tested}-from-{dropped["from"]}.json'
            file.write_bytes(json.dumps({**dropped, "htmlSha": manifest["htmlSha"]},
                                        separators=(",", ":")).encode())
        print(f'{dropped["from"]}: separate protocol 1 patch, legacy full fallback', file=sys.stderr)
    (output / "interface.gz").write_bytes(full)
    (output / "manifest.json").write_bytes(serialize())
    return manifest


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("html", type=Path)
    cli.add_argument("output", type=Path)
    cli.add_argument("--baseline", type=Path, action="append", default=[])
    cli.add_argument("--bridge", type=int, required=True, choices=[1, 2, 3, 4, 5])
    cli.add_argument("--also-tested-bridge", action="append", type=int, choices=range(1, 6), default=[])
    cli.add_argument("--full-archive", type=Path, help="Reuse a verified release gzip containing the exact input HTML")
    options = cli.parse_args()
    print(json.dumps(build(options.html, options.output, options.baseline, options.bridge, options.full_archive, options.also_tested_bridge), indent=2))
