#!/usr/bin/env python3
"""Package the Toolkit HTML with the published, compatible Windows x64 host."""

import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import struct
from urllib.request import urlopen
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

BASE_RELEASE_URL = "https://tools.kulinna.art/toolkit/updates/v0.21.1/Kulinna-Toolkit-0.21.1-Setup-win-x64.exe"
BASE_SETUP_SHA256 = "8f7837a1975cd1a8a1adce990e4db364ac893949484739b63124aa10c5fa1e72"
BASE_HOST_SHA256 = "ec65020351e4a9f56beddace9bfc967691e7b160accb2e037956b69fcd7e1a63"
BASE_VERSION = "0.21.1"
HOST_NAME = "Kulinna.Toolkit.exe"
ZIP_RESOURCE = "Kulinna.Portable.zip"
ICON_RESOURCE = "Kulinna.ico"
MAX_INPUT_SIZE = 25 * 1024 * 1024

# CLR metadata table offsets in the two SHA-256-pinned v0.21.1 binaries.
SETUP_ASSEMBLY_VERSION = 0x3484
HOST_ASSEMBLY_VERSION = 0x137E4
ZIP_RESOURCE_ROW = 0x350E
ICON_RESOURCE_ROW = 0x351A


def sha(data):
    return hashlib.sha256(data).hexdigest()


def align(size, divisor):
    return (size + divisor - 1) // divisor * divisor


class PeImage:
    """The PE structure needed to preserve the original program and native resources."""

    def __init__(self, data):
        self.data = bytearray(data)
        self.coff = self.read("<I", 0x3C) + 4
        self.optional = self.coff + 20
        self.sections = self.optional + self.read("<H", self.coff + 16)
        self.section_alignment = self.read("<I", self.optional + 32)
        self.file_alignment = self.read("<I", self.optional + 36)
        self.directories = self.optional + 112
        if (
            self.data[:2] != b"MZ"
            or self.data[self.coff - 4 : self.coff] != b"PE\0\0"
            or self.read("<H", self.coff) != 0x8664
            or self.read("<H", self.optional) != 0x20B
            or self.read("<H", self.coff + 2) != 2
            or self.read("<Q", self.directories + 4 * 8) != 0
        ):
            raise ValueError("Expected the unsigned Windows x64 Toolkit PE layout.")
        self.text = self.sections
        self.rsrc = self.sections + 40
        self.clr = self.file_offset(self.read("<I", self.directories + 14 * 8))
        if self.read("<I", self.clr + 16) != 1 or self.read("<Q", self.clr + 32):
            raise ValueError("Expected a non-strong-named, IL-only Toolkit assembly.")

    def read(self, fmt, loc):
        return struct.unpack_from(fmt, self.data, loc)[0]

    def put(self, fmt, loc, *values):
        struct.pack_into(fmt, self.data, loc, *values)

    def file_offset(self, rva):
        for offset in range(self.sections, self.sections + 80, 40):
            section_rva = self.read("<I", offset + 12)
            raw_size = self.read("<I", offset + 16)
            if section_rva <= rva < section_rva + raw_size:
                return rva - section_rva + self.read("<I", offset + 20)
        raise ValueError(f"RVA {rva:#x} is outside the expected PE sections.")

    def resource(self, row):
        resources = self.file_offset(self.read("<I", self.clr + 24))
        offset = resources + self.read("<I", row)
        size = self.read("<I", offset)
        return bytes(self.data[offset + 4 : offset + 4 + size])

    def retag(self, metadata_offset, version):
        previous = tuple(map(int, BASE_VERSION.split("."))) + (0,)
        incoming = tuple(map(int, version.split("."))) + (0,)
        if struct.unpack_from("<4H", self.data, metadata_offset) != previous:
            raise ValueError("Unexpected CLR assembly version.")
        self.put("<4H", metadata_offset, *incoming)
        fixed_signature = struct.pack("<II", 0xFEEF04BD, 0x10000)
        fixed = self.data.index(fixed_signature)
        if self.data.count(fixed_signature) != 1:
            raise ValueError("Expected one native version resource.")
        old_ms = previous[0] << 16 | previous[1]
        old_ls = previous[2] << 16 | previous[3]
        if struct.unpack_from("<4I", self.data, fixed + 8) != (old_ms, old_ls, old_ms, old_ls):
            raise ValueError("Unexpected native file version.")
        new_ms = incoming[0] << 16 | incoming[1]
        new_ls = incoming[2] << 16 | incoming[3]
        self.put("<4I", fixed + 8, new_ms, new_ls, new_ms, new_ls)
        for encoding, count in (("ascii", 2), ("utf-16-le", 3)):
            old = BASE_VERSION.encode(encoding)
            new = version.encode(encoding)
            if len(old) != len(new) or self.data.count(old) != count:
                raise ValueError("Unexpected metadata string layout for the fixed-length Toolkit version.")
            self.data = self.data.replace(old, new)

    def replace_managed_resources(self, package, icon):
        if self.data[self.text : self.text + 8] != b".text\0\0\0":
            raise ValueError("Unexpected PE code section.")
        if self.data[self.rsrc : self.rsrc + 8] != b".rsrc\0\0\0":
            raise ValueError("Unexpected PE native resource section.")
        new_header = self.sections + 80
        if new_header + 40 > self.read("<I", self.optional + 60):
            raise ValueError("No reserved PE header space for the package section.")

        resource_start = self.file_offset(self.read("<I", self.clr + 24))
        metadata_end = self.file_offset(self.read("<I", self.clr + 8)) + self.read("<I", self.clr + 12)
        if metadata_end > resource_start:
            raise ValueError("CLR metadata overlaps the existing managed resource package.")

        raw_text_start = self.read("<I", self.text + 20)
        new_text_end = align(resource_start, self.file_alignment)
        native_start = self.read("<I", self.rsrc + 20)
        native_size = self.read("<I", self.rsrc + 16)
        if native_start + native_size != len(self.data):
            raise ValueError("Unexpected overlay in the published setup.")
        native = self.data[native_start : native_start + native_size]

        payload = bytearray(struct.pack("<I", len(package)) + package)
        icon_offset = align(len(payload), 8)
        payload.extend(bytes(icon_offset - len(payload)))
        payload.extend(struct.pack("<I", len(icon)) + icon)
        raw_payload_size = align(len(payload), self.file_alignment)
        payload_rva = self.read("<I", self.optional + 56)
        payload_raw = new_text_end + native_size

        # Keep CLR code/metadata RVAs and all Win32 resource RVAs stable. The managed
        # package is moved out of .text, and the obsolete optional debug data removed.
        self.put("<H", self.coff + 2, 3)
        self.put("<I", self.optional + 4, new_text_end - raw_text_start)
        self.put("<I", self.optional + 8, native_size + raw_payload_size)
        self.put("<I", self.optional + 56, align(payload_rva + len(payload), self.section_alignment))
        self.put("<II", self.directories + 6 * 8, 0, 0)
        self.put("<I", self.text + 16, new_text_end - raw_text_start)
        self.put("<I", self.rsrc + 20, new_text_end)
        self.put(
            "<8sIIIIIIHHI", new_header, b".ktpkg", len(payload), payload_rva,
            raw_payload_size, payload_raw, 0, 0, 0, 0, 0x40000040,
        )
        self.put("<II", self.clr + 24, payload_rva, len(payload))
        self.put("<I", ZIP_RESOURCE_ROW, 0)
        self.put("<I", ICON_RESOURCE_ROW, icon_offset)
        self.data = self.data[:resource_start] + bytes(new_text_end - resource_start)
        self.data += native + payload + bytes(raw_payload_size - len(payload))


