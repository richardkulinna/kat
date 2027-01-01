from io import BytesIO
from PIL import Image
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
source=Path(sys.argv[1] if len(sys.argv)>1 else 'kulinna-toolkit.html').read_text()
portal=Path(__file__).resolve().parents[1]/'web/capture-toolkit-apps.mjs'
fixture=portal.read_text().split('const fixture = String.raw`')[1].split('};`;')[0]+'};'
anchor='const toolkitWebsiteOpenedSamples = new Set();'
source=source.replace(anchor,anchor+fixture)
url='https://toolkit.kulinna.invalid/index.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for app in ("writer","slides","data","text"):
        p=browser.new_page(viewport=dict(width=1344,height=844))
        errors=[]
        p.on('pageerror',lambda e: errors.append(e.stack))
        p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
        p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        p.add_init_script("if(window===top)window.chrome.webview=Object.assign(new EventTarget(),{postMessage(d){if(d.type==='kulinna.caption')queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:{type:'kulinna.caption-state',maximized:true,fullscreen:false}})))}})")
        p.set_default_timeout(10000)
        p.goto(url,timeout=90000)
        p.wait_for_selector('#at-explorer')
        p.evaluate('area => toolkitPortalCapture(area)', app)
        p.wait_for_selector('.desktop-caption-buttons')
        p.wait_for_selector('.kt-autosave:visible')
        for theme in ('dark','light'):
            p.evaluate('theme => document.documentElement.dataset.theme = theme',theme)
            p.wait_for_timeout(650)
            row=Image.open(BytesIO(p.screenshot(clip=dict(x=914,y=0,width=430,height=100))))
            for x,y in [(430-202,15),(430-216,49)]:
                assert row.getpixel((x-5,y)) == row.getpixel((x+5,y)), (app,theme,x,y)
        assert not errors,errors
        p.context.close()
    browser.close()
