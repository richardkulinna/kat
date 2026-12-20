"""Verify node identity, disclosure state, isolated rendering and static fallback."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
site="https://tools.kulinna.art/toolkit/studio/"
html=Path(sys.argv[1]).read_bytes()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1366,height=850))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url.startswith(site) else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(site+"#app=text&editor=1",timeout=60000)
 p.set_default_timeout(10000)
 edit=p.locator('#text-workspace .cm-content:visible').first
 def write(text):
  edit.focus();p.keyboard.press('Control+a');p.keyboard.insert_text(text)
 def language(mode):
  p.locator('#code-language').select_option(mode,force=True)
 toggle=p.locator('#code-preview-toggle')
 iframe=p.locator('#code-preview-frame')
 frame=iframe.content_frame
 base='<style>h1{color:#931755}</style>\n<h1>Ein Abend in der Sternwarte</h1>\n<details><summary>Was ist zu sehen?</summary>Jupiter und seine Monde</details>\n'
 write(base+'<p>Freitag</p>')
 language('html')
 if toggle.get_attribute('aria-pressed')!='true':toggle.click()
 frame.get_by_text('Freitag').wait_for()
 assert iframe.get_attribute('sandbox')=='allow-scripts'
 assert iframe.evaluate('e=>e.contentDocument===null')
 frame.locator('summary').click()
 frame.locator('h1').evaluate('el=>window.same96=el')
 write(base+'<p>Samstag</p>\n<p onclick="window.changed96=true">Eintritt frei</p>\n<script>window.changed96=true</script>')
 frame.get_by_text('Samstag').wait_for()
 frame.get_by_text('Eintritt frei').click()
 assert frame.locator('h1').evaluate("el=>window.same96===el&&!window.changed96&&origin==='null'")
 assert frame.locator('details').evaluate('el=>el.open')
 assert frame.locator('body script,body [onclick]').count()==0
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 write(base.replace('#931755','#112233')+'<p>Sonntag</p>')
 frame.get_by_text('Sonntag').wait_for()
 assert frame.locator('h1').evaluate("el=>window.same96===el&&getComputedStyle(el).color==='rgb(17, 34, 51)'")
 language('markdown')
 write('# Programm\n\nErster Absatz')
 frame.get_by_role('heading',name='Programm').wait_for()
 frame.locator('h1').evaluate('el=>window.same96=el')
 write('# Programm\n\nZweiter Absatz')
 frame.get_by_text('Zweiter Absatz').wait_for()
 assert frame.locator('h1').evaluate('el=>window.same96===el')
 p.locator('#code-preview-close').click()
 p.evaluate('Object.defineProperty(crypto,"getRandomValues",{value(){throw Error("unavailable")}})')
 toggle.click()
 frame.get_by_text('Zweiter Absatz').wait_for()
 assert iframe.get_attribute('sandbox')==''
 assert not errors,errors
 print('Code incremental HTML, style, Markdown, isolation and static fallback OK')
 b.close()
