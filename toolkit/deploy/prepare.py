"""Build and validate a Bridge 5 candidate without any production credentials."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import io
import json
from pathlib import Path
import re
import runpy
import time
from urllib.request import Request, urlopen
from urllib.error import URLError

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parent / "web"
HTML = ROOT / "kulinna-toolkit.html"
pkg = runpy.run_path(str(ROOT / "windows/component-package.py"))
verify = runpy.run_path(str(ROOT / "windows/verify-update-paths.py"))["verify"]
digest = pkg["digest"]
FIRST = "0.81.0"
BASE = "https://tools.kulinna.art/toolkit/components/v"


def release_key(version):
    if not re.fullmatch(r"0\.[1-9][0-9]{1,4}\.(?:0|[1-9][0-9]{0,4})", version):
        raise ValueError(f"Invalid release {version}")
    return tuple(map(int, version.split(".")))


def fetch(url, limit):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "Kulinna-Toolkit/1"}), timeout=90) as response:
                if response.url != url or response.status != 200:
                    raise ValueError(f"Unexpected response for {url}")
                data = response.read(limit + 1)
                if not 0 < len(data) <= limit:
                    raise ValueError(f"Invalid length for {url}")
                return data
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def manifest(version):
    data = json.loads(fetch(f"{BASE}{version}/manifest.json", 8192))
    # The 0.81 setup introduced Bridge 5, but its shared UI was served to Bridge 4.
    if data["version"] != version or data["bridge"] != (4 if version == FIRST else 5):
        raise ValueError(f"Unexpected archive identity {version}")
    return data


def history(previous, latest):
    # Include patch releases advertised by the previous manifest. Require
    # every 0.x.0 baseline even if a manifest happens to omit one.
    sources = {p["from"]: p["baseSha"] for p in latest["patches"]}
    if len(sources) != len(latest["patches"]) or any(
        not release_key(FIRST) <= release_key(v) < release_key(previous) for v in sources
    ):
        raise ValueError("Inconsistent historical patch list")
    sources[previous] = latest["htmlSha"]
    expected = {f"0.{minor}.0" for minor in range(81, release_key(previous)[1] + 1)}
    if not expected.issubset(sources):
        raise ValueError("Incomplete Bridge 5 history")
    return sources


def baseline(directory, version, expected_sha):
    data = manifest(version)
    if data["htmlSha"] != expected_sha or not 0 < data["htmlSize"] <= 80 * 1024**2:
        raise ValueError(f"Unexpected baseline {version}")
    full = fetch(f"{BASE}{version}/interface.gz", 40 * 1024**2)
    if len(full) != data["fullSize"] or digest(full) != data["fullSha"]:
        raise ValueError(f"Invalid archive {version}")
    with gzip.GzipFile(fileobj=io.BytesIO(full)) as archive:
        html = archive.read(data["htmlSize"] + 1)
    if len(html) != data["htmlSize"] or digest(html) != expected_sha or pkg["version"](html) != version:
        raise ValueError(f"Invalid HTML {version}")
    path = directory / f"{version}.html"
    path.write_bytes(html)
    return path


def check_windows(version, commit, setup_sha):
    if not commit and not setup_sha:
        return
    if not re.fullmatch("[a-f0-9]{40}", commit) or not re.fullmatch("[a-f0-9]{64}", setup_sha):
        raise ValueError("Windows requires both a full commit and SHA-256")
    worker = (WEB / "portal-worker.mjs").read_text(encoding="utf-8")
    entries = re.findall(r"""\[\s*['"]""" + re.escape(version) +
                         r"""['"]\s*,\s*['"]([a-f0-9]{40})['"](?:\s*,\s*['"]([a-f0-9]{64})['"])?\s*\]""", worker)
    if entries not in ([(commit, "")], [(commit, setup_sha)]):
        raise ValueError("Windows setup route does not match the candidate")
    setup = fetch(f"https://raw.githubusercontent.com/richardkulinna/kat/{commit}/release.exe", 256 * 1024**2)
    if not setup.startswith(b"MZ") or digest(setup) != setup_sha:
        raise ValueError("Invalid Windows setup")


def prepare(version, previous, out, windows_commit="", setup_sha=""):
    if not release_key(FIRST) < release_key(previous) < release_key(version):
        raise ValueError("Candidate must be newer than its Bridge 5 baseline")
    html = HTML.read_bytes()
    shots = WEB / "site-media/apps"
    captures = json.loads((shots / "manifest.json").read_text(encoding="utf-8"))
    if pkg["version"](html) != version or captures["version"] != version or captures["sourceSha256"] != digest(html):
        raise ValueError("Candidate and screenshots must come from the same build")
    for name, info in captures["images"].items():
        image = (shots / f"{name}.webp").read_bytes()
        if len(image) != info["bytes"] or digest(image) != info["sha256"]:
            raise ValueError(f"Invalid screenshot {name}")
    check_windows(version, windows_commit, setup_sha)
    sources = history(previous, manifest(previous))
    inputs = out / "baselines"
    output = out / "components"
    for folder in (inputs, output):
        folder.mkdir(parents=True, exist_ok=True)
        if any(folder.iterdir()):
            raise ValueError(f"Use an empty staging directory: {folder}")
    with ThreadPoolExecutor(max_workers=3) as pool:
        paths = list(pool.map(lambda v: baseline(inputs, v, sources[v]), sorted(sources, key=release_key)))
    pkg["build"](HTML, output, paths, 5)
    verify(HTML, paths, 5, output)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--version", required=True)
    cli.add_argument("--previous", required=True)
    cli.add_argument("--out", type=Path, required=True)
    cli.add_argument("--windows-commit", default="")
    cli.add_argument("--setup-sha", default="")
    prepare(**vars(cli.parse_args()))
