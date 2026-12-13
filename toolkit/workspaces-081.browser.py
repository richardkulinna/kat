"""Capture editor surfaces and check compact controls at desktop and mobile widths.

python workspaces-081.browser.py kulinna-toolkit.html /tmp/workspaces
Use --baseline on older releases to record their layout without the new assertions.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("html", type=Path)
parser.add_argument("out", type=Path)
parser.add_argument("--baseline", action="store_true")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
url = "https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for area in ["boards", "notes", "flow"]:
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        page.route("**/*", lambda r: r.fulfill(path=args.html, content_type="text/html; charset=utf-8")
                   if r.request.url == url else r.abort())
        page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
        page.goto(url + "#app=" + area)
        hub = page.locator("#kt-hub70[open]")
        hub.wait_for()
        page.evaluate("document.fonts.ready")
        for width, height, theme in [(1280,800,"dark"),(1024,640,"light"),(390,750,"dark"),(390,750,"light")]:
            page.set_viewport_size({"width":width, "height":height})
            page.evaluate("t=>document.documentElement.dataset.theme=t",theme)
            page.wait_for_timeout(300)
            page.screenshot(path=args.out / f"{area}-{width}-{theme}.png")
            if args.baseline:
                continue
            assert hub.evaluate("el=>el.scrollWidth <= el.clientWidth + 1")
            if area == "flow" and width == 1280:
                assert hub.locator('[data-flow=preview]').evaluate(
                    "el=>el.getBoundingClientRect().bottom<=el.parentElement.getBoundingClientRect().bottom")
            if area == "notes" and width == 1280:
                assert hub.locator('.nt-tools').evaluate("el=>el.clientHeight<60")
        page.close()
    browser.close()
