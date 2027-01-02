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
   window.effect=testTable130.K6(c.toDataURL());
 }""")
 dlg=p.locator('.image-effect-dialog')
 dlg.locator('[name=effect]').select_option('crop')
 dlg.locator('[name=w]').fill('50')
 dlg.locator('[name=anchor131]').select_option('8')
 assert dlg.locator('[name=x]').input_value()=='50'
 dlg.locator('[name=encode131]').select_option('jpeg')
 dlg.locator('[name=quality131]').fill('60')
 dlg.locator('button[type=submit]').click()
 assert p.evaluate("effect.then(async ({src})=>{const img=new Image();img.src=src;await img.decode();return [src.startsWith('data:image/jpeg'),img.naturalWidth]})")==[True,75]
 images=p.locator('.writer-document .writer-image-object:visible')
 images.nth(0).click()
 images.nth(1).click(modifiers=['Shift'])
 assert p.locator('[data-picked131]').count()==2
 images.nth(1).click(button='right')
 p.get_by_text('Größe und Anker',exact=True).last.click()
 print(p.locator('dialog[open]').inner_text())
 p.locator('dialog[open] [name=scale]').fill('50')
 p.locator('dialog[open] [name=anchor]').select_option('8')
 p.locator('dialog[open] button[type=submit]').click()
 assert p.evaluate('testTable130.editor.getJSON().content.slice(0,2).every(n=>n.attrs.width===75 && n.attrs.anchor131===8)')
 images.nth(0).click()
 images.nth(1).click(modifiers=["Shift"])
 a=images.nth(0).bounding_box()
 p.mouse.move(a["x"]+20,a["y"]+20);p.mouse.down();p.mouse.move(a["x"]+60,a["y"]+50,steps=6);p.mouse.up()
 print(p.evaluate("testTable130.editor.getJSON().content.slice(0,2).map(n=>[n.attrs.wrap,n.attrs.imageX,n.attrs.imageY])"))
 assert p.evaluate("testTable130.editor.getJSON().content.slice(0,2).every(n=>n.attrs.wrap===\"front\")")
 print('Images OK')
 b.close()
