"""Verify the right and bottom ruler labels after fitting and zooming."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_bytes()
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(5000)
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=45000)
    for app,cls in [('design','design'),('slides','slide')]:
        p.evaluate("a=>atExample(a)",app)
        selector=f'.{cls}-ruler:visible'
        p.locator(selector+' span').first.wait_for()
        for w in [1366,1200,1550]:
            p.set_viewport_size(dict(width=w,height=810))
            if cls=='design': p.click('#design-zoom-fit')
            p.wait_for_timeout(240)
            axes=p.locator(selector).evaluate_all("""axes=>axes.map(axis=>{
              const rect=axis.getBoundingClientRect(),last=axis.lastElementChild.getBoundingClientRect();
              return rect.width>rect.height?rect.right-last.right:rect.bottom-last.bottom;
            })""")
            print(app,w,axes)
            assert len(axes)==2 and min(axes)>=-1
            if len(sys.argv)>2 and w==1366:p.screenshot(path=sys.argv[2]+'/'+cls+'95.png')
    browser.close()
