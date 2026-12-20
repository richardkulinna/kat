"""Toolkit 0.97 cold web startup, warm switches and edited session restore.

python compare-097.browser.py v085.html v087.html v096.html v097.html > runs.jsonl
Add --rounds 3 to rotate test order, --soak 3600 for an hour per build.
Each process uses headless Chromium (CHROMIUM override), a disposable, initially
empty profile and localhost, no network download. Times exclude Playwright's
element lookup. Switch ends one animation frame after the visible editor can
take focus. This is a proxy for presentation, not GPU or keyboard latency.
Heap covers JS on this page after GC. No OS cold start or native RAM numbers.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import platform
import re
import runpy
import statistics
import tempfile
import time

from playwright.sync_api import sync_playwright

helpers = runpy.run_path(str(Path(__file__).with_name("benchmark-versions.py")))
EDITORS = {
    "writer": (".writer-paper .ProseMirror", "ToolkitWrite731 " + "Sternwarte und Mond. " * 25),
    "text": (".cm-content", "ToolkitCode731 " + "const r = 21; " * 25),
}

# Capture from the physical interaction in Chromium. A browser-side promise
# also avoids including a round trip to Python in each requestAnimationFrame.
INSTALL = """selectors=>{
  document.addEventListener("pointerdown",e=>{
    if(!e.target.closest("#at-rail,.global-document-tab"))return;
    const target=document.body.dataset.activeWorkspace==="text"?"writer":"text";
    const start=e.timeStamp;
    window.switch97=new Promise(resolve=>{
      function check(){
        if(performance.now()-start>15000)return resolve(null);
        if(document.body.dataset.activeWorkspace===target&&!document.body.hasAttribute('data-overview')){
          const editor=[...document.querySelectorAll(selectors[target])].find(el=>
            el.isContentEditable && el.getClientRects().length && !el.closest('[inert]') &&
            getComputedStyle(el).visibility==="visible");
          if(editor){
            editor.focus({preventScroll:true});
            if(document.activeElement===editor){
              const focus=performance.now()-start;
              return requestAnimationFrame(()=>resolve({target,focus,frame:performance.now()-start}));
            }
          }
        }
        requestAnimationFrame(check);
      }
      requestAnimationFrame(check);
    });
  },true);
}"""


def switches(page, channel, count):
    times, focus = [], []
    for i in range(count):
        app = "writer" if i % 2 == 0 else "text"
        tab = f'.global-document-tab[data-app-appearance="{app}"] [role=tab]'
        rail = f'#at-rail [data-at="{app}"]'
        page.evaluate("window.switch97=null")
        page.locator(tab if channel == "tab" else rail).click(timeout=15000)
        result = page.evaluate("window.switch97")
        if not result or result["target"] != app:
            raise RuntimeError(f"Switch failed ({channel} {i}, {app})")
        times.append(round(result["frame"], 1))
        focus.append(round(result["focus"], 1))
        page.wait_for_timeout(320)
    return dict(p50=statistics.median(times), p95=sorted(times)[math.ceil(.95*count)-1],
                worst=max(times), frames=times, focus=focus)


def check(page, expected, state):
    if sorted(expected) != sorted(state["tabs"]) or state["broken"]:
        raise RuntimeError(f"Wrong tabs or broken images {state!r}")
    for selector, text in EDITORS.values():
        if not page.locator(selector).first.evaluate("(el,s)=>el.textContent.includes(s)", text.strip()):
            raise RuntimeError(f"Missing content: {selector}")
    return expected == state["tabs"]


def test(pw, profile, url, args):
    errors, result = [], {}
    for step in ("fresh", "restart"):
        start = time.monotonic()
        context = pw.chromium.launch_persistent_context(
            profile, executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
            viewport={"width": 1440, "height": 940})
        try:
            context.add_init_script("""if(window===top&&location.protocol==='http:')
                localStorage.setItem('kulinna-tour-v1','done')""")
            page = context.pages[0]
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url, timeout=60000)
            state = helpers["measure"](page)
            result[step+"FullMs"] = round((time.monotonic()-start)*1000)
            result[step+"Ms"] = state["elapsed"]
            result[step+"HeapBytes"] = helpers["heap"](page)
            if step == "restart":
                result["restartOrder"] = check(page, expected, state)
                result["chromium"] = context.browser.version
                continue
            if state["tabs"] or state["broken"]:
                raise RuntimeError("Unexpected initial profile")
            for area, (selector, text) in EDITORS.items():
                page.evaluate("a=>window.atExample(a)", area)
                page.locator(selector+":visible").first.click()
                page.keyboard.press("Control+a")
                page.keyboard.insert_text(text)
                page.wait_for_timeout(650)
            page.wait_for_timeout(1500)
            loaded = helpers["measure"](page)
            expected = loaded["tabs"]
            if [x[0] for x in expected] != list(EDITORS):
                raise RuntimeError(f"Wrong active documents {expected!r}")
            check(page, expected, loaded)
            page.evaluate(INSTALL, {k: v[0] for k, v in EDITORS.items()})
            for path in ["tab", "rail"]:
                result[path] = switches(page, path, args.switches)
            result["warmHeapBytes"] = helpers["heap"](page)
            if args.soak:
                until = time.monotonic() + args.soak
                while time.monotonic() < until:
                    page.wait_for_timeout(min(10, until-time.monotonic())*1000)
                    switches(page, "tab", 2)
                result["soakSeconds"] = args.soak
                result["soakHeapBytes"] = helpers["heap"](page)
            page.wait_for_timeout(1600)
            check(page, expected, helpers["measure"](page))
            page.reload()
            restored = helpers["measure"](page)
            result["reloadMs"] = restored["elapsed"]
            result["reloadOrder"] = check(page, expected, restored)
            page.wait_for_timeout(1500)
            page.goto("about:blank")
        finally:
            context.close()
    if errors:
        raise RuntimeError(errors)
    return result


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("builds", type=Path, nargs="+")
    cli.add_argument("--rounds", default=1, type=int)
    cli.add_argument("--switches", default=20, type=int)
    cli.add_argument("--soak", default=0, type=int)
    args = cli.parse_args()
    if args.rounds < 1 or args.switches < 2 or args.switches % 2 or args.soak < 0:
        cli.error("Use positive rounds, an even switch count and nonnegative soak time")
    builds = {}
    for path in args.builds:
        html = path.read_bytes()
        key = re.search(rb'<meta name="kulinna-version" content="([0-9.]+)">', html[:4096])[1].decode()
        if key in builds:
            cli.error(f"Duplicate version {key}")
        builds[key] = html
    with helpers["serve"](builds) as server, sync_playwright() as pw:
        order = list(builds)
        for index in range(args.rounds):
            for key in order:
                url = f"http://127.0.0.1:{server.server_port}/{key}"
                with tempfile.TemporaryDirectory() as profile:
                    row = test(pw, profile, url, args)
                print(json.dumps(dict(version=key, round=index+1, size=len(builds[key]),
                    platform=platform.platform(), sha256=hashlib.sha256(builds[key]).hexdigest(), **row)),
                    flush=True)
            order = order[1:] + order[:1]
