"""Capture and verify the actual Write ruler. Pass candidate HTML and output directory."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_bytes()
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    dest=Path(sys.argv[2])
    dest.mkdir(parents=True,exist_ok=True)
    p.evaluate("()=>atExample('writer')")
    ruler=p.locator('#layout86 canvas').first
    ruler.wait_for()
    values=[]
    for factor in [.5,1,2,4]:
        p.evaluate("""z=>{
          const el=document.querySelector('#writer-zoom-select');
          if(!Array.from(el.options).some(o=>o.value===String(100*z)))el.add(new Option(String(z*100),String(z*100)));
          el.value=String(100*z);
          el.dispatchEvent(new Event('change',{bubbles:true}));
        }""",factor)
        p.wait_for_timeout(550)
        values.append(int(ruler.get_attribute('data-interval')))
        bounds=ruler.bounding_box()
        p.screenshot(path=dest/f"write-{int(100*factor)}.png",clip=dict(x=bounds['x'],y=bounds['y'],width=min(900,bounds['width']),height=240))
    print("Ruler 50/100/200/400%",values,flush=True)
    if "--baseline" not in sys.argv:
        assert values==[80,40,20,10],values
    p.evaluate("()=>atExample('text')")
    p.locator('#layout86').wait_for(state='hidden')
    p.evaluate("()=>atExample('slides')")
    p.locator('.slide-ruler-x:visible span').first.wait_for(timeout=10000)
    assert not errors,errors
    print('Code, Write and Present OK')
