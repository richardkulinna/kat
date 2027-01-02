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
 p.evaluate("""() => {
   const T=testTable130, e=T.editor;
   e.commands.setContent('<table><tr><td>A</td><td>Keep</td><td>C</td></tr><tr><td>D</td><td>E</td><td>F</td></tr></table>');
 }""")
 cells=p.locator('.writer-document:visible td')
 for n in (0,3,4):cells.nth(n).click(modifiers=['Control'])
 print('picks',p.evaluate('pick130?.offsets.size') if False else p.locator('body>span[aria-hidden=true]').count())
 cells.nth(4).click(button='right')
 print('menu',p.get_by_text('Zusammenlegen',exact=True).count())
 p.get_by_text('Zusammenlegen',exact=True).last.click()
 assert p.locator('td[data-kulinna-cell*="group130"]').count()==3
 p.evaluate("testTable130.editor.commands.undo()")
 assert p.locator('td[data-kulinna-cell*="group130"]').count()==0
 p.evaluate("testTable130.editor.commands.redo()")
 assert p.locator('td[data-kulinna-cell*="group130"]').count()==3
 assert cells.nth(1).inner_text()=='Keep'
 cells.nth(1).click()
 p.keyboard.type('edited')
 assert 'edited' in cells.nth(1).inner_text()
 cells.nth(0).click(button='right')
 p.get_by_text('Teilen',exact=True).last.click()
 assert p.locator('td[data-kulinna-cell*="group130"]').count()==0
 print("L group OK")
 a=cells.nth(0).bounding_box();c=cells.nth(1).bounding_box()
 p.mouse.move(a['x']+8,a['y']+12);p.mouse.down()
 p.mouse.move(c['x']+14,c['y']+12,steps=12);p.mouse.up()
 print('selection',p.evaluate('testTable130.editor.state.selection.toJSON()'))
 cells.nth(0).click(button='right')
 p.get_by_text('Zusammenlegen',exact=True).last.click(timeout=1300)
 assert cells.count()==5
 print("rect OK")
 b.close()
