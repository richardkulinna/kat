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
 def move(a,b):
  start=cells.nth(a).bounding_box()
  end=cells.nth(b).bounding_box()
  p.mouse.move(start["x"]+start["width"]*.8,start["y"]+8)
  p.mouse.down(button="right")
  p.mouse.move(end["x"]+end["width"]*.8,end["y"]+end["height"]*.8,steps=15)
  p.mouse.up(button="right")
 p.wait_for_timeout(650)
 move(0,2)
 assert cells.all_inner_texts()==['Keep','C','A','E','F','D'],cells.all_inner_texts()
 p.keyboard.press('Control+z')
 assert cells.first.inner_text()=='A'
 p.wait_for_timeout(650)
 move(0,3)
 assert cells.first.inner_text()=='D',cells.all_inner_texts()
 print("right drag and undo OK")
 b.close()
