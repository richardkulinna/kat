"""Measure edited-document restoration across Toolkit releases, including 0.75.

python benchmark-versions.py kulinna-toolkit.html --rounds 3 > results.jsonl
The two reference HTML files can also be supplied offline as 0.63.0.html and
0.71.0.html in --references DIR. Requires Playwright and Chromium.
"""

import argparse
import gzip
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import runpy
import tempfile
from threading import Thread
import time
from urllib.request import Request, urlopen

from playwright.sync_api import sync_playwright


REFERENCE = {
    "0.63.0": "40f0817f2eaffdf90787b167bb2fada54d9cf0f6ed9cf6385efc84bff8736dff",
    "0.71.0": "5a9e1dddfe9747e58bfbd52e7d4470b195a0f0a0f05188107ce6adaa25467d66",
}
measure = runpy.run_path(str(Path(__file__).with_name("benchmark-startup.py")))["measure"]


def reference(version, folder):
    if folder:
        html = (folder / f"{version}.html").read_bytes()
    else:
        url = f"https://tools.kulinna.art/toolkit/components/v{version}/interface.gz"
        request = Request(url, headers={"User-Agent": "Kulinna-Toolkit-Benchmark/1.0"})
        with urlopen(request, timeout=60) as response:
            with gzip.GzipFile(fileobj=response) as archive:
                html = archive.read(32 * 1024**2)
    if hashlib.sha256(html).hexdigest() != REFERENCE[version]:
        raise ValueError(f"Unexpected reference HTML for {version}")
    return html


def serve(builds):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            data = builds.get(self.path.removeprefix("/"))
            if not data:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    return server


def heap(page):
    session = page.context.new_cdp_session(page)
    session.send("HeapProfiler.collectGarbage")
    used = session.send("Runtime.getHeapUsage")["usedSize"]
    session.detach()
    return used


def check_edits(page, expected, actual):
    if actual["tabs"] != expected or actual["broken"]:
        raise RuntimeError("Unexpected tabs or broken visible image")
    if not page.evaluate("""() => document.querySelector('#writer-workspace').textContent.includes('ToolkitWrite731')
        && document.querySelector('#text-workspace').textContent.includes('ToolkitCode731')"""):
        raise RuntimeError("Edited text was not restored")


def sample(pw, profile, url):
    errors = []
    result = {}
    for step in ("fresh", "restart"):
        start = time.monotonic()
        context = pw.chromium.launch_persistent_context(
            profile, executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
            viewport={"width": 1440, "height": 940})
        try:
            context.add_init_script("location.protocol==='http:'&&window===window.top&&localStorage.setItem('kulinna-tour-v1','done')")
            page = context.pages[0]
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(url)
            state = measure(page)
            result[step + "Full"] = round((time.monotonic() - start) * 1000)
            result[step] = state["elapsed"]
            result[step + "HeapBytes"] = heap(page)
            if step == "restart":
                check_edits(page, expected, state)
                continue
            if state["broken"] or state["tabs"]:
                raise RuntimeError("Invalid fresh profile")
            for area, selector, text in [
                ("writer", ".writer-paper .ProseMirror", "ToolkitWrite731"),
                ("text", ".cm-content", "ToolkitCode731"),
            ]:
                page.evaluate("area => window.atExample(area)", area)
                editor = page.locator(selector + ":visible").first
                editor.click()
                page.keyboard.press("Control+Home")
                page.keyboard.insert_text(text)
                page.wait_for_timeout(350)
            page.wait_for_timeout(2000)
            loaded = measure(page)
            expected = loaded["tabs"]
            if [tab[0] for tab in expected] != ["writer", "text"]:
                raise RuntimeError("Missing or duplicate test document")
            check_edits(page, expected, loaded)
            page.reload()
            restored = measure(page)
            result["reload"] = restored["elapsed"]
            check_edits(page, expected, restored)
            page.wait_for_timeout(1000)
            # Prevent Chromium's own tab restoration from also opening the app.
            page.goto("about:blank")
        finally:
            context.close()
    if errors:
        raise RuntimeError(errors)
    return result


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("candidate", type=Path)
    cli.add_argument("--rounds", default=3, type=int)
    cli.add_argument("--references", type=Path)
    args = cli.parse_args()
    html = args.candidate.read_bytes()
    version = re.search(rb'<meta name="kulinna-version" content="([0-9.]+)">', html[:4096])[1].decode()
    if version in REFERENCE or args.rounds < 1:
        cli.error("Use a new candidate and at least one round.")
    builds = {key: reference(key, args.references) for key in REFERENCE}
    builds[version] = html
    with serve(builds) as server, sync_playwright() as pw:
        order = list(builds)
        for index in range(args.rounds):
            for key in order:
                url = f"http://127.0.0.1:{server.server_port}/{key}"
                with tempfile.TemporaryDirectory() as profile:
                    row = sample(pw, profile, url)
                print(json.dumps(dict(version=key, round=index+1, size=len(builds[key]),
                                      sha256=hashlib.sha256(builds[key]).hexdigest(), **row)), flush=True)
            order = order[1:] + order[:1]