def load_file_icons():
    folder = Path(__file__).parent.parent / "file-icons"
    formats = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    content = {}
    extensions = set()
    sizes = {16, 20, 24, 32, 40, 48, 64, 96, 128, 256}
    for entry in formats:
        stem = entry["icon"]
        keys = [entry["extension"], *entry["aliases"]]
        if not all(re.fullmatch(r"[a-z0-9][a-z0-9-]*", key) for key in [stem, *keys]):
            raise ValueError(f"Invalid file icon name: {stem}")
        if extensions.intersection(keys) or len(set(keys)) != len(keys):
            raise ValueError(f"Duplicate file icon extension or alias: {stem}")
        extensions.update(keys)
        name = f"Icons/Files/{stem}.ico"
        image = (folder / "windows" / f"{stem}.ico").read_bytes()
        if name in content or len(image) < 6:
            raise ValueError(f"Duplicate or invalid Windows file icon: {stem}")
        reserved, image_type, count = struct.unpack_from("<HHH", image)
        directory_end = 6 + 16 * count
        if reserved or image_type != 1 or count != len(sizes) or directory_end > len(image):
            raise ValueError(f"Invalid ICO directory: {stem}")
        found = set()
        for i in range(count):
            width, height, colors, reserved, planes, depth, size, offset = struct.unpack_from(
                "<BBBBHHII", image, 6 + i * 16)
            if (width != height or colors or reserved or planes != 1 or depth != 32 or
                    offset < directory_end or offset + size > len(image)):
                raise ValueError(f"Invalid ICO image: {stem}")
            found.add(width or 256)
            frame = image[offset:offset + size]
            if width:
                pixel_bytes = width * height * 4
                mask_stride = ((width + 31) // 32) * 4
                if size != 40 + pixel_bytes + mask_stride * height or struct.unpack_from("<IiiHHII", frame) != (
                        40, width, height * 2, 1, 32, 0, pixel_bytes):
                    raise ValueError(f"Invalid 32-bit Windows bitmap frame at {width}px: {stem}")
            elif not frame.startswith(b"\x89PNG\r\n\x1a\n") or sha(frame) != entry["sha256"]:
                raise ValueError(f"Original document icon bytes differ from the approved artwork: {stem}")
        if found != sizes:
            raise ValueError(f"Incomplete ICO image sizes: {stem}")
        content[name] = image
    return content


def rebuild_portable(source, html, version, replacement_host=None, invoice_icon=None, file_icons=None,
                     explorer_icon_handler=None):
    output = io.BytesIO()
    additional = dict(file_icons or {})
    if invoice_icon is not None:
        additional["Icons/invoice.ico"] = invoice_icon
    if explorer_icon_handler is not None:
        additional["Kulinna.Toolkit.ExplorerIcons.dll"] = explorer_icon_handler
    with ZipFile(io.BytesIO(source)) as archive, ZipFile(output, "w", ZIP_DEFLATED, compresslevel=9) as out:
        for member in archive.infolist():
            if member.filename in additional:
                continue
            content = archive.read(member)
            if member.filename == HOST_NAME:
                if sha(content) != BASE_HOST_SHA256:
                    raise ValueError("The original Windows host checksum differs from the pinned release.")
                if replacement_host is None:
                    host = PeImage(content)
                    host.retag(HOST_ASSEMBLY_VERSION, version)
                    content = bytes(host.data)
                else:
                    content = replacement_host
            if member.filename == "index.html":
                content = html
            out.writestr(member, content, compress_type=ZIP_DEFLATED, compresslevel=9)
        for name, image in additional.items():
            out.writestr(ZipInfo(name), image, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(io.BytesIO(output.getvalue())) as checked:
        if checked.testzip() or checked.read("index.html") != html:
            raise ValueError("The packaged Toolkit HTML failed ZIP integrity verification.")
        if any(checked.read(name) != image for name, image in additional.items()):
            raise ValueError("The packaged Explorer assets failed ZIP integrity verification.")
    return output.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path, help="Built toolkit/kulinna-toolkit.html")
    parser.add_argument("dist", type=Path, help="Windows output directory")
    parser.add_argument("--base-setup", type=Path, help="Use a local, checksum-verified 0.21.1 Setup")
    args = parser.parse_args()

    html = args.html.read_bytes()
    match = re.search(rb'<meta name="kulinna-version" content="(\d+\.\d+\.\d+)">', html[:8192])
    if not match:
        raise ValueError("The input HTML is missing a Toolkit release version.")
    version = match[1].decode("ascii")
    if len(version) != len(BASE_VERSION):
        raise ValueError("The pinned host can be reversioned to a six-character release version.")
    native_messages = (b"chrome.webview", b"kulinna.ready", b"kulinna.update", b"kulinna.launch")
    if not all(message in html for message in native_messages):
        raise ValueError("The Toolkit HTML does not expose the expected Windows v7 interface.")
    if args.base_setup:
        base = args.base_setup.read_bytes()
    else:
        with urlopen(BASE_RELEASE_URL, timeout=45) as response:
            base = response.read(MAX_INPUT_SIZE + 1)
    if sha(base) != BASE_SETUP_SHA256:
        raise ValueError("The original Windows Setup checksum differs from the pinned release.")

    setup = PeImage(base)
    package = rebuild_portable(setup.resource(ZIP_RESOURCE_ROW), html, version)
    icon = setup.resource(ICON_RESOURCE_ROW)
    setup.retag(SETUP_ASSEMBLY_VERSION, version)
    setup.replace_managed_resources(package, icon)
    assets = {
        f"Kulinna-Toolkit-{version}-Setup-win-x64.exe": bytes(setup.data),
        f"Kulinna-Toolkit-{version}-Portable-win-x64.zip": package,
        "kulinna-ui-v7.html.gz": gzip.compress(html, compresslevel=9, mtime=0),
    }
    write_assets(args.dist, assets)


def write_assets(dist, assets):
    dist.mkdir(parents=True, exist_ok=True)
    for filename, data in assets.items():
        (dist / filename).write_bytes(data)
        print(f"{sha(data)}  {filename}")
    (dist / "SHA256SUMS.txt").write_text(
        "".join(f"{sha(data)}  {filename}\n" for filename, data in assets.items()),
        encoding="ascii",
    )


if __name__ == "__main__":
    main()
