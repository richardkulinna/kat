"""Check the location attached to each kind of matching content in the built editor."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
hook = 'const toolkitWebsiteOpenedSamples = new Set();'
html = Path(sys.argv[1]).read_text()
assert html.count(hook) == 1
html = html.replace(hook,hook+"""
window.locations89=async()=>{
  const results=toolkitSearchCollector();
  toolkitSearchWriter({type:'doc',content:[{type:'paragraph',content:[]},
    {type:'heading',content:[{type:'text',text:'Titeltest'}]}]},results.add);
  toolkitSearchSlides({slides:[{},{objects:[{text:'Folientest'}]}]},results.add);
  toolkitSearchData({cells:[['C3','Zelltest']]},results.add,'Blatttest');
  await UY.pdf;
  const pdf=await $o.create();
  pdf.addPage([600,800]); pdf.addPage([600,800]);
  const file=new File([await pdf.save()],'synthetic.pdf',{type:'application/pdf'});
  await toolkitSearchPdf(file,{pages:[{source:0},{source:1,marks:[{kind:'comment',text:'Kommentartest'}]}]},results,new AbortController().signal);
  return ['Titel','Folien','Blatt','Zell','Kommentar'].map(q=>
    toolkitSearchFind(results.result().sections,[new RegExp(q+'test','i')])?.section.location);
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(bypass_csp=True)
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.goto(url)
    hits=p.evaluate('locations89()')
    print(hits)
    assert hits==[dict(kind='writer',index=1),dict(kind='slide',number=2),
                  dict(kind='cell',sheet='Blatttest',address='A1'),
                  dict(kind='cell',sheet='Blatttest',address='C3'),dict(kind='page',number=2)]
    browser.close()
