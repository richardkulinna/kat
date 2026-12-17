"""python present-090.browser.py kulinna-toolkit.html. No network or user documents."""
from pathlib import Path
import sys, tempfile
from playwright.sync_api import sync_playwright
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
    rail=page.locator(".end90").first
    rail.scroll_into_view_if_needed()
    box=rail.bounding_box()
    x,y=box["x"]+7,box["y"]+9
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+18,y,steps=4)
    page.mouse.up()
    slide,duration,count=page.evaluate("data90()")
    assert duration>900 and count==50,(duration,count,errors)
    page.locator("#order90").click()
    assert page.evaluate("data90()")[1]==duration
    page.locator("#group90").click()
    assert page.evaluate('document.querySelectorAll(".slide-object[data-cue-hidden]").length')==40
    page.locator("#slides-timeline-edit").click()
    page.locator("#templates90").click()
    with tempfile.TemporaryDirectory() as temp:
        file=Path(temp)/"template.kpresent"
        with page.expect_download() as download:
            page.locator("#save90").click()
        download.value.save_as(file)
        page.locator("#templates90").click()
        page.locator("#file90").set_input_files(file)
        page.wait_for_function("(index)=>data90()[0]===index+1",arg=slide)
    assert page.evaluate("data90()")==[slide+1,duration,50]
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
    assert max(max(row) for row in result)<50,"50 ms budget missed"
    browser.close()
