"""Use the native launch route and verify lifecycle messages before a Windows test."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
origin='https://toolkit.kulinna.invalid/index.html'
anchor="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(anchor)==1
html=html.replace(anchor,anchor+'''
window.qa109={
  create:async()=>{if(!ure(Ls).length)await window.atExample("text");else Ls.text.create();},
  count:()=>ure(Ls).length,
  info:()=>[go,vh,toolkitNativeHubs,closeAnchor101,toolkitWindowHadDocument],
};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for version in [109,108,99]:
        modern=version>=102
        p=b.new_page(bypass_csp=True,viewport={"width":1260,"height":780})
        errors=[]
        p.on("pageerror",lambda e: errors.append(e.message))
        p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url.startswith(origin) else r.abort())
        p.add_init_script("""if(window===top){
        localStorage.setItem("kulinna-tour-v1","done");
        const bridge=new EventTarget();
        window.commands=[];
        bridge.postMessage=m=>{
          commands.push(m);
          if(m.type==='kulinna.ready')queueMicrotask(()=>bridge.dispatchEvent(new MessageEvent('message',{data:{
              type:"kulinna.features",separateHubs:true,closeAnchor101:CLOSE101,parkLauncher102:MODERN,hostVersion:"0.RELEASE.0"
          }})));
        };
        window.chrome.webview=bridge;
        }""".replace('MODERN',str(modern).lower()).replace('CLOSE101',str(version>=101).lower()).replace('RELEASE',str(version)))
        p.goto(origin+'#neu=home&boot=1&documents-start=1')
        p.set_default_timeout(12000)
        p.wait_for_function('window.qa109&&qa109.info()[2]')
        p.wait_for_timeout(500)
        print(p.evaluate('qa109.info()'),errors,flush=True)
        assert not p.evaluate('commands.some(x=>x.type==="kulinna.close-empty")')
        def click(area):
            p.locator('#at-rail [data-at='+area+']').first.evaluate("button=>button.click()")
            p.wait_for_timeout(230)
        for area in ("writer","text","data","slides","pdf","design","motion","invoice","references","writer"):
            click(area)
            msg=p.evaluate('commands.filter(m=>m.type==="kulinna.window").at(-1)')
            assert msg["windowWorkspace"]=="home" and msg["workspace"]==area and msg["launcher109"],msg
            assert not p.evaluate('commands.some(m=>["kulinna.hub","kulinna.open"].includes(m.type))')
        assert p.evaluate('qa109.count()===0')
        p.locator("#overview-new").click()
        p.wait_for_function('commands.some(m=>m.type==="kulinna.open" && m.workspace==="writer")')
        p.evaluate('qa109.create()')
        p.wait_for_function('commands.some(m=>m.type==="kulinna.window"&&m.windowWorkspace==="text"&&m.documents.length===1)')
        click("slides")
        msg=p.evaluate('commands.filter(m=>m.type==="kulinna.window").at(-1)')
        assert msg["windowWorkspace"]=="text" and msg["launcher109"], msg
        click("text")
        assert p.evaluate('qa109.count()===1')
        p.evaluate('chrome.webview.dispatchEvent(new MessageEvent("message",{data:{type:"kulinna.windows",workspaces:["writer"],items:[]}}))')
        click("writer")
        assert p.evaluate('commands.some(m=>m.type==="kulinna.hub" && m.area==="writer")')
        p.locator("#at-rail [data-go=toolkit-options]").first.evaluate("b=>b.click()")
        for style in ["original","symbols","glass"]:
            p.locator('[name=appIconStyle][value='+style+']').first.evaluate("input=>input.click()")
            assert p.evaluate('commands.filter(m=>m.type==="kulinna.app-icon-style").at(-1)?.style')==style
        p.locator('[name=appIconStyle][value=symbols]').first.evaluate("input=>input.click()")
        p.locator('#toolkit-settings-close').evaluate("b=>b.click()")
        p.locator('dialog[open] button').filter(has_text="Verwerfen").first.click()
        assert p.evaluate('commands.filter(m=>m.type==="kulinna.app-icon-style").at(-1)?.style')=="glass"
        assert not errors,errors
        p.close()
    print("Launcher navigation, real document launch, peer focus and icon pack preview passed")
    b.close()
