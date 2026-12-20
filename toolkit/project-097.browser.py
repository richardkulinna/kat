"""Cross-profile project portability, missing media, collisions, corruption and offline use."""
from pathlib import Path
import tempfile,sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text().replace('return {open, refresh, report};','window.test97={exportPackage,importPackage,toolkitOpenHub,toolkitProjectFiles,Br,dr,Cr};return {open, refresh, report};')
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw,tempfile.TemporaryDirectory() as work:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
 def start():
    p=browser.new_page(viewport=dict(width=1366,height=850))
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e: print(e,flush=True))
    p.route("**/*",lambda r:r.fulfill(body=s,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=50000)
    p.wait_for_function('!!window.test97')
    p.evaluate('test97.toolkitOpenHub(true,true)')
    p.locator('#home-tab-projects').click()
    return p
 p=start()
 p.evaluate("""async()=>{
  const project={id:'p',kind:'folder',project:true,parent:'',name:'Sternwarte'};
  const rows=[project,{id:'sub',kind:'folder',parent:'p',name:'Heft'},
   {id:'md',workspace:'text',filename:'Anreise.md',folder:'sub',blob:new Blob(['![Lage](../Map.svg) ![Mond](Mond.jpg)'])},
   {id:'src',workspace:'references',filename:'Quellen.ris',folder:'p',blob:new Blob(['TY  - BOOK'])},
   {id:'foreign',workspace:'writer',filename:'Privat.docx',folder:'p',nativeFileId:12,blob:new Blob(['PRIVAT'])}];
  await test97.dr(rows.map(value=>({table:'documents',key:value.id,value})));
  await test97.toolkitProjectFiles.addCopies('p',[new File(['<svg/>'],'Map.svg')]);
  test97.Cr('documents.board.sources.p',[{id:"private",title:"Persönlicher Titel",url:"https://example.org/sternwarte"}]);
  test97.exportPackage(project).catch(console.error);
 }""")
 d=p.locator('#pack97')
 d.wait_for()
 assert 'Mond.jpg' in d.inner_text() and 'Privat.docx' in d.inner_text() and 'Map.svg' not in d.inner_text()
 assert not d.locator('#share-sources97').is_checked()
 d.locator('summary').last.click()
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 with p.expect_download() as dl:d.locator('[data-confirm]').click()
 file=Path(work)/'P.kproject'
 dl.value.save_as(file)
 assert b'PRIVAT' not in file.read_bytes()
 assert b'example.org/sternwarte' not in file.read_bytes()
 p.evaluate('()=>{test97.exportPackage({id:"p",name:"Sternwarte"})}')
 d.locator('#share-sources97').check()
 with p.expect_download() as shared:d.locator('[data-confirm]').click()
 data=shared.value.path().read_bytes()
 assert b'Projektquellen.ris' in data and b'UR  - https://example.org/sternwarte' in data
 p.close()
 p=start()
 def restore(f):
    p.locator("input[accept='.kproject']").set_input_files(f)
    d=p.locator('#pack97')
    d.wait_for()
    return d
 for n in range(2):
    d=restore(file)
    name='Sternwarte' if not n else 'Sternwarte (2)'
    assert d.locator('input').first.input_value()==name
    d.locator('[data-confirm]').click()
    p.locator('.toolkit-project-feedback').filter(has_text='importiert').wait_for()
    p.wait_for_timeout(650)
    assert p.evaluate("""async name=>{
     const entries=await test97.Br('documents'),root=entries.find(x=>x.name===name);
     const sub=entries.find(x=>x.parent===root.id);
     return entries.some(e=>e.folder===root.id&&e.workspace==="references")&&sub.name==='Heft'&&(await entries.find(x=>x.folder===sub.id).blob.text()).includes('../Map.svg')&&
       (await test97.toolkitProjectFiles.list(root.id))[0].name==='Map.svg';
    }""",name)
 bad=bytearray(file.read_bytes());bad[-1]^=1;file.write_bytes(bad)
 p.locator("input[accept='.kproject']").set_input_files(file)
 p.locator('.toolkit-project-feedback').filter(has_text='Prüfsumme').wait_for()
 assert p.evaluate('test97.Br("documents").then(x=>x.length)')==8
 print('Independent offline profiles, relative links, attached copies, missing media, duplicate and corrupt package OK')
