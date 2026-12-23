"""Use the native launch route and verify lifecycle messages before a Windows test."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
origin='https://toolkit.kulinna.invalid/index.html'
anchor="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(anchor)==1
html=html.replace(anchor,anchor+'''
window.qa101={
  create:async()=>{if(!ure(Ls).length)await window.atExample("text");else Ls.text.create();},
  drop:async()=>{const last=Ls.text.documents().at(-1);await Ls.text.closeDocument(last.id,{transferred:true});},
  count:()=>ure(Ls).length,
  needs:()=>toolkitWorkspaceNeedsWindow("writer"),
  info:()=>[go,vh,toolkitNativeHubs,closeAnchor101,toolkitWindowHadDocument],
};''')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for version in [102,101,99]:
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
        p.wait_for_function('window.qa101&&qa101.info()[2]')
        p.wait_for_timeout(500)
        print(p.evaluate('qa101.info()'),errors,flush=True)
        assert not p.evaluate('commands.some(x=>x.type==="kulinna.close-empty")')
        assert p.evaluate('qa101.needs()')!=modern
        if not modern:
            assert p.evaluate('toolkitNativeHub("writer")')
            assert p.evaluate('commands.some(m=>m.type==="kulinna.hub" && m.area==="writer")')
            assert p.evaluate('qa101.count()===0')
        else:
            p.evaluate('qa101.create()')
            p.wait_for_function('qa101.count()===1')
            p.wait_for_function('commands.some(m=>m.type==="kulinna.window"&&m.windowWorkspace==="text"&&m.documents.length===1)')
            p.evaluate('qa101.create()')
            p.evaluate('qa101.drop()')
            p.wait_for_timeout(400)
            assert not p.evaluate('commands.some(x=>x.type==="kulinna.close-empty")')
            p.evaluate('qa101.drop()')
            p.wait_for_function('commands.some(x=>x.type==="kulinna.close-empty")')
            assert not p.evaluate('commands.some(x=>x.type==="kulinna.quit-suite")')
        assert not errors,errors
        p.close()
    print("New and older host routes, identity and empty-editor close passed")
    b.close()
