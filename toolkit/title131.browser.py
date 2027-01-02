"""Run against the complete HTML. Exercises insertions in actual ProseMirror."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text().replace('function toolkitInstallTableCommands() {','window.testTitle131={toolkitDesignPreset, get editor(){return De.editor}};function toolkitInstallTableCommands() {')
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
   for(const name of ["kulinna","neutral","warm","mono","editorial","digital","contrast"]){
     const fmt=testTitle131.toolkitDesignPreset(name).writerFormats.title;
     if(!fmt||fmt.after<=0)throw new Error(name)
   }
   const e=testTitle131.editor
   e.commands.setContent('<p>Mein Cover</p><h1>Einleitung</h1><div data-writer-toc></div>')
   e.commands.setTextSelection(2);
 }""")
 def select(selector):
  p.locator('#toolkit-writer-format').click()
  p.locator('#toolkit-writer-formats '+selector).click()
 def rows():
  return p.locator('.writer-document:visible .writer-toc-name').all_text_contents()
 select('[data-format=title]')
 assert rows()==['Einleitung'],rows()
 assert p.locator('.writer-document:visible h1[data-title131=omit]').count()==1
 assert p.locator('#writer-block').input_value()=='title'
 p.evaluate("""() => {const e=testTitle131.editor; e.commands.setContent(e.getJSON()); e.commands.setTextSelection(2)}""")
 select('button:has-text("Ins Inhaltsverzeichnis")')
 assert rows()==['Mein Cover','Einleitung'],rows()
 select('button:has-text("Aus Inhaltsverzeichnis")')
 assert rows()==['Einleitung'],rows()
 select('[data-format="1"]')
 assert rows()==['Mein Cover','Einleitung'],rows()
 assert p.locator('.writer-document:visible h1[data-title131]').count()==0
 print("Titel · seven profiles, toggle, reopen, restore normal heading passed")
