"""Measure live JavaScript heap, excluding native and GPU allocations."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={'width':1366,'height':850})
    c=p.context.new_cdp_session(p)
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(path=Path(sys.argv[1]),content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    def report(name):
        p.wait_for_timeout(900)
        c.send('HeapProfiler.collectGarbage')
        print(name,c.send('Runtime.getHeapUsage')['usedSize'],flush=True)
    report('idle')
    for area in ['writer','data','text']:
        p.evaluate('area=>window.atExample(area)',area)
        p.wait_for_timeout(900)
    report('three documents')
    tabs=p.locator('#global-document-tabs .global-document-close')
    for i in range(tabs.count()):
        tabs.first.click(timeout=4000)
        p.wait_for_timeout(400)
        p.evaluate('document.querySelector("dialog[open] button[value=discard]")?.click()')
    print('remaining',tabs.count())
    report('closed')
    b.close()
