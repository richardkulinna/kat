"""Measure synthetic audit jump to selected citation in the 150-page Write fixture."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import math,sys,statistics
src=Path(sys.argv[1]).read_text()
fixture=Path(__file__).with_name("writer-091.browser.py").read_text().split('html=src[:i]+"""')[1].split('"""+src[i:]')[0]
fixture=fixture.replace('ou.set(id,{id,csl});','ou.set(id,_s({id,csl}));')
i=src.index("function Kot(){toolkitWriter")
html=src[:i]+fixture+'''
window.audit109=async()=>{
 await Ll();
 document.dispatchEvent(new CustomEvent("toolkit:review91"));
};
window.chosen109=()=>De.editor.state.selection.node?.attrs.sourceId;
'''+src[i:]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1440,'height':940})
 p.on('pageerror',lambda e: print(e,flush=True))
 url='https://tools.kulinna.art/toolkit/studio/'
 p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
 p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
 p.goto(url)
 p.evaluate("window.atExample('writer')")
 p.locator('.writer-paper .ProseMirror:visible').first.click()
 p.evaluate('long91()')
 p.wait_for_timeout(2000)
 assert p.evaluate('state91()[0]===150 && check91()===300'),p.evaluate('state91()')
 times=[]
 for idx in range(20):
    p.evaluate('audit109()')
    picker=p.locator('#refs-audit-dialog [name=record]')
    picker.wait_for(timeout=6000)
    target=picker.evaluate("""(node,index)=>{
      node.selectedIndex=index%2?0:node.options.length-1;
      node.dispatchEvent(new Event('change'));
      return node.value;
    }""",idx)
    p.wait_for_timeout(120)
    data=p.evaluate("""()=>new Promise(resolve=>{
      const button=[...document.querySelectorAll(".ra-content button")].find(b=>b.textContent==="Zum Zitat 1");
      const t=performance.now();
      button.click();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const rect=document.querySelector(".writer-citation.ProseMirror-selectednode")?.getBoundingClientRect();
        resolve([performance.now()-t,chosen109(),!!rect&&rect.top>=0&&rect.bottom<=innerHeight]);
      }));
    })""")
    print(idx,data,flush=True)
    assert data[1]==target and data[2],data
    times.append(data[0])
    p.wait_for_timeout(250)
 print('median',statistics.median(times),'p95',sorted(times)[math.ceil(.95*len(times))-1])
 b.close()
