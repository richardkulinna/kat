"""Playwright regression for offline report disclosure and old WebView compatibility."""
import json
from pathlib import Path
import re
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_text()
installed = re.search(r'<meta name="kulinna-version" content="([\d.]+)">', html)[1]
shots = Path(sys.argv[2])
shots.mkdir(parents=True, exist_ok=True)
windows = "https://toolkit.kulinna.invalid/index.html"
web = "https://tools.kulinna.art/toolkit/studio/"
feed = "https://tools.kulinna.art/toolkit/updates/browser.json"
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 1330, "height": 845})
    page.on("pageerror", lambda e: errors.append(e.stack))
    page.route("**/*", lambda r:
               r.fulfill(body=html,content_type="text/html;charset=utf-8") if r.request.url in [web,windows] else
               r.fulfill(json={"version":"1.0.0"}) if r.request.url == feed else r.abort())
    page.add_init_script("""if(window===top){
      localStorage.setItem("kulinna-tour-v1","done");
      Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.copied=text}}});
      if(location.host==="toolkit.kulinna.invalid"){
        const current="""+json.dumps(installed)+""";
        const channel="kulinna.toolkit.update.windows.";
        localStorage.setItem(channel+"active",current);
        localStorage.setItem(channel+current+".result",JSON.stringify({state:"restart",version:current}));
        localStorage.setItem(channel+current+".attempted",String(Date.now()));
        const bridge=new EventTarget();
        const reply=data=>queueMicrotask(()=>bridge.dispatchEvent(new MessageEvent("message",{data})));
        window.features=(signed,path)=>reply({type:"kulinna.features",hostVersion:"0.92.0",
          closedUpdate:true,componentBridge:5,nativeAutoUpdate:signed,
          appliedUpdateVersion:current,appliedUpdateFrom:"0.114.0",appliedUpdateRoute:path});
        window.requests=[];
        window.offer={version:"1.0.0",state:"available",updateRoute:"native",nativePlanned:true};
        bridge.postMessage=req=>{
          if(req.type==="kulinna.ready")features(false,"full");
          if(req.type==="kulinna.update"){
            requests.push(req.action);
            reply({type:req.type,requestId:req.requestId,current,...offer});
          }
        };
        window.chrome.webview=bridge;
      }
    }""")

    def report(url):
        page.goto(url,timeout=90000)
        page.wait_for_selector("#kt-update")
        page.click('#at-rail [data-go="toolkit-options"]')
        page.click('#toolkit-pref-tab-account')
        page.click('#open-report116')
        page.wait_for_selector("#report116[open]")

    def output():
        return page.locator("#report116 pre").text_content()

    report(windows)
    assert page.evaluate("requests") == ["check"]
    assert "Starte das Toolkit neu" not in page.locator("#desktop-update-settings [data-update-status]").text_content()
    assert "Windows-Host 0.92.0 · Bridge 5" in output()
    assert "Vollständiges Oberflächenpaket" in output() and "Windows-Setup" not in output()
    assert "Ausgangsversion: " + installed in output()
    page.click("#report116 [data-copy]")
    assert page.evaluate("copied") == output()
    page.evaluate("features(true,'delta')")
    assert "Signaturprüfung vor Installation" in output() and "Inkrementelles Update" in output()
    page.wait_for_timeout(350)
    page.screenshot(path=shots/"report-windows.png")
    page.evaluate("""() => {
        offer={state:"error",message:"PRIVATE FILE PATH"};
        document.querySelector("[data-update-check]").click();
    }""")
    page.wait_for_function('document.querySelector("#report116 pre").textContent.includes("Prüfung fehlgeschlagen")')
    assert "PRIVATE FILE PATH" not in output()
    assert page.evaluate("requests") == ["check","check"]
    page.set_viewport_size({"width":390,"height":820})
    page.wait_for_timeout(350)
    assert page.locator("#report116").evaluate("e => e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=390")
    page.screenshot(path=shots/"report-narrow.png")
    page.set_viewport_size({"width":1330,"height":845})
    report(web)
    assert "Host: Browser" in output() and "Browser-Update" in output() and "Windows" not in output()
    page.click("#report116 [data-close]")
    assert not page.locator("#report116").is_visible()
    assert not errors, errors
    browser.close()
    print("Windows and browser reports, clipboard, stale restart suppression, actual host, signed eligibility, fallback route, private error exclusion and 390px layout passed.")
