"""Verify interrupted update recovery and cache invalidation with a WebView bridge stub."""
import sys
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_text()
version=re.search(r'<meta name="kulinna-version" content="([\d.]+)">',html)[1]
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
target='1.0.0'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1330,'height':845})
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    url="https://toolkit.kulinna.invalid/index.html"
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script("""if(window===top){
      localStorage.setItem('kulinna-tour-v1','done');
      const channel='kulinna.toolkit.update.windows.';
      if(!localStorage.getItem(channel+'active')){
        localStorage.setItem(channel+'active','0.93.0');
        localStorage.setItem(channel+'0.93.0.result',JSON.stringify({state:'staged',version:'9.0.0'}));
      }
      const bridge=new EventTarget();
      const reply=data=>queueMicrotask(()=>bridge.dispatchEvent(new MessageEvent('message',{data})));
      bridge.postMessage=req=>{
        if(req.type==='kulinna.ready')reply({type:'kulinna.features',hostVersion:'0.92.0',restartForUpdate:true,closedUpdate:true});
        if(req.type==='kulinna.update')reply({type:req.type,requestId:req.requestId,current:'0.92.0',version:'1.0.0',state:req.action==='check'?'available':'activating'});
      };
      window.chrome.webview=bridge;
    }""")
    p.goto(url,timeout=60000)
    p.wait_for_selector('#kt-update')
    assert not p.evaluate("localStorage.getItem('kulinna.toolkit.update.windows.0.93.0.result')")
    assert '0.92.0' in p.locator('#host-version99').text_content()
    assert version in p.locator('#desktop-version').text_content()
    p.click('#at-rail [data-go="toolkit-options"]')
    p.click('#toolkit-pref-tab-account')
    p.locator('#desktop-version').scroll_into_view_if_needed()
    p.wait_for_timeout(450)
    p.screenshot(path=out/'versions.png')
    p.keyboard.press('Escape')
    p.wait_for_function('!document.documentElement.hasAttribute("data-toolkit-booting")')
    p.click('#kt-update')
    p.click('#desktop-update-banner [data-update-install]')
    p.wait_for_function('document.querySelector("#desktop-update-banner [data-update-status]").textContent.includes("für das Update geschlossen")')
    p.reload(timeout=60000)
    p.wait_for_selector('#resume99')
    p.wait_for_timeout(350)
    p.screenshot(path=out/'recovery.png')
    p.set_viewport_size({'width':390,'height':820})
    p.wait_for_timeout(350)
    assert p.locator('#resume99').evaluate('e=>e.getBoundingClientRect().right<=390 && e.scrollWidth<=e.clientWidth')
    p.screenshot(path=out/'narrow.png')
    p.click('#resume99 button:first-of-type')
    assert not p.evaluate("Object.keys(localStorage).some(k=>k.startsWith('kulinna.toolkit.update.windows.resume.'))")
    assert not errors,errors
    browser.close()
    print('Host and UI versions, discarded previous result, interrupted native activation and local recovery verified')
