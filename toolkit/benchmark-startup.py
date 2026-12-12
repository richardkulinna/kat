"""Compare two local Toolkit builds with fresh Chromium processes.

Run a local HTTP server in a directory with both HTML files. Example:
python -m http.server 3765 --bind 127.0.0.1
python benchmark-startup.py http://127.0.0.1:3765/base.html http://127.0.0.1:3765/new.html
Requires Python Playwright and Chromium. Each sample has an isolated profile.
These are web measurements, not native startup or shutdown tests.
"""
import argparse
import json
import os
import time

from playwright.sync_api import sync_playwright


def measure(page):
    return page.evaluate("""async () => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      while (document.documentElement.hasAttribute("data-toolkit-booting") ||
             !document.querySelector("#at-rail")) {
        if (performance.now() > 15000) throw Error("Boot timeout");
        await frame();
      }
      await document.fonts.ready;
      await Promise.all([...document.images].filter(img=>img.offsetWidth && img.src)
        .map(img=>img.decode().catch(()=>{})));
      await frame();
      await frame();
      return {
        elapsed: Math.round(performance.now()),
        tabs: [...document.querySelectorAll(".global-document-tab")]
          .map(el=>[el.dataset.appAppearance, el.dataset.documentId]),
        broken: [...document.images].filter(img=>img.src && img.offsetWidth && !img.naturalWidth).length
      };
    }""")


def run(pw, url):
    start = time.monotonic()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
    try:
        page = browser.new_page(viewport={"width": 1440, "height": 940})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        fresh = measure(page)
        full = round((time.monotonic() - start) * 1000)
        examples = []
        for area in "writer slides data design motion pdf text references".split():
            examples.append(page.evaluate("""async area=>{
              const start = performance.now();
              await window.atExample(area);
              await document.fonts.ready;
              await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
              if (area !== document.body.dataset.activeWorkspace) throw Error(area);
              return [Math.round(performance.now()-start), area];
            }""", area))
        page.wait_for_timeout(1700)  # let the session saver finish outside the measured interval
        loaded = measure(page)
        page.reload()
        restored = measure(page)
        tabs = loaded["tabs"]
        result = dict(file=url, fresh=fresh["elapsed"], full=full, examples=examples,
                      restore=restored["elapsed"], tabsMatch=len(tabs)==7 and tabs==restored["tabs"],
                      broken=fresh["broken"]+restored["broken"], errors=errors)
        print(json.dumps(result), flush=True)
        if errors or result["broken"] or not result["tabsMatch"]:
            raise RuntimeError("Incomplete session or rendering error")
    finally:
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("urls", nargs=2)
    parser.add_argument("--pairs", type=int, default=4)
    args = parser.parse_args()
    with sync_playwright() as pw:
        for index in range(args.pairs):
            for url in args.urls[::(-1 if index % 2 else 1)]:
                run(pw, url)
