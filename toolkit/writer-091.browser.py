"""Measure keydown to next painted frame in a 150-page document with 300 references."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import math,sys,statistics
src=Path(sys.argv[1]).read_text()
i=src.index("function Kot(){toolkitWriter")
html=src[:i]+"""
window.long91=()=>{
 // 142 text pages plus the auto-generated eight-page bibliography.
 const content=[];
 for(let i=0;i<142;i++){
   if(i)content.push({type:'pageBreak'});
   for(let j=0;j<(i<16?3:2);j++){
    const id=crypto.randomUUID(),csl={id,type:'book',title:'Quelle '+(2*i+j+Math.min(i,16)),author:[{family:'Mustermann'}],issued:{'date-parts':[[2000+i%20]]}};
    ou.set(id,{id,csl});
    content.push({type:'paragraph',content:[{type:'text',text:"Test "+i+" "+'Ein kurzer Satz für den Test. '.repeat(15)},{type:'citation',attrs:pc({sourceId:id,fallback:csl,credit:'',locator:''})}]});
   }
 }
 De.editor.commands.setContent({type:'doc',content});
 De.editor.commands.focus('start');
 window.check91=()=>De.paper.querySelectorAll('.writer-citation').length;
 window.state91=()=>[De.sheets.children.length,De.words,nye(De.editor.getText()),De.editor.state.doc.firstChild.textContent.slice(0,20)];
}
"""+src[i:]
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
 print(p.evaluate('state91()'),flush=True)
 p.evaluate("""()=>{
  window.samples91=[];
  document.addEventListener('keydown',e=>{
   const start=e.timeStamp;
   requestAnimationFrame(()=>requestAnimationFrame(()=>samples91.push(performance.now()-start)));
  },true)
 }""")
 for i in range(24):
    p.keyboard.press('x')
    p.wait_for_timeout(95)
 p.wait_for_timeout(1300)
 times=p.evaluate('samples91')
 assert p.evaluate('state91()[0]===150 && check91()===300'),p.evaluate('state91()')
 print(p.evaluate('state91()'),flush=True)
 assert len(times)==24 and p.evaluate('state91()[1]===state91()[2] && state91()[3]==="x".repeat(20)')
 print('median',statistics.median(times),'p95',sorted(times)[math.ceil(.95*len(times))-1],times)
 b.close()
