"""Test thumbnail badges and interruption-safe UI motion on the packaged shell."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
html=Path(sys.argv[1]).read_text()
marker="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(marker)==1
html=html.replace(marker,marker+"""
window.badgeTest109=()=>{
 const app=toolkitFileFormat('sample.txt').workspace;
 const host=document.createElement('div');
 host.style='position:fixed;inset:30px auto auto 50px;z-index:3000000;background:#0f1728;color:white;padding:2rem';
 document.body.append(host);
 for(const [name,workspace] of [['image.txt','external'],['paper.kwrite','writer'],['report.pdf','pdf']]){
   const {frame}=toolkitDocumentPreviewSurface(name,null);
   host.append(frame);
   if(!frame.querySelector('.toolkit-file-badge'))throw Error('Missing fallback '+name);
   applyPreviewBadge109(frame,{workspace},name);
   if(frame.querySelector('.toolkit-file-badge')||frame.querySelector('svg')?.dataset.previewApp!==(workspace==='external'?app:workspace))throw Error('Incorrect app '+name);
 }
 const test=document.createElement('output');
 test.id='demo109';test.textContent='16 Std. 50 Min.';host.append(test);
 return app;
};
""")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(reduced_motion='no-preference')
 url="https://tools.kulinna.art/toolkit/studio/"
 p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
 p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
 p.goto(url)
 p.wait_for_timeout(1200)
 assert p.evaluate("badgeTest109()")=="text"
 for value,wait in [(51,200),(52,650),(50,120)]:
  p.evaluate("v=>demo109.textContent='16 Std. '+v+' Min.'",value)
  p.wait_for_timeout(wait)
  assert p.evaluate("CSS.highlights.get('fall109').size") == 1
 p.wait_for_timeout(950)
 assert p.evaluate("CSS.highlights.get('fall109').size") == 0
 p.emulate_media(reduced_motion='reduce')
 p.evaluate("demo109.textContent='16 Std. 42 Min.'")
 assert p.evaluate("CSS.highlights.get('fall109').size") == 0
 print("Badge, interrupted character motion, reduced motion OK")
