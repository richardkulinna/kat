"""Offline regression for local rehearsal with the bundled studio."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

src=Path(sys.argv[1]).read_text()
anchor="function wct({goHome:t,view,restore}){"
assert src.count(anchor)==1
src=src.replace(anchor,r"""
window.rehearsalQA={
  slides(){
    en(()=>{
      const slide=yt(),base=slide.objects.find(o=>L3(o)&&o.text&&!o.placeholder);
      slide.motion={...slide.motion,transition:"none",shader:"none"};
      slide.objects=Array.from({length:2},(_,i)=>({...base,id:"obj-"+i,
        text:"Gruppe "+(i+1),x:55,y:100+i*150,w:300,h:90,size:28,
        entrance:kb({preset:"rise",start:"click",duration:450,order:i,delay:0})}));
      La=slide.objects[0].id;
      ze.slides[1].hidden=false;
    });
  },
  deck(){return tae(JSON.stringify(q6(ze))).route112},
  async motion(){
    await toolkitKeepTourDraft({area:"motion",file:await toolkitTourFile({area:"motion",value:"Studio"})},false);
    Mo(p=>{
      p.layers=N2({duration:3200,layers:[{id:"rehearsal",type:"text",text:"Studio",w:280,h:100,
        transform:{x:240,y:210},keyframes:[{time:1000,ease:"linear",value:{x:980}}]}]}).layers;
      p.duration=3200;
    });
  },
  saved(){return aH(VT(qt())).take112??null},
};
"""+anchor)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1450,"height":850})
    page.set_default_timeout(30000)
    expect.set_options(timeout=18000)
    errors=[]
    page.on("pageerror",lambda e: (errors.append(str(e)),print(str(e))))
    site="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda route:route.fulfill(body=src,content_type="text/html; charset=utf-8")
               if route.request.url==site else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site)
    page.evaluate('window.atExample("slides")')
    page.evaluate("rehearsalQA.slides()")
    page.locator("#slides-tab-record").click()
    page.locator("#slides-record-from-start").click()
    timings=page.evaluate("""async()=>{
      const el=id=>document.getElementById("slides-present-"+id);
      const wait=t=>new Promise(r=>setTimeout(r,t));
      const first=performance.now();
      el("stage").click();
      await wait(180);
      const pause=performance.now();
      el("pause112").click();
      await wait(300);
      el("pause112").click();
      const elapsed=performance.now()-pause;
      await wait(200);
      const second=performance.now();
      el("stage").click();
      await wait(120);
      el("next").click();
      await wait(100);
      el("back").click();
      await wait(80);
      el("exit").click();
      return second-first-elapsed;
    }""")
    page.wait_for_function("rehearsalQA.deck()?.length===3")
    route=page.evaluate("rehearsalQA.deck()")
    assert route[0]["id"]==route[2]["id"]!=route[1]["id"],route
    cues=route[0]["cues"]
    assert len(cues)==2 and abs(cues[1]["at"]-cues[0]["at"]-timings)<120,(route,timings)
    page.evaluate("""()=>{
      window.cues112=[];window.route112=[];
      const show=document.querySelector("#slides-presentation");
      show.addEventListener("kulinna:presenter-cue",()=>cues112.push(performance.now()));
      show.addEventListener("kulinna:presenter-render",e=>{if(route112.at(-1)!==e.detail.index)route112.push(e.detail.index)});
    }""")
    page.locator("#slides-record-last112").click()
    expect(page.locator("#slides-presentation")).to_be_hidden()
    events,order=page.evaluate("[cues112,route112]")
    print("Present",route,events,order)
    assert order==[0,1,0] and len(events)==2,(order,events)
    page.locator("#slides-record-clear").click()
    assert len(page.evaluate("rehearsalQA.deck()"))==1
    page.evaluate('rehearsalQA.motion()')
    page.locator("#motion-tab-project").click()
    page.locator("#motion-rehearse112").click()
    dialog=page.locator("#rehearsal112")
    dialog.locator("[data-record]").click()
    dialog.locator("[data-preview]").click()
    dialog.locator("[data-pause]").click()
    page.wait_for_timeout(200)
    expect(dialog.locator("[data-next]")).to_be_disabled()
    dialog.locator("[data-pause]").click()
    dialog.locator("[data-next]").click()
    page.wait_for_timeout(200)
    dialog.locator("[data-stop]").click()
    take=page.evaluate("rehearsalQA.saved()")
    print("Motion",take)
    assert [round(c["end"],5) for c in take["cues"]]==[1000,3200],take
    assert 0<take["cues"][0]["at"]<take["cues"][1]["at"]<take["duration"]
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2]+".png")
    dialog.locator("[data-play]").click()
    expect(dialog.locator("[data-record]")).to_be_visible()
    dialog.locator("[data-record]").click()
    dialog.locator("[data-next]").click()
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    assert page.evaluate("rehearsalQA.saved()")==take
    page.locator("#motion-rehearse112").click()
    dialog.locator("[data-delete]").click()
    assert page.evaluate("rehearsalQA.saved()") is None
    dialog.locator("[data-close]").click()
    page.locator("#motion-undo").click()
    assert page.evaluate("rehearsalQA.saved()")==take
    assert not errors,errors
    browser.close()
    print("Present and Motion rehearsals, persistence, pause, replay, cancel and undo passed")
