"""Regression test for review, source replacement preview and citation jumps."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
anchor="function Kot(){toolkitWriter"
assert html.count(anchor)==1
html=html.replace(anchor,r'''
window.check109=async()=>{
  await UY.references;await Ll();
  const content=[];
  const id=crypto.randomUUID();
  const csl={id,type:'book',title:'Die Reise',author:[{family:'Hermann'}],issued:{'date-parts':[[2000]]}};
  ou.set(id,_s({id,csl,annotations:[]}));
  const unused=crypto.randomUUID();
  ou.set(unused,_s({id:unused,csl:{...csl,id:unused,title:'Unbenutzt'},annotations:[]}));
  const ref=pc({sourceId:id,fallback:csl,locator:'47–49'});
  const cite={type:'citation',attrs:ref};
  content.push({type:'paragraph',content:[
    {type:'text',text:'Hier [Quelle fehlt] und {{Institution}} danach.'},cite,
    {type:'text',text:' Vergleiche '},cite,
    {type:'citation',attrs:pc({sourceId:crypto.randomUUID(),locator:'70'})}
  ]});
  De.editor.commands.setContent({type:'doc',content});
  window.impact109=()=>approveSource109({id,csl:{...csl,author:[{family:'Schwarz'}]}});
  window.review109=()=>document.dispatchEvent(new CustomEvent("toolkit:review91"));
  window.selection109=()=>jZ(De.editor);
  return ["apa","kecs","vancouver"].flatMap(style=>["brackets","number","auto"].map(mode=>bg([ref],style).inline(ref,mode)));
}
'''+anchor)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={'width':1366,'height':768})
    errors=[]
    p.on('pageerror',lambda err:(print(str(err),flush=True),errors.append(str(err))))
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.evaluate("window.atExample('writer')")
    p.locator('.writer-paper .ProseMirror:visible').first.click()
    labels=p.evaluate("check109()")
    print(labels,flush=True)
    assert all("47" in label and "49" in label for label in labels)
    p.evaluate("review109()")
    dlg=p.locator("#refs-audit-dialog")
    dlg.wait_for(timeout=5000)
    print(dlg.locator("#review-summary91").inner_text(),flush=True)
    assert dlg.locator(".issue109").count()==3
    dlg.locator('#unused109').click()
    assert "Unbenutzt" in dlg.locator("#sources101 ul").inner_text()
    assert "Die Reise" not in dlg.locator("#sources101 ul").inner_text()
    dlg.locator('.issue109').nth(1).click()
    assert p.evaluate("selection109()")=="{{Institution}}"
    for close,expected in [("Abbrechen",False),("Übernehmen",True)]:
        p.evaluate("()=>{window.approval=impact109()}")
        d=p.locator("#source-impact109")
        assert d.locator("li").count()==2
        print(d.inner_text(),flush=True)
        assert "Schwarz" in d.inner_text()
        d.get_by_text(close,exact=True).click()
        assert p.evaluate("window.approval")==expected
    assert not errors,errors
    b.close()
