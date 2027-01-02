"""Run against the complete HTML. Exercises insertions in actual ProseMirror."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text().replace('function toolkitInstallTableCommands() {','window.testTable130={roundTrip:()=>tye(new File([JSON.stringify(HQ(De))],"Zeichnungen.kwrite",{type:"application/json"})),get editor(){return De.editor},toolkitWriterInsertStyledTable,toolkitTableDefaultStyle,editColors130,toolkitMovePresentTableCells};function toolkitInstallTableCommands() {')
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
 p.locator('#writer-menu-insert').click()
 p.locator('#writer-ink131').click()
 r=p.locator('.writer-document:visible').first.bounding_box()
 print(r)
 x=r['x']+140;y=r['y']+100
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+100,y+80,steps=15);p.mouse.up()
 obj=p.locator('.writer-image-object').last
 obj.wait_for()
 print('ink',obj.bounding_box(),obj.get_attribute('data-image-wrap'))
 if not p.locator("#writer-text131").is_visible(): p.locator('#writer-menu-insert').click()
 p.locator('#writer-text131').click()
 p.locator('.ink131 textarea').fill('Hallo & Welt!')
 p.locator('.ink131 button[type=submit]').click()
 txt=p.locator('.writer-image-object img[alt="Hallo & Welt!"]')
 txt.wait_for()
 print('text',txt.bounding_box())
 txt.dblclick()
 p.locator('.ink131 textarea').fill('Erneut')
 p.locator('.ink131 button[type=submit]').click()
 p.locator('.writer-image-object img[alt="Erneut"]').wait_for()
 p.evaluate("testTable130.editor.commands.focus('end')")
 p.locator('#writer-insert [data-cmd="media"]').first.evaluate("b=>b.click()")
 p.locator(".draw-media131").click()
 pad=p.locator(".ink131-pad").bounding_box()
 x=pad["x"]+50;y=pad["y"]+50
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+90,y+90,steps=6);p.mouse.up()
 p.locator(".ink131 [type=submit]").click()
 p.wait_for_function('document.querySelectorAll(".writer-image-object").length===3')
 before=p.locator('.writer-image-object img').evaluate_all("imgs => imgs.map(i=>[i.src,i.alt])")
 assert len(before)==3
 p.evaluate('testTable130.roundTrip()')
 p.wait_for_function('document.querySelectorAll(".writer-document:where(:not([hidden])) .writer-image-object img").length>=3')
 after=p.locator('.writer-document:visible .writer-image-object img').evaluate_all("imgs => imgs.map(i=>[i.src,i.alt])")
 assert after==before, (len(before),len(after))
 print("kwrite round trip OK")
 b.close()
