"""Reproduce the Windows report with no version and a transient manual-only offer."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda route: route.fulfill(path=Path(sys.argv[1]),content_type="text/html;charset=utf-8") if route.request.url.endswith("index.html") else route.abort())
    page.add_init_script("""if(window===top){
      localStorage.setItem("kulinna-tour-v1","done");
      const bridge=window.chrome.webview=new EventTarget();
      window.requests=[];
      window.ready=false;
      window.state="manual-available";
      const reply=data=>queueMicrotask(()=>bridge.dispatchEvent(new MessageEvent("message",{data})));
      bridge.postMessage=req=>{
        if(req.type==="kulinna.ready"&&ready)reply({type:"kulinna.features",closedUpdate:true});
        if(req.type==="kulinna.update"){
          requests.push(req.action);
          reply({type:req.type,requestId:req.requestId,version:"1.0.0",state:req.action==="save-update"?"error":state,
            message:req.action==="save-update"?"Speichern abgebrochen":""});
        }
      };
    }""")
    page.goto("https://toolkit.kulinna.invalid/index.html")
    page.click('#at-rail [data-go="toolkit-options"]')
    page.click('#toolkit-pref-tab-account')
    button=page.locator('#desktop-update-settings [data-update-install]')
    expect(button).to_be_enabled()
    page.evaluate('state="available"; requests.length=0')
    button.click()
    expect(button).to_be_enabled()
    assert page.evaluate('requests')==['check']
    page.evaluate('ready=true; requests.length=0')
    button.click()
    expect(button).to_be_enabled()
    assert page.evaluate('requests')==['check','save-update'],page.evaluate('requests')
    assert not errors,errors
    browser.close()
