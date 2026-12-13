"""Reopen a mixed session through an app link and then through Toolkit."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = 'https://tools.kulinna.art/toolkit/studio/'
source = Path(sys.argv[1])
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    context = browser.new_context(viewport=dict(width=1366, height=850))
    context.add_init_script("if(window===top&&location.protocol==='https:')localStorage.setItem('kulinna-tour-v1','done')")
    context.route('**/*', lambda r: r.fulfill(path=source,content_type='text/html; charset=utf-8')
                  if r.request.url.split('#')[0]==url else r.abort())
    for i,link in enumerate(['#app=writer', '#app=writer', '']):
        page = context.new_page()
        page.goto(url+link)
        page.locator("html:not([data-toolkit-booting]) #at-rail").wait_for(state="attached")
        if not i:
            for area in ['writer','text']:
                page.evaluate('area=>window.atExample(area)',area)
                page.wait_for_timeout(900)
        page.wait_for_timeout(2000)
        tabs = page.locator('#global-document-tabs .global-document-tab').evaluate_all(
            'els=>els.map(e=>e.dataset.appAppearance).sort()')
        assert tabs == (['writer'] if i==1 else ['text','writer']), (i,tabs)
        page.close()
    browser.close()
    print('Mixed portal session restored, app-only scope preserved other tabs')
