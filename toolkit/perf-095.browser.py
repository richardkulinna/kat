"""Measure Design pointer drag in a synthetic 100-layer canvas and verify SVG/undo."""
import sys
import math
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
hook='function Cnn(t){if(!Re'
assert s.count(hook)==1
s=s.replace(hook,'''window.test95={
 seed(){
 const doc=Re.document,w=doc.width/12,h=doc.height/12;
 const layers=Array.from({length:100},(_,i)=>Qm({...qT(doc,doc.standard,"rectangle"),id:"layer-"+i,
 x:Math.round((i%10+1)*w),y:Math.round((1+Math.floor(i/10))*h),width:Math.floor(w*.81),height:Math.floor(h*.8),
 rotation:i%3*3,fill:["#844dd2","#f52b83","#188d91","#f4a54d"][(i+Math.floor(i/10))%4]}));
 ec({...doc,layers},["layer-44"]);
 },
 get(){return Re.document.layers[44].x},
 svg(){let xml=new DOMParser().parseFromString(B2(Re.document,{embedFonts:false}),"image/svg+xml");return [xml.querySelectorAll("rect").length,xml.rootElement.getAttribute("width")==Re.document.width]}
};'''+hook)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1366,height=826),reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(body=s,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
 p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
 p.goto(url+'#app=design&editor=1')
 p.set_default_timeout(6000)
 p.wait_for_selector('#design-artboard')
 p.evaluate('test95.seed()')
 layer=p.locator('#design-artboard [data-layer=layer-44]')
 layer.wait_for()
 p.wait_for_timeout(550)
 assert p.locator('#design-artboard [data-layer]').count()==100
 box=layer.bounding_box()
 x,y=box['x']+box['width']/2,box['y']+box['height']/2
 old=p.evaluate('test95.get()')
 p.mouse.move(x,y)
 p.mouse.down()
 p.evaluate("""() => {
 window.deltas=[]; let last;
 requestAnimationFrame(function tick(t){if(last)deltas.push(t-last);last=t;if(!window.stop95)requestAnimationFrame(tick)})
 }""")
 for i in range(45):
  p.mouse.move(x+2*i,y+math.sin(i*.1)*30)
 p.mouse.up()
 d=sorted(p.evaluate('window.stop95=true;deltas'))
 print('frames',len(d),'p50',round(statistics.median(d),1),'p95',round(d[math.ceil(.95*len(d))-1],1))
 assert p.evaluate('test95.get()')!=old
 count,full=p.evaluate('test95.svg()')
 assert full and count>=100
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 p.keyboard.press('Control+z')
 p.wait_for_function(f'test95.get()=={old}')
 assert not errors,errors
 print('SVG + undo OK')
