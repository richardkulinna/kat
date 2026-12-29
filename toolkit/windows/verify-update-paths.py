"""Check the staged or public manifest against each archived Windows UI."""
import argparse
import gzip
import json
from pathlib import Path
import runpy
from urllib.request import Request, urlopen

pkg = runpy.run_path(str(Path(__file__).with_name("component-package.py")))


def verify(target, baselines, bridge, directory):
    html = target.read_bytes()
    version = pkg["version"](html)

    def read(name, source=None):
        if directory is not None:
            return (directory / name).read_bytes()
        url = f"https://tools.kulinna.art/toolkit/components/v{version}/{name}"
        headers = {"User-Agent": "Kulinna-Toolkit/1"}
        if source is not None:
            headers.update({"X-Toolkit-Protocol": "1", "X-Toolkit-Bridge": str(bridge), "X-Toolkit-From": source})
        with urlopen(Request(url, headers=headers), timeout=40) as response:
            if response.url != url:
                raise ValueError(f"Unexpected redirect for {name}")
            return response.read()

    raw = read("manifest.json")
    manifest = json.loads(raw)
    if len(raw) > 8192 or manifest["version"] != version or manifest["bridge"] != bridge:
        raise ValueError("Legacy client would reject this manifest")
    full = read("interface.gz")
    for data, key in [(full, "full"), (html, "html")]:
        if len(data) != manifest[key + "Size"] or pkg["digest"](data) != manifest[key + "Sha"]:
            raise ValueError(f"Invalid {key} digest or length")
    if gzip.decompress(full) != html:
        raise ValueError("Invalid fallback")
    patches = {p["from"]: p for p in manifest["patches"]}
    if len(patches) != len(manifest["patches"]):
        raise ValueError("Duplicate baseline")
    seen = set()
    for path in baselines:
        old = path.read_bytes()
        source = pkg["version"](old)
        if source in seen:
            raise ValueError(f"Duplicate input {source}")
        seen.add(source)
        if source not in patches:
            if directory is not None:
                extra = json.loads(read(f"bridge{bridge}-from-{source}.json"))
                if extra.pop("htmlSha", None) != manifest["htmlSha"]:
                    raise ValueError(f"Wrong overflow target for {source}")
            else:
                reply = read("manifest.json", source)
                negotiated = json.loads(reply)
                if (len(reply) > 8192 or len(negotiated.get("patches", [])) != 1
                        or any(negotiated.get(k) != manifest[k] for k in
                               ("version", "bridge", "fullSize", "fullSha", "htmlSize", "htmlSha"))):
                    raise ValueError(f"Wrong negotiated release for {source}")
                extra = negotiated["patches"][0]
            if extra.get("from") != source:
                raise ValueError(f"Wrong overflow source for {source}")
            patches[source] = extra
            print(f"{source}: verified protocol 1 metadata")
        p = patches[source]
        delta = read(f"from-{source}.gz")
        if (pkg["digest"](old) != p["baseSha"] or pkg["digest"](delta) != p["sha"]
                or not 0 < len(delta) == p["size"] < len(full)
                or pkg["decode"](old, gzip.decompress(delta)) != html):
            raise ValueError(f"Invalid delta from {source}")
        print(f"{source} -> {version}: {len(delta)} bytes")
    if patches.keys() - seen:
        raise ValueError(f"Missing archived inputs {patches.keys() - seen}")
    if seen - patches.keys():
        raise ValueError(f"No direct delta for {seen - patches.keys()}")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("target", type=Path)
    cli.add_argument("baselines", type=Path, nargs="+")
    cli.add_argument("--bridge", required=True, type=int)
    cli.add_argument("--directory", type=Path, help="Omit to verify public files")
    args = cli.parse_args()
    verify(args.target, args.baselines, args.bridge, args.directory)
