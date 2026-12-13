"""Measure pointer-down through a visible, focused editor and a further animation frame."""
import json, statistics, sys, runpy, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
helpers = runpy.run_path(str(Path(__file__).with_name('benchmark-versions.py')))
with sync_playwright() as pw:
 for file in sys.argv[1:]:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(path=file,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
    p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    p.goto(url)
    p.wait_for_timeout(900)
    areas=['writer','data','text']
    for a in areas:
        p.evaluate('area=>window.atExample(area)',a)
        p.wait_for_timeout(750)
    p.evaluate("""()=>document.addEventListener('pointerdown', e=>{
        if(e.target.closest('#at-rail'))window.switchStart=e.timeStamp
    },true)""")
    times=[]
    for a in (areas*7)[:20]:
        p.locator('#at-rail [data-at='+a+']').click(timeout=5000)
        ms=p.evaluate("""async a=>{
          const selector={writer:'.writer-paper .ProseMirror',data:'#data-expression',text:'.cm-content'}[a];
          do{
            await new Promise(requestAnimationFrame);
            if(performance.now()-switchStart>8000)throw Error(a+' timed out '+document.body.dataset.activeWorkspace);
            if(document.body.dataset.activeWorkspace!==a||document.body.dataset.overview)continue;
            const el=[...document.querySelectorAll(selector)].find(e=>e.getClientRects().length&&!e.closest('[inert]'));
            if(!el)continue;
            el.focus({preventScroll:true});
            if(document.activeElement!==el)continue;
            await new Promise(requestAnimationFrame);
            return Math.round(performance.now()-switchStart)
          }while(true)
        }""",a)
        times.append(ms)
        p.wait_for_timeout(480)
    print(json.dumps(dict(version=p.locator('meta[name=kulinna-version]').get_attribute('content'),areas=areas,switches=times,median=statistics.median(times),p95=sorted(times)[18])),flush=True)
    browser.close()
    with helpers['serve']({'studio':Path(file).read_bytes()}) as server,tempfile.TemporaryDirectory() as profile:
        print(json.dumps(helpers['sample'](pw,profile,f'http://127.0.0.1:{server.server_port}/studio')),flush=True)
