import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(reduced_motion='reduce')
 url='https://tools.kulinna.art/toolkit/studio/'
 p.route('**/*',lambda r:r.fulfill(path=sys.argv[1],content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
 p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
 p.set_default_timeout(20000)
 p.goto(url)
 p.locator('#at-rail [data-go="toolkit-options"]').first.click()
 c=p.locator('[name=reduceGlass]')
 assert c.is_visible() and not c.is_checked()
 c.check()
 p.get_by_role("button",name="Einstellungen speichern",exact=True).click()
 p.wait_for_selector('html[data-reduce-glass]')
 p.wait_for_timeout(300)
 p.reload()
 p.wait_for_selector('html[data-reduce-glass]')
 print('reduced transparency persisted')
