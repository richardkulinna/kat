"""Measure frame intervals for drag, rapid pan and wheel zoom in a 2,000-card board."""
from pathlib import Path
import math,sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
i=s.index('root.className="boards70"')
j=s.index('root.inert=false;',i)
s=s[:j]+'''
window.seed94=()=>{
 board.cards=Array.from({length:2000},(_,i)=>({
   id:String(i),title:"Aufgabe "+(i+1),body:"Ergebnis präsentieren",lane:i%3,color:i%5,
   x:24+i%40*250,y:28+Math.floor(i/40)*168,parent:i%40?String(i-1):""
 }));
 // Edge passes through the visible middle without either endpoint in view.
 board.cards[39].parent="0";
 picked="0";render();
};
''' + s[j:]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1280,height=800))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(body=s,content_type='text/html; charset=utf-8') if r.request.url=='https://boards114.test/' else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto('https://boards114.test/#app=boards')
 p.locator('.b70-plane').wait_for(timeout=5000)
 p.evaluate('window.seed94()')
 p.wait_for_timeout(300)
 p.evaluate("""()=>{
  const plane=document.querySelector('.b70-plane'),scroll=plane.parentElement;
  window.track94=async(mode)=>{
    const widths=[],times=[],counts=[],wait=()=>new Promise(requestAnimationFrame);
    let last=await wait();
    for(let i=0;i<60;i++){
      const point=plane.getBoundingClientRect();
      widths.push(point.width);
      if(mode==='drag')plane.dispatchEvent(new PointerEvent("pointermove",{pointerId:1,isPrimary:true,clientX:point.left+100+i,clientY:point.top+90+i,bubbles:true}));
      if(mode==='pan')scroll.scrollTo({left:i%2?4800:2400,behavior:"instant"});
      if(mode==='zoom')plane.dispatchEvent(new WheelEvent('wheel',{deltaY:i<30?12:-12,ctrlKey:true,cancelable:true,bubbles:true,clientX:640,clientY:400}));
      const now=await wait();
      if(mode==='pan'&&!plane.querySelector('path[d*="9879 92"]'))throw Error("Crossing curve lost at "+i);
      if(mode==='drag'&&i>8){
        const source=plane.querySelector('[data-card="0"]');
        const edge=plane.querySelector('path[d*="9879 92"]');
        const x=source.offsetLeft+new DOMMatrix(source.style.transform).m41+105;
        if(!edge||Math.abs(Number(edge.getAttribute('d').slice(1).split(' ')[0])-x)>0.01)throw Error('Detached edge');
      }
      times.push(now-last);last=now;
      counts.push(plane.querySelectorAll('[data-card]').length);
    }
    return [times,Math.max(...counts),Math.max(...widths)-Math.min(...widths)];
  }
 }""")
 p.locator('[data-card="0"]').hover()
 p.mouse.down()
 for mode in ['drag','pan','zoom']:
    times,count,zoom=p.evaluate('m=>track94(m)',mode)
    print(mode, 'p95',round(sorted(times)[math.ceil(len(times)*.95)-1],1),'ms, DOM cards',count,flush=True)
    assert 0<count<300
    if mode=='zoom':assert zoom>10
    if mode=='pan':assert p.locator('.b70-scroll').evaluate('e=>e.scrollLeft')>4000
    if mode=='drag':
       p.mouse.up()
       assert p.locator('[data-card="0"]').evaluate('e=>e.offsetLeft')!=24
       p.wait_for_timeout(500)
    else:
       p.wait_for_timeout(200)
       assert p.locator('[data-card="39"]').count()==0
       assert p.locator('.b70-plane path[d*="9879 92"]').count()
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 assert not errors,errors
 b.close()
