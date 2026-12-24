"""python present-104.browser.py kulinna-toolkit.html OUTPUT_DIR. No network or user documents."""
from pathlib import Path
import sys, math, json
from playwright.sync_api import sync_playwright
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
html=Path(sys.argv[1]).read_text()
anchor="setupPresets86();"
assert html.count(anchor)==1
html=html.replace(anchor,anchor+"""
window.transfer104={
  create:()=>EE.get('slides').copy("copy"),paste:p=>EE.get('motion').paste(p),
  snapshot:()=>({duration:qt().duration,layers:qt().layers.length,times:qt().layers.at(-1)?.keyframes.map(k=>k.time)})
};
window.fixture90=()=>en(()=>{
  const slide=yt(),base=slide.objects.find(o=>L3(o)&&o.text&&!o.placeholder);
  slide.motion={...slide.motion,transition:"none",shader:"none"};
  slide.objects=Array.from({length:50},(_,i)=>({...base,id:"obj-"+i,
    text:String(i+1),x:(i%10)*115,y:Math.floor(i/10)*110,w:100,h:90,size:20,
    entrance:kb({preset:"rise",start:i%10?"with":"click",duration:900,order:i,delay:0})}));
  La=slide.objects[0].id;
});
window.clock104=()=>[cue104.elapsed,cue104.running,cue104.rate,...cue104.effects.map(a=>a.currentTime)];
window.fixture104=()=>{
  const text=document.createElement("div");
  text.innerHTML='<span style="display:block;margin-left:100px">Erste Zeile</span><span>Zweite Zeile</span>';
  text.style.cssText="position:fixed;left:100px;top:100px;width:500px;height:120px";
  document.body.append(text);
  const rect=text.getBoundingClientRect(),bounds=present85TextBounds(text,rect);
  text.remove();
  if(Math.abs(bounds.left-rect.left-100)>1)throw Error("Text position");
  const slide=yt();
  const objects=slide.objects.slice(0,3).map((obj,i)=>({...obj,entrance:kb({preset:"fade",duration:500,order:i,delay:i*100,start:["click","with","after"][i]})}));
  const plan=pw({...slide,objects,motion:{transition:"fade",duration:300}});
  const starts=plan.tracks.map(t=>t.onset104);
  const keys=plan.tracks.map(({object,onset104})=>qTe({transform:{x:1,y:1,angle:0}}, {...object.entrance,at:onset104},5000).keyframes[1].time);
  return [starts,keys];
};
window.data90=()=>[Jr,yt().objects[0].entrance.duration,yt().objects.length];
""")
html=html.replace("function Je(Ae){Ae.window.closed||l||","function Je(Ae){window.audience90=Ae.stage;Ae.window.closed||l||")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1366,"height":800},reduced_motion="no-preference")
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.set_default_timeout(30000)
    site="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda route:route.fulfill(body=html,content_type="text/html; charset=utf-8") if route.request.url.startswith(site) else route.abort())
    page.add_init_script('if (window===top) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site)
    page.evaluate('window.atExample("slides")')
    page.locator("#slides-tab-motion").click()
    page.evaluate("fixture90()")
    assert page.evaluate('fixture104()')==[[300,400,1100]]*2
    page.locator('#slow104').click()
    page.wait_for_function('clock104()[0]>25')
    page.locator('#group90').click()
    paused=page.evaluate("clock104()")
    assert paused[0]>0 and paused[1:3]==[False,.25] and all(abs(x-paused[0])<.01 for x in paused[3:]),paused
    page.wait_for_timeout(120)
    assert page.evaluate("clock104()")==paused
    page.locator('#slides-timeline-time').evaluate('(input)=>{input.value=330;input.dispatchEvent(new Event("input"))}')
    page.locator('#slow104').click()
    assert page.evaluate("clock104()")[:3]==[330,False,1]
    page.screenshot(path=out/'pause.png')
    page.locator('#group90').click()
    page.wait_for_function('clock104()[0]>350')
    page.locator('#slides-timeline-edit').click()
    assert page.evaluate("data90()")[1:]==[900,50]
    page.locator("#slides-tab-show").click()
    page.evaluate('document.querySelector("#slides-show-audience").checked=true')
    with page.expect_popup() as popup:
        page.locator("#slides-present").click()
    popup.value.wait_for_selector(".slide-object",state="attached")
    page.wait_for_timeout(400)
    result=page.evaluate("""async()=>{
      const stage=document.querySelector("#slides-present-stage"),audience=window.audience90;
      const times=[];
      for(let i=0;i<5;i++){
        const targets=[stage,audience].map(n=>n.querySelector('[data-id="obj-'+(10*i)+'"] .slide-content'));
        const start=performance.now();
        stage.click();
        const dispatched=performance.now()-start;
        const frame=await Promise.all(targets.map(el=>new Promise((resolve,reject)=>{
          const win=el.ownerDocument.defaultView;
          function check(){
            const animation=el.getAnimations()[0];
            if(animation?.currentTime>0 && Number(win.getComputedStyle(el).opacity)>0)return resolve(performance.now()-start);
            if(performance.now()-start>2000)return reject(Error("No frame"));
            win.requestAnimationFrame(check);
          }
          win.requestAnimationFrame(check);
        })));
        times.push([dispatched,...frame].map(t=>+t.toFixed(1)));
      }
      return times;
    }""")
    print("Click handler / stage / audience, ms to first nonzero frame",result)
    assert not errors,errors
    assert page.evaluate("""() => ['obj-0','obj-10'].every(id=>document.querySelector('#slides-present-stage [data-id="'+id+'"] .slide-content').getAnimations().some(a=>a.currentTime>0 && a.playState==='running'))""")
    p95=[sorted(row[i] for row in result)[math.ceil(.95*len(result))-1] for i in range(3)]
    payload={"samples":result,"p95":dict(zip(["handler","stage","audience"],p95)),"within50ms":max(p95[1:])<=50}
    print(payload)
    (out/'frames.json').write_text(json.dumps(payload,indent=2))
    # A fresh document keeps the clipboard test independent from the audience window.
    popup.value.close()
    page.goto(site)
    page.evaluate('window.atExample("slides")')
    page.locator("#slides-tab-motion").click()
    page.evaluate("fixture90()")
    page.evaluate("""() => {
      window.packet104=transfer104.create();
      if(packet104.items.length!==1)throw Error('Missing fixture');
      window.atExample("motion");
    }""")
    page.wait_for_selector('#motion-canvas')
    result=page.evaluate("""async()=>{
      const initial=transfer104.snapshot();
      const onset=initial.duration+300;
      packet104.items[0].timing.at=onset;
      await transfer104.paste(packet104);
      const after=transfer104.snapshot();
      packet104.items[0].timing.at=61000;
      let error='';
      try{await transfer104.paste(packet104)}catch(e){error=e.message}
      if(!error.includes('60 Sekunden')||after.layers!==transfer104.snapshot().layers)throw Error('Limit');
      return {initial,after,onset}
    }""")
    print(result)
    assert result['after']['layers']==result['initial']['layers']+1
    assert result['after']['duration']==result['onset']+900
    assert abs(result['after']['times'][1]-result['onset'])<34
    page.locator('#motion-undo').click()
    assert page.evaluate('transfer104.snapshot()')==result['initial']
    print("Transfer, 60s limit and undo passed")
    assert not errors,errors
    browser.close()
