"""Offline library stress test and recent-file identity checks on an isolated origin."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
key="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(key)==1
html=html.replace(key,key+"""
window.test82=async()=>{
  await toolkitLaunchView;
  const item={destination:'library',id:'a',workspace:'text',documentId:'x',filename:'Eins.txt',title:'Eins',blob:new Blob(['ein Test']),modified:Date.now()};
  const keys=toolkitRecentKeys82([{record:item}],new Map([['text:b',{archiveId:'a'}]]),'text');
  const results=[toolkitDocumentInTrash({...item,documentId:null},keys),
    toolkitDocumentInTrash({workspace:'text',originalId:'x',id:'version'},keys),
    keys.has('text:b'),!toolkitDocumentInTrash({workspace:'text',id:'other',title:'Eins'},keys)];
  const rows=Array.from({length:500},(_,i)=>({...item,id:'file-'+i,title:'Datei '+i,filename:'Datei '+i+'.txt',documentId:'doc-'+i,modified:item.modified-i}));
  await dr(rows.map(value=>({table:"documents",key:value.id,value})));
  toolkitRememberArchiveAccess(rows[0]);
  document.dispatchEvent(new Event('kulinna:archive-changed'));
  window.remove82=()=>toolkitMoveToTrash(rows[0]);
  window.restore82=()=>toolkitRestoreHistoryFile(rows[0].id);
  return results;
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(bypass_csp=True,viewport={'width':1440,'height':920},reduced_motion="reduce")
    url="https://tools.kulinna.art/toolkit/studio/"
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type="text/html;charset=utf-8") if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    assert all(p.evaluate('test82()'))
    p.set_default_timeout(30000)
    resume=p.locator('#toolkit-resume82')
    resume.wait_for()
    p.locator('#at-explorer').click()
    p.wait_for_function('document.querySelectorAll("#home-archived-documents .home-document").length===500')
    row=p.locator('#home-archived-documents .home-document-open').first
    row.evaluate("el=>window.row82=el")
    row.click(button='right')
    p.keyboard.press('Escape')
    assert row.evaluate("el=>el===window.row82")
    p.evaluate("remove82()")
    p.wait_for_function('document.querySelectorAll("#home-archived-documents .home-document").length===499')
    assert resume.get_attribute("hidden") is not None
    p.evaluate("restore82()")
    p.wait_for_function('document.querySelectorAll("#home-archived-documents .home-document").length===500')
    p.locator('#docs-back').click()
    resume.wait_for()
    resume.click()
    p.wait_for_function("document.body.dataset.activeWorkspace==='text'")
    assert not errors,errors
    print('500 documents / trash / restore / context menu / resume OK')
    browser.close()
