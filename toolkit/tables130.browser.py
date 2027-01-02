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
   e.commands.setContent('<p></p>');
   T.toolkitWriterInsertStyledTable(e,2,2,T.toolkitTableDefaultStyle('writer',null));
   const fixed=T.editColors130(null,{fill:'#000000',manualText:true,text:'#123456'});
   if(T.editColors130(fixed,{fill:'#ffffff'}).text!=='#123456') throw Error('Manual ink lost');
   const obj={tableCells:{'1:0':fixed}};
   T.toolkitMovePresentTableCells(obj,{axis:'column',kind:'insert',index:1},{column:0},{column:1});
   if(obj.tableCells['1:1'].text!=='#123456')throw Error('Present column');
 }""")
 cells=p.locator('.writer-document:visible td')
 cells.last.click()
 p.evaluate("""() => {
   const e=testTable130.editor;
   if(!e.commands.addColumnAfter()||!e.commands.addRowAfter())throw Error('insert');
   const rows=e.getJSON().content.find(n=>n.type==='table').content;
   if(rows.length!==3||rows.some(r=>r.content.length!==3))throw Error('missing cells');
   for(const row of rows)for(const cell of row.content){
     if(!cell.attrs.kulinnaCell?.borders?.left||cell.attrs.kulinnaCell.fill!==row.content[0].attrs.kulinnaCell.fill)throw Error('format');
   }
 }""")
 cells.last.click()
 p.locator('#table-gear130').click()
 p.locator('dialog[open] [name=setting]').select_option('lines')
 p.locator('dialog[open] [type=submit]').last.click()
 p.locator('dialog[open] [name=width]').wait_for()
 print('Writer formatting, gear, manual colors and Present inheritance OK')
 b.close()
