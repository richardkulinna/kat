"""Run against the complete HTML. Exercises insertions in actual ProseMirror."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text().replace('function toolkitInstallTableCommands() {','window.testTable130={K6,get editor(){return De.editor},toolkitWriterInsertStyledTable,toolkitTableDefaultStyle,editColors130,toolkitMovePresentTableCells};function toolkitInstallTableCommands() {')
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
   const c=document.createElement('canvas');c.width=150;c.height=100;
   const editor=testTable130.editor;
   editor.commands.setContent({type:'doc',content:[0,1].map(n=>({type:'image',attrs:{src:c.toDataURL(),width:150,height:100,objectId:'pic'+n}}))});
 }""")
 p.context.grant_permissions(['clipboard-read','clipboard-write'])
 images=p.locator('.writer-document .writer-image-object:visible')
 def action(i,name):
  p.wait_for_timeout(450)
  images.nth(i).click(button='right')
  p.get_by_text(name,exact=True).last.click()
 action(1,'Kopieren')
 p.wait_for_function("async()=> (await navigator.clipboard.read()).some(i=>i.types.includes('text/html'))")
 assert images.count()==2
 action(0,'Einfügen')
 p.wait_for_function('document.querySelectorAll(".writer-image-object").length===3')
 action(0,'Ausschneiden')
 p.wait_for_function('document.querySelectorAll(".writer-image-object").length===2')
 p.evaluate('Object.defineProperty(navigator.clipboard,"write",{value:()=>Promise.reject(Error("denied"))})')
 action(1,'Ausschneiden')
 p.wait_for_timeout(300)
 assert images.count()==2
 print('Clipboard roundtrip and denied cut OK')
 b.close()
