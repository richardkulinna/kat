"""Measure edited Write ↔ Code in a 10-tab mixed project with compare-097's real inputs.

Chromium only. Entries report wall-clock milliseconds. CDP layout/style/script
totals include follow-up work during the fixed 320 ms between interactions.
Storage is synchronous Storage.setItem wall time, included in script time.
Native WebView activation must be measured independently on Windows.
"""
import hashlib
import json
import os
from pathlib import Path
import runpy
import sys
from playwright.sync_api import sync_playwright

compare = runpy.run_path(str(Path(__file__).with_name("compare-097.browser.py")))
EDITORS = compare["EDITORS"]
METRICS = ("LayoutDuration", "RecalcStyleDuration", "ScriptDuration", "TaskDuration")


def run(browser, path, count):
    # Expose only the existing new-document action for deterministic fixture setup.
    data = Path(path).read_bytes()
    source_digest = hashlib.sha256(data).hexdigest()
    marker = b"async function AL(t){"
    assert data.count(marker) == 1
    data = data.replace(marker, b"window.makeDocument98=AL;" + marker)
    with compare["helpers"]["serve"]({"test": data}) as server:
        page = browser.new_page(viewport={"width": 1440, "height": 940})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.add_init_script("""if(window === top){
          localStorage.setItem("kulinna-tour-v1","done");
          const original = Storage.prototype.setItem;
          window.stats98 = {calls:0,ms:0};
          Storage.prototype.setItem = function(...args) {
            const start = performance.now();
            try { return original.apply(this,args); }
            finally { stats98.calls++; stats98.ms += performance.now()-start; }
          };
        }""")
        page.goto(f"http://127.0.0.1:{server.server_port}/test", timeout=60000)
        for area in ("slides","data","design","motion","invoice","slides","data","design"):
            page.evaluate("area=>window.makeDocument98(area)", area)
            page.wait_for_timeout(150)
        for area, (selector, text) in EDITORS.items():
            page.evaluate("area=>window.atExample(area)", area)
            page.locator(selector+":visible").first.click()
            page.keyboard.press("Control+a")
            page.keyboard.insert_text(text)
            page.wait_for_timeout(650)
        page.wait_for_timeout(1500)
        tabs = page.locator(".global-document-tab").evaluate_all("nodes=>nodes.map(n=>n.dataset.appAppearance)")
        if len(tabs) != 10:
            raise RuntimeError(f"Expected 10 open documents, got {tabs}, {errors}")
        print(json.dumps(dict(path=path, sha256=source_digest, chromium=browser.version,
                              switchesPerChannel=count, tabs=tabs, nativeWebView=None)),flush=True)
        page.evaluate(compare["INSTALL"], {k:v[0] for k,v in EDITORS.items()})
        cdp = page.context.new_cdp_session(page)
        cdp.send("Performance.enable")

        def metrics():
            return {m["name"]:m["value"] for m in cdp.send("Performance.getMetrics")["metrics"]}

        for channel in ("tab","rail"):
            page.evaluate("window.stats98={calls:0,ms:0}")
            before = metrics()
            samples = compare["switches"](page, channel, count)
            after = metrics()
            for selector, text in EDITORS.values():
                if not page.locator(selector).first.evaluate("(el,s)=>el.textContent.includes(s)",text.strip()):
                    raise RuntimeError(f"Editor content changed {selector}")
            if errors:
                raise RuntimeError(errors)
            print(json.dumps(dict(channel=channel, **samples, storage=page.evaluate("window.stats98"),
                                  totalMs={k:round((after[k]-before[k])*1000,1) for k in METRICS})),flush=True)
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"))
        for path in sys.argv[1:]:
            run(browser, path, 20)
        browser.close()
