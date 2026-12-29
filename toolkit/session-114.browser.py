"""One real hour with three documents. Only JS heap after GC, never total RAM."""
import sys,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':850})
    c=p.context.new_cdp_session(p)
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(path=Path(sys.argv[1]),content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=60000)
    p.context.set_offline(True)
    for area in ['writer','data','text']:
        p.evaluate('area=>window.atExample(area)',area)
        p.wait_for_timeout(1200)
    tabs=p.locator('#global-document-tabs .global-document-close')
    assert tabs.count()>=3,tabs.count()
    start=time.monotonic()
    for minute in range(61):
        p.wait_for_timeout(max(0,(start+minute*60-time.monotonic())*1000))
        if minute%5==0:
            c.send('HeapProfiler.collectGarbage')
            print(json.dumps(dict(seconds=round(time.monotonic()-start,1),tabs=tabs.count(),
                 heap=c.send('Runtime.getHeapUsage')['usedSize'],dom=c.send('Memory.getDOMCounters'))),flush=True)
        if minute<60:
            p.keyboard.press('Control+Tab')
    browser.close()
