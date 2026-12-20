"""Ensure every in-app tour demo starts in its isolated frame."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 p=b.new_page(viewport=dict(width=1280,height=800),color_scheme="light" if 'light' in sys.argv[2] else 'dark')
 p.set_default_timeout(25000)
 p.route("**/*",lambda r:r.fulfill(path=Path(sys.argv[1]),content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack))
 p.goto(url,timeout=60000)
 p.wait_for_selector('#kt-tour[open]')
 if 'light' in sys.argv[2]:p.evaluate("document.documentElement.dataset.theme='light'")
 def capture(name):
  p.wait_for_timeout(275)
  p.screenshot(path=str(out / (name+'.png')))
  print(name, flush=True)

 p.click('#kt-tour footer button.kt-primary')
 capture('tour-account')
 p.click('#kt-tour footer button.kt-primary')

 visited=[]
 for i in range(13):
  p.wait_for_function("""() => document.querySelector('#kt-tour iframe:not([inert])') || document.querySelector('#kt-tour-title').textContent==='Alles bereit'""",timeout=45000)
  area=p.locator('#kt-tour').get_attribute('data-practice')
  if not p.locator('#kt-tour iframe').count(): break
  assert area and area not in visited,visited
  visited.append(area)
  capture('tour-'+area)
  p.click('#kt-tour footer button.kt-primary')
 assert len(visited)>=9,visited
 assert not errors,errors
 print('Demo areas ready',visited)
 b.close()
