"""50 objects, groups of ten. Measure dispatch, stage and audience independently."""
from pathlib import Path
import sys, math, json
from playwright.sync_api import sync_playwright
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
html=Path(sys.argv[1]).read_text()
anchor="setupPresets86();"
assert html.count(anchor)==1
html=html.replace(anchor,anchor+"""
window.fixture90=()=>en(()=>{
  const slide=yt(),base=slide.objects.find(o=>L3(o)&&o.text&&!o.placeholder);
  slide.motion={...slide.motion,transition:"none",shader:"none"};
  slide.objects=Array.from({length:50},(_,i)=>({...base,id:"obj-"+i,
    text:String(i+1),x:(i%10)*115,y:Math.floor(i/10)*110,w:100,h:90,size:20,
    entrance:kb({preset:"rise",start:i%10?"with":"click",duration:900,order:i,delay:0})}));
  La=slide.objects[0].id;
});
""")
html=html.replace("function Je(Ae){Ae.window.closed||l||","function Je(Ae){window.audience90=Ae.stage;Ae.window.closed||l||")
html=html.replace("function X(Ae){","window.reset112=()=>{for(const id of [...z.keys()].reverse())W(id,true)};function X(Ae){",1)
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
    page.locator("#slides-tab-show").click()
    page.evaluate('document.querySelector("#slides-show-audience").checked=true')
    with page.expect_popup() as popup:
        page.locator("#slides-present").click()
    popup.value.wait_for_selector(".slide-object",state="attached")
    page.wait_for_timeout(400)
    result=page.evaluate("""async()=>{
      const stage=document.querySelector("#slides-present-stage"),audience=window.audience90;
      const times=[];
      for(let round=0;round<4;round++){
        if(round>0){
          window.reset112();
          await new Promise(resolve=>setTimeout(resolve,300));
        }
      for(let i=0;i<5;i++){
        const targets=[stage,audience].map(n=>n.querySelector('[data-id="obj-'+(10*i)+'"] .slide-content'));
        const start=performance.now();
        stage.click();
        const dispatched=performance.now()-start;
        const frame=await Promise.all(targets.map(el=>new Promise((resolve,reject)=>{
          const win=el.ownerDocument.defaultView;
          function check(){
            const animation=el.getAnimations()[0];
            if((animation?.currentTime>0||(!animation&&performance.now()-start>=900)) && el.isConnected && !el.closest("[data-cue-hidden]") && Number(win.getComputedStyle(el).opacity)>0)return resolve(performance.now()-start);
            if(performance.now()-start>7500)return reject(Error("No frame "+round+" "+i+" "+el.className+" "+el.parentElement?.dataset.cueHidden+" "+(win===window)));
            win.requestAnimationFrame(check);
          }
          win.requestAnimationFrame(check);
        })));
        times.push([dispatched,...frame].map(t=>+t.toFixed(1)));
      }
      }
      return times;
    }""")

    assert not errors,errors
    assert len(result)==20
    print(json.dumps(dict(path=sys.argv[1],timings=result,p95=[sorted(xs)[18] for xs in zip(*result)])),flush=True)
    browser.close()
