"""Measure example open and tab activation until a painted frame, in a real browser."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys,statistics
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 for name in sys.argv[1:]:
  p=b.new_page(viewport=dict(width=1366,height=850))
  p.add_init_script("if(window===top&&location.protocol==='https:')localStorage.setItem('kulinna-tour-v1','done')")
  p.route('**/*',lambda r:r.fulfill(path=name,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
  p.on('pageerror',lambda e: print(str(e)[:100],file=sys.stderr))
  p.goto(url)
  p.wait_for_timeout(800)
  data=p.evaluate("""async()=>{
    const tabs=()=>document.querySelectorAll('#global-document-tabs .global-document-tab [role=tab]');
    const measure=async(area,run)=>{
      const start=performance.now();run();
      do{
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if(performance.now()-start>8000)throw Error('timeout '+area+' '+document.body.dataset.activeWorkspace+' '+Array.from(tabs()).map(b=>b.textContent));
      }while(document.body.dataset.activeWorkspace!==area || ![...document.querySelectorAll(area==='writer'?'.writer-paper .ProseMirror':'.cm-content')].some(e=>e.getClientRects().length));
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return Math.round(performance.now()-start);
    };
    const opens=[],switches=[],areas=['writer','text'];
    for(const a of areas){opens.push(await measure(a,()=>window.atExample(a)));await new Promise(r=>setTimeout(r,700))}
    for(let i=0;i<10;i++){switches.push(await measure(areas[i%2],()=>tabs()[i%2].click()));await new Promise(r=>setTimeout(r,400))}
    return {version:document.querySelector('meta[name=kulinna-version]').content,opens,switches}
  }""")
  print(json.dumps({**data,"median":statistics.median(data['switches'])}),flush=True)
  p.close()
