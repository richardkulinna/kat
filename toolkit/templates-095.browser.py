from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
s=s.replace("function Kot(){toolkitWriter","window.data95=app=>app==='writer'?[De.editor.schema.marks.textStyle.spec.attrs, De.editor.getJSON().content.slice(0,3)]:app==='slides'?ze.slides:app==='design'?Re.document.layers:qt().layers;function Kot(){toolkitWriter")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 p=b.new_page(viewport=dict(width=1366,height=850))
 p.set_default_timeout(15000)
 p.route("**/*",lambda r:r.fulfill(body=s,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
 p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
 p.on('pageerror',lambda e: print(e,flush=True))
 p.goto(url,timeout=45000)
 for app in ('slides','motion','design','writer'):
  p.evaluate("a=>window.atExample(a)",app)
  p.wait_for_timeout(700)
  p.click('#'+app+('-menu-file' if app=='writer' else '-tab-file'))
  data=lambda:p.evaluate("a=>JSON.stringify(data95(a))",app)
  before=data()
  p.click(f'[data-project95={app}]')
  d=p.locator('#project95')
  if app=='slides':
   d.locator('[name=title]').fill('Kultur')
   d.locator('[data-store]').click()
  else:
   d.locator('[name=library]').select_option('1')
  assert d.locator('[name=title]').input_value()=='Kultur'
  if app=='design':
   assert d.locator('[data-contrast]').is_visible()
   d.locator('[data-adapt]').click()
   assert d.locator('[data-contrast]').is_hidden()
  p.screenshot(path=f'/tmp/project95-{app}.png')
  assert data()==before
  d.locator('[data-apply]').click()
  p.wait_for_timeout(200)
  assert data()!=before,app
  p.keyboard.press('Control+z')
  p.wait_for_timeout(250)
  assert data()==before,app
  print(app,'OK',flush=True)
