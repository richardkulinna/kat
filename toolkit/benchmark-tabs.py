"""Measure example open and tab activation until a painted frame, in a real browser."""
from playwright.sync_api import sync_playwright

import json,sys,statistics
# Usage: python benchmark-tabs.py --three 0.76.html 0.77.html
three = '--three' in sys.argv[1:]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 for name in (arg for arg in sys.argv[1:] if arg!='--three'):
  p=b.new_page(viewport=dict(width=1366,height=850))
  p.add_init_script("if(window===top&&location.protocol==='https:')localStorage.setItem('kulinna-tour-v1','done')")
  p.route('**/*',lambda r:r.fulfill(path=name,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
  p.on('pageerror',lambda e: print(str(e)[:100],file=sys.stderr))
  p.goto(url)
  p.wait_for_timeout(800)
  data=p.evaluate("""async three=>{
    const tabs=()=>document.querySelectorAll('#global-document-tabs .global-document-tab [role=tab]');
    const ready=area=>{
      if(document.body.dataset.activeWorkspace!==area)return false;
      const selector=area==='writer'?'.writer-paper .ProseMirror':area==='data'?'#data-expression':'.cm-content';
      return [...document.querySelectorAll(selector)].some(e=>{
        if(!e.getClientRects().length)return false;
        if(!three)return true;
        if(e.closest('[inert]')||getComputedStyle(e).visibility!=='visible')return false;
        if(area==='data'){
          const grid=document.querySelector('#data-scroll');
          if(e.disabled||e.readOnly||!grid?.getClientRects().length||!document.getElementById(grid.getAttribute('aria-activedescendant')))return false;
        }else if(!e.isContentEditable)return false;
        e.focus({preventScroll:true});
        return document.activeElement===e;
      });
    };
    const measure=async(area,run)=>{
      const start=performance.now();run();
      do{
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if(performance.now()-start>8000)throw Error('timeout '+area+' '+document.body.dataset.activeWorkspace+' '+Array.from(tabs()).map(b=>b.textContent));
      }while(!ready(area));
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return Math.round(performance.now()-start);
    };
    const opens=[],switches=[],areas=three?['writer','data','text']:['writer','text'];
    for(const a of areas){opens.push(await measure(a,()=>window.atExample(a)));await new Promise(r=>setTimeout(r,700))}
    for(let i=0;i<(three?20:10);i++){
      const target=areas[i%areas.length];
      const tab=three?[...tabs()].find(t=>t.closest('.global-document-tab').dataset.appAppearance===target):tabs()[i%2];
      if(!tab)throw Error('missing tab '+target+' '+[...tabs()].map(t=>t.parentElement.dataset.appAppearance));
      switches.push(await measure(target,()=>tab.click()));
      await new Promise(r=>setTimeout(r,400))
    }
    return {version:document.querySelector('meta[name=kulinna-version]').content,opens,switches}
  }""",three)
  if three:data.update(areas=["writer","data","text"],p95=sorted(data["switches"])[18])
  print(json.dumps({**data,"median":statistics.median(data['switches'])}),flush=True)
  p.close()
