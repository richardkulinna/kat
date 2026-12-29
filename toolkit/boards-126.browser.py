"""Measure frame intervals for drag, rapid pan and wheel zoom in a 2,000-card board."""
from pathlib import Path
import math,sys,json
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
modern='function crossing126(' in s
stats={}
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
window.scene126=()=>board.cards;
window.diagonal126=()=>{
 board.cards[2].x=0;board.cards[2].y=5000;board.cards[2].parent="";
 Object.assign(board.cards[3],{x:5000,y:0,parent:"2",doc:"d3",docTitle:"Entwurf",note:"n3",flow94:true});
 plane.scaleBoard105(1);
 ui.scroll.scrollTo({left:0,top:0,behavior:"instant"});
 render();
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
 p.locator('.b70-plane').wait_for(timeout=20000)
 p.evaluate('window.seed94()')
 p.wait_for_timeout(500)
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
    stats[mode]={'p95':round(sorted(times)[math.ceil(len(times)*.95)-1],1),'maxCards':count,'ms':times}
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
 p.screenshot(path=out/'viewport.png')
 (out/'times.json').write_text(json.dumps(stats))
 p.evaluate('diagonal126()')
 if modern:
    p.wait_for_timeout(400)
    assert p.locator('.b70-plane path[d$="5105 64"]').count()==0
 # Both endpoints invisible. The diagonal must cross the viewport.
 def jump(x,y):
    p.locator('.b70-scroll').evaluate('(node,point)=>node.scrollTo({...point,behavior:"instant"})',{'left':x,'top':y})
    p.wait_for_timeout(400)
 jump(2050,2260)
 p.wait_for_selector('.b70-plane path[d$="5105 64"]',state="attached")
 assert not p.locator('[data-card="2"],[data-card="3"]').count()
 p.screenshot(path=out/'crossing.png')
 jump(4600,0)
 linked=p.locator('[data-card="3"]')
 assert all(mark in linked.inner_text() for mark in ['Notes','Flow','Entwurf'])
 linked.press('Control+Space')
 assert linked.get_attribute('data-order114')=='1'
 linked.press("ArrowRight")
 assert p.evaluate("scene126()[3].x") == 5012
 p.keyboard.press("Control+z")
 assert p.evaluate("scene126()[3].x") == 5000
 p.locator('[data-card="19"]').focus()
 jump(0,0)
 assert p.evaluate('document.activeElement.dataset.card')=='19'
 p.locator('[data-card="0"]').press('Control+Space')
 jump(4600,0)
 assert linked.get_attribute('data-order114')=='2'
 assert p.evaluate("scene126()[3].doc==='d3'&&scene126()[3].parent==='2'&&scene126().length===2000")
 p.locator('.boards70 [data-b=view]').select_option('plan')
 assert p.locator('.b70-lane').count()==3
 assert p.locator('.b70-plane path').count()==0
 p.locator('.boards70 [data-b=view]').select_option('map')
 assert p.evaluate("scene126().length===2000")
 print("Crossing paths, links, Flow order, keyboard, focus and undo passed",flush=True)
 assert not errors,errors
 b.close()
