"""Measure the shared unit and its visible effects after resize and rotation."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_bytes()
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(reduced_motion="reduce")
    errors=[]
    p.on("pageerror",lambda e: errors.append(e.message))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url=='https://metric.test/' else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto('https://metric.test/')
    p.wait_for_selector('#at-explorer')
    for w,h in [(1920,1080),(960,540),(390,844),(844,390),(320,640),(1280,720),(2560,1440)]:
        p.set_viewport_size(dict(width=w,height=h))
        expected=.016*w*h/(w+h)
        p.wait_for_function('x=>Math.abs(parseFloat(document.documentElement.style.getPropertyValue("--x"))-x)<0.001',arg=expected,timeout=4000)
        p.wait_for_timeout(240)
        state=p.evaluate("""()=>{
          const b=document.querySelector('#at-explorer'),rect=b.getBoundingClientRect();
          return [parseFloat(getComputedStyle(b).borderTopLeftRadius),rect.right,b.scrollWidth-b.clientWidth,document.documentElement.scrollWidth-innerWidth];
        }""")
        print(w,h,expected,state,flush=True)
        p.screenshot(path=str(out/f'{w}.png'))
        assert abs(state[0]-expected)<.02 and state[1]<=w+1 and max(state[2:])<=1
    assert not errors,errors
    browser.close()
