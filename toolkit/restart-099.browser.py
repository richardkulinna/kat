"""Fresh profile, then restart a real Chromium process with two and ten tabs.

Use two or more release HTML paths. Timing includes layout and visible images,
not download or OS boot. All document edits are made in disposable local profiles.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import tempfile
from playwright.sync_api import sync_playwright

helpers = runpy.run_path(str(Path(__file__).with_name("benchmark-versions.py")))
measure = helpers['measure']
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('paths', nargs='+', type=Path)
parser.add_argument('--rounds', type=int, default=3)
args = parser.parse_args()
builds = {}
for path in args.paths:
    html = path.read_bytes()
    marker = b'async function AL(t){'
    assert html.count(marker) == 1
    builds[hashlib.sha256(html).hexdigest()] = html.replace(marker, b'window.makeDocument99=AL;' + marker)


def sample(profile, digest, pw, server):
    result = dict(sha256=digest)
    errors = []
    tabs = []
    for count in (0, 2, 10):
        context = pw.chromium.launch_persistent_context(
            profile, executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
            viewport={"width": 1440, "height": 940})
        try:
            context.add_init_script("if(window===top&&location.protocol==='http:')localStorage.setItem('kulinna-tour-v1','done')")
            page = context.pages[0]
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.goto(f"http://127.0.0.1:{server.server_port}/{digest}", timeout=60000)
            state = measure(page)
            assert not state['broken'], state
            assert len(state['tabs']) == count and sorted(state['tabs']) == sorted(tabs), (state, tabs)
            result[f'ms{count}'] = state['elapsed']
            result[f'heap{count}'] = helpers['heap'](page)
            if count:
                page.wait_for_function("""()=>document.querySelector('#writer-workspace').textContent.includes('ToolkitWrite731')
                    && document.querySelector('#text-workspace').textContent.includes('ToolkitCode731')""", timeout=10000)
            if count == 0:
                for area, selector, text in [('writer', '.writer-paper .ProseMirror', 'ToolkitWrite731'),
                                             ('text', '.cm-content', 'ToolkitCode731')]:
                    page.evaluate('area=>window.atExample(area)', area)
                    page.locator(selector+':visible').first.click()
                    page.keyboard.press('Control+Home')
                    page.keyboard.insert_text(text)
                    page.wait_for_timeout(550)
            elif count == 2:
                for area in ("slides","data","design","motion","invoice","slides","data","design"):
                    page.evaluate('area=>window.makeDocument99(area)', area)
                    page.wait_for_timeout(250)
            if count != 10:
                page.wait_for_timeout(2100)
                tabs = measure(page)['tabs']
            page.goto("about:blank")
        finally:
            context.close()
    assert not errors, errors
    return result


with helpers['serve'](builds) as server, sync_playwright() as pw:
    order = list(builds)
    for i in range(args.rounds):
        for digest in order:
            with tempfile.TemporaryDirectory() as profile:
                print(json.dumps(dict(round=i+1, **sample(profile, digest, pw, server))), flush=True)
        order.reverse()
