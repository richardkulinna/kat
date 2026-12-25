"""Measure only active-document lookup, using both implementations in one live editor."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright
helpers=runpy.run_path(str(Path(__file__).with_name('compare-097.browser.py')))['helpers']
html=Path(sys.argv[1]).read_bytes()
anchor=b'function currentEditor108(area,id){'
assert html.count(anchor)==1
html=html.replace(anchor,b'''window.lookup108=area=>{
  const docs=Ls[area].documents(), id=docs.find(d=>d.active).id;
  const old=id=>Ls[area].documents().some(d=>d.active&&d.id===id);
  const next=id=>currentEditor108(area,id);
  for(const key of [...docs.map(d=>d.id),"missing"])
    if(old(key)!==next(key))throw Error("Wrong document");
  function measure(fn){
    const start=performance.now();
    let hits=0;
    for(let i=0;i<500000;i++)if(fn(i%2?id:"missing"))hits++;
    if(hits!==250000)throw Error("Inconsistent state");
    return performance.now()-start;
  }
  return Array.from({length:6},(_,i)=>i%2?[measure(next),measure(old)].reverse():[measure(old),measure(next)]);
};
'''+anchor)
with helpers['serve']({'candidate':html}) as server,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page()
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(f'http://127.0.0.1:{server.server_port}/candidate')
    helpers['measure'](p)
    for app in ('writer','text'):
        p.evaluate('area=>window.atExample(area)',app)
        p.wait_for_timeout(650)
        print(app,p.evaluate('area=>window.lookup108(area)',app))
    browser.close()
