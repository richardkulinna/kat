"""Repeat the 0.63–0.75 pair six times after the three-version comparison."""
from pathlib import Path
import argparse
import hashlib
import json
import runpy
import tempfile

from playwright.sync_api import sync_playwright


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("candidate", type=Path)
    cli.add_argument("--references", type=Path)
    args = cli.parse_args()
    benchmark = runpy.run_path(str(Path(__file__).with_name("benchmark-versions.py")))
    base = benchmark["reference"]("0.63.0", args.references)
    html = args.candidate.read_bytes()
    if b'<meta name="kulinna-version" content="0.75.0">' not in html[:4096]:
        cli.error("Use the 0.75.0 release candidate")
    builds = {"0.63.0": base, "0.75.0": html}
    with benchmark["serve"](builds) as server, sync_playwright() as pw:
        for index in range(6):
            for key in list(builds)[::(-1)**index]:
                url = f"http://127.0.0.1:{server.server_port}/{key}"
                with tempfile.TemporaryDirectory() as profile:
                    row = benchmark["sample"](pw, profile, url)
                digest = hashlib.sha256(builds[key]).hexdigest()
                print(json.dumps(dict(version=key, round=index+4,
                                      size=len(builds[key]), sha256=digest, **row)), flush=True)
