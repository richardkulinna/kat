"""Run against the complete HTML. Exercises insertions in actual ProseMirror."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text().replace('function toolkitInstallTableCommands() {','window.testTable130={get editor(){return De.editor},toolkitWriterInsertStyledTable,toolkitTableDefaultStyle,editColors130,toolkitMovePresentTableCells};function toolkitInstallTableCommands() {')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1366,'height':800},bypass_csp=True,reduced_motion='reduce')
 url='https://tools.kulinna.art/toolkit/studio/'
 p.route('**/*',lambda r:r.fulfill(body=s,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.on('pageerror',lambda e: print(e))
 p.goto(url+'#app=writer&editor=1')
 p.set_default_timeout(10000)
 p.locator('.writer-document:visible').first.wait_for()
 p.evaluate("testTable130.editor.commands.focus()")
 p.locator('#writer-insert [data-cmd="table"]').first.evaluate('el=>el.click()')
 grid=p.locator('.table-size-grid')
 start=grid.locator('button').first
 start.wait_for()
 end=grid.locator('button[data-rows="4"][data-columns="3"]')
 assert grid.locator('svg:visible').count()==0
 a=start.bounding_box()
 assert abs(a['height']-a['width'])<1,a
 start.drag_to(end)
 p.wait_for_function('testTable130.editor.view.dom.querySelectorAll("table tr").length===4')
 assert p.evaluate('testTable130.editor.view.dom.querySelectorAll("table tr:first-child > *").length')==3
 print('3 × 4 drag OK')
 b.close()
