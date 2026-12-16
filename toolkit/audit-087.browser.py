"""Run against the assembled HTML. Save local proof and check ruler geometry."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_bytes().replace(
    b'const toolkitWebsiteOpenedSamples = new Set();',
    b'window.testHub87=toolkitHub70;const toolkitWebsiteOpenedSamples = new Set();')
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
url = 'https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(bypass_csp=True)
    p.route('**/*', lambda r: r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    for width,height in [(1366,768),(870,600)]:
        p.set_viewport_size(dict(width=width,height=height))
        for app,selector in [('boards','.b70-scroll'),('notes','.nt-body textarea'),('flow','.kt-flow73 [name="text"]')]:
            p.evaluate('app=>testHub87.open(app)',app)
            p.wait_for_timeout(650)
            p.screenshot(path=out/f'{app}-{width}.png')
            p.wait_for_function('''s=>{
              const el=document.querySelector(s), ruler=document.querySelector('#layout86');
              const r=el.getBoundingClientRect(), b=ruler?.getBoundingClientRect();
              const label=el.parentNode.querySelector(':scope > span');
              if(!el.matches('.b70-scroll')) return (!ruler||ruler.hidden) && r.width>0 && r.height>0
                && (!label||label.getBoundingClientRect().bottom<=r.top+1)
                && r.right<=el.parentNode.getBoundingClientRect().right+1;
              return b?.width>0 && (!label||label.getBoundingClientRect().bottom<=b.top)
                && Math.abs(r.x-14-b.x)<1 && Math.abs(r.y-14-b.y)<1
                && Math.abs(b.right-r.right)<1 && b.right<=el.parentNode.getBoundingClientRect().right+1;
            }''',arg=selector,timeout=3000)
            print(app,width,'ok',flush=True)
