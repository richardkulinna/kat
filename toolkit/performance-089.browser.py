"""Burst of 1000 synthetic mouse events in one frame, optionally compare with a baseline."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect

url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for index,name in enumerate(sys.argv[1:]):
        html=Path(name).read_bytes()
        p=browser.new_page(viewport={'width':1920,'height':1080},device_scale_factor=2)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
        p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        p.goto(url)
        p.wait_for_timeout(750)
        result=p.evaluate("""async()=>{
          document.documentElement.dataset.motion="full";
          const button=document.createElement("button");
          button.dataset.toolkitControl="";
          button.textContent="Test";
          button.style.cssText="position:fixed;top:100px;left:100px;width:200px;height:60px";
          document.body.append(button);
          const frame=()=>new Promise(requestAnimationFrame);
          await frame();await frame();
          const rect=button.getBoundingClientRect();
          let writes=0,reads=0;
          const original=button.style.setProperty.bind(button.style);
          button.style.setProperty=(name,value,...other)=>{
            if(/toolkit-(drift|control-pull)/.test(name)) writes++;
            return original(name,value,...other);
          };
          const measure=button.getBoundingClientRect.bind(button);
          button.getBoundingClientRect=()=>{reads++;return measure()};
          const start=performance.now();
          for(let i=0;i<1000;i++)button.dispatchEvent(new PointerEvent("pointermove",{
            pointerType:"mouse",bubbles:true,clientX:rect.left+10+i%100,clientY:rect.top+16
          }));
          const synchronous=performance.now()-start;
          await frame();
          const active=button.hasAttribute("data-toolkit-ui-pull");
          button.dispatchEvent(new PointerEvent("pointermove",{pointerType:"mouse",bubbles:true}));
          document.dispatchEvent(new PointerEvent("pointercancel"));
          await frame();
          const cleared=!button.hasAttribute("data-toolkit-ui-pull");
          button.remove();
          return {reads,writes,synchronous,active,cleared};
        }""")
        print(name,result,errors,flush=True)
        if not index:
            assert result['active'] and result['cleared'] and result['reads']==1 and result['writes']==2
            p.locator('#at-rail [data-go="toolkit-options"]').click(timeout=5000)
            p.locator("#toolkit-pref-tab-surface").click(timeout=5000)
            p.locator("#frame-test89").click(timeout=5000)
            expect(p.locator("#frame-report89")).to_contain_text("WebGL",timeout=20000)
            print(p.locator('#frame-report89').text_content())
            assert not errors,errors
        p.close()
    browser.close()
