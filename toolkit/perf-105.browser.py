"""Measure frame intervals for the 0.94 workload. Assert focus and edge continuity."""
import json
from pathlib import Path
import math
import statistics
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_text()
output = Path(sys.argv[2])
output.mkdir(parents=True, exist_ok=True)
anchor = html.index('root.inert=false;', html.index('root.className="boards70"'))
html = html[:anchor] + '''
window.seed105=()=>{
  board.cards=Array.from({length:2000},(_,i)=>({
    id:String(i),title:"Aufgabe "+(i+1),body:"Ergebnis präsentieren",lane:i%3,color:i%5,
    x:24+i%40*250,y:28+Math.floor(i/40)*168,parent:i%40?String(i-1):""
  }));
  board.cards[39].parent="0";
  picked="0";render();
};
''' + html[anchor:]

track = """async mode=>{
  const plane=document.querySelector('.b70-plane'),scroll=plane.parentElement;
  const times=[],counts=[],wait=()=>new Promise(requestAnimationFrame);
  const target=document.activeElement, start=plane.getBoundingClientRect().width;
  let last=await wait(),minimum=start;
  for(let i=0;i<60;i++){
    const point=plane.getBoundingClientRect();
    minimum=Math.min(minimum,point.width);
    if(mode==='drag')plane.dispatchEvent(new PointerEvent("pointermove",{
       pointerId:1,isPrimary:true,clientX:point.left+100+i,clientY:point.top+90+i,bubbles:true}));
    if(mode==='pan')scroll.scrollTo({left:i%2?4800:2400,behavior:"instant"});
    if(mode==='zoom')plane.dispatchEvent(new WheelEvent('wheel',{
       deltaY:i<30?12:-12,ctrlKey:true,cancelable:true,bubbles:true,clientX:640,clientY:400}));
    const now=await wait();
    times.push(+(now-last).toFixed(2));last=now;
    counts.push(plane.querySelectorAll('[data-card]').length);
    if(target!==document.activeElement||target.dataset.card!=="0")
      throw Error("Lost focused card in "+mode);
    if(!plane.querySelector('path[d*="9879 92"]'))
      throw Error("Lost cross-viewport connection in "+mode);
  }
  return {times,mounted:Math.max(...counts),start,minimum,end:plane.getBoundingClientRect().width};
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport=dict(width=1280,height=800))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    origin = 'https://boards.test/'
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')
            if r.request.url==origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin+'#app=boards')
    p.locator('.b70-plane').wait_for(timeout=15000)
    p.evaluate('window.seed105()')
    p.wait_for_timeout(300)
    first = p.locator('[data-card="0"]')
    first.hover()
    p.mouse.down()
    result = {}
    for mode in ('drag','pan','zoom'):
        data = p.evaluate(track,mode)
        assert 0 < data['mounted'] < 300, data
        times = data['times']
        data.update(p95=sorted(times)[math.ceil(len(times)*.95)-1],median=statistics.median(times))
        data['within32ms'] = data['p95'] <= 32
        result[mode] = data
        print(mode, 'p95',data['p95'],'median',data['median'],'ms, DOM cards',data['mounted'],flush=True)
        if mode=='drag':
            p.mouse.up()
            assert first.evaluate('e=>e.offsetLeft')!=24
            p.wait_for_timeout(500)
        else:
            p.wait_for_timeout(400)
            assert p.locator('.b70-scroll').evaluate('e=>e.scrollLeft')>4000
            assert p.locator('[data-card="39"]').count()==0
            assert first.evaluate('e=>e===document.activeElement')
        if mode=='zoom':
            assert data['start']-data['minimum']>100
            assert abs(data['start']-data['end'])<2
    p.screenshot(path=output/'viewport.png')
    # The unselected keyboard target also needs to survive outside the viewport.
    target = p.locator('[data-card="20"]')
    target.focus()
    p.locator('.b70-scroll').evaluate('e=>e.scrollTo({left:0,top:3300,behavior:"instant"})')
    p.wait_for_timeout(450)
    assert target.evaluate('e=>e===document.activeElement')
    p.keyboard.press('ArrowRight')
    assert target.evaluate('e=>e===document.activeElement && e.offsetLeft===5036')
    p.keyboard.press('Enter')
    p.locator('[data-b="title"]').wait_for()
    assert p.locator('[data-b="parent"] option[value="21"]').count()==0
    assert p.locator('[data-b="parent"] option[value="19"]').count()==1
    assert not errors,errors
    (output/'frames.json').write_text(json.dumps(result,indent=2)+'\n')
    print('Keyboard target, drag, rapid reversal, crossing edge and parent picker passed.')
    browser.close()
