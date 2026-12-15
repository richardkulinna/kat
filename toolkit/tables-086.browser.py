"""Test table geometry and number edits in temporary, offline examples."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text().replace('function toolkitInstallTableCommands() {','window.testTable86={get editor(){return De.editor},get data(){return ve},dimensions86,hI,GZ,axes86,yt,yw,qfe};function toolkitInstallTableCommands() {')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1366,'height':800},bypass_csp=True,reduced_motion='reduce')
 url='https://tools.kulinna.art/toolkit/studio/'
 p.route('**/*',lambda r:r.fulfill(body=s,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.on('pageerror',lambda e: print(e))
 p.goto(url+'#app=writer&editor=1')
 p.set_default_timeout(4000)
 p.locator('.writer-document:visible').first.wait_for()
 p.evaluate("""() => {window.T=testTable86;T.editor.commands.setContent('<ol><li><p>First</p></li><li><p>Second</p></li></ol>')}""")
 li=p.locator('.ProseMirror ol > li').last
 box=li.bounding_box()
 p.mouse.dblclick(box['x']-9,box['y']+7)
 def submit():
  p.locator('dialog[open] [type=submit]').last.click()
  p.wait_for_timeout(200)
 p.locator('dialog[open] [name=number]').fill('17')
 submit()
 assert li.get_attribute('value')=='17'
 assert p.evaluate('T.hI(T.editor.getJSON()).content[0].content[1].attrs.value')==17
 print("number ok")
 p.evaluate("""() => {T.editor.commands.setContent('<p></p>');T.editor.commands.insertTable({rows:3,cols:3,withHeaderRow:true});T.dimensions86('writer')}""")
 def resize():
  p.locator('dialog[open] [name=width]').fill('153')
  p.locator('dialog[open] [name=height]').fill('65')
  submit()
 resize()
 print(p.evaluate('T.hI(T.editor.getJSON()).content[0].content[0]'))
 assert p.evaluate('T.hI(T.editor.getJSON()).content[0].content[0].attrs.height86')==65
 assert p.evaluate('T.hI(T.editor.getJSON()).content[0].content[1].content[0].attrs.colwidth[0]')==153
 print('writer ok')
 p.evaluate('window.atExample("data")')
 p.evaluate('()=>{T.dimensions86("data")}')
 resize()
 print(p.evaluate('T.data.size86'))
 assert p.evaluate('T.axes86().x.size[T.data.selected.column]')==153
 p.evaluate('T.GZ(true)')
 print('data ok')
 p.evaluate('window.atExample("slides")')
 p.evaluate('()=>{T.yw({type:"table",rows:[["1","2"],["a","b"]],x:20,y:10,w:400,h:300});T.dimensions86("slides")}')
 resize()
 print(p.evaluate('T.yt().objects.at(-1).size86'))
 assert p.evaluate('T.yt().objects.at(-1).size86.row[0]')==65
 b.close()
