"""One local synthetic deck for transport pause, audience alignment and reduced-motion preview."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
hook='setupPresets86();'
assert source.count(hook)==1
source=source.replace(hook,hook+'''
window.sample112=()=>en(()=>{
  const slide=yt(),base=slide.objects.find(o=>L3(o)&&o.text&&!o.placeholder);
  slide.motion={...slide.motion,transition:"none",shader:"none"};
  slide.objects=Array.from({length:10},(_,i)=>({...base,id:"obj-"+i,
    text:String(i+1),x:(i%10)*115,y:140,w:100,h:90,size:20,
    entrance:kb({preset:"rise",start:i?"with":"click",duration:8000,order:i,delay:0})}));
  const next=ZTe(slide);next.motion={...next.motion,transition:"push",duration:1500};
  ze.slides.splice(Jr+1,0,next);
  La=slide.objects[0].id;
});
window.read112=()=>[document.querySelector("#slides-present-stage"),window.audience112].map(stage=>
  [...stage.querySelectorAll(".slide-content")].flatMap(item=>item.getAnimations().map(anim=>[anim.currentTime,anim.playState])));
''')
source=source.replace('function Je(Ae){Ae.window.closed||l||','function Je(Ae){window.audience112=Ae.stage;Ae.window.closed||l||')
source=source.replace('function prepare(slide){\n    const visible=mqe(slide);','function prepare(slide){\n    window.prepared112=slide.id;const visible=mqe(slide);')
source=source.replace('    return warm.plan;', '    window.reused112=true;return warm.plan;')
source=source.replace('function ult(){if(qu?.close(),pm)', 'window.motionTime112=()=>Ue.time;function ult(){if(qu?.close(),pm)')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={"width":1440,"height":920},reduced_motion="no-preference")
    p.set_default_timeout(30000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=45000)
    try:
        p.evaluate('window.atExample("slides")')
        p.locator("#slides-tab-motion").click()
        p.evaluate("sample112()")
        p.locator("#slides-tab-show").click()
        p.locator("#slides-show-audience").check()
        with p.expect_popup() as popup:
            p.locator("#slides-present").click()
        popup.value.wait_for_selector(".slide-object",state="attached")
        p.wait_for_function("()=>!!window.prepared112")
        print('warm',p.evaluate('prepared112'))
        stage=p.locator('#slides-present-stage')
        stage.evaluate('s=>s.click()')
        p.wait_for_timeout(200)
        print('initial',p.evaluate('read112()'))
        p.keyboard.press("p")
        paused=p.evaluate('read112()')
        print('paused',paused)
        assert all(len(group)==10 and all(a[1]=="paused" for a in group) for group in paused),paused
        p.wait_for_timeout(220)
        stage.evaluate('s=>s.click()')
        assert p.evaluate('read112()')==paused
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
        p.locator('#slides-present-pause112').click()
        p.wait_for_timeout(240)
        resumed=p.evaluate("read112()")
        print('resumed',resumed)
        assert all(len(group)==10 and all(a[1]=="running" and a[0]>b[0]+100 for a,b in zip(group,previous)) for group,previous in zip(resumed,paused))
        assert all(max(a[0] for a in group)-min(a[0] for a in group)<35 for group in resumed)
        stage.evaluate('s=>s.click()')
        p.wait_for_function("()=>window.reused112")
        p.keyboard.press('Escape')
        p.locator('#slides-show-audience').uncheck()
        p.locator('#slides-show-reduced112').check()
        p.locator('#slides-present').click()
        stage.evaluate('s=>s.click()')
        assert stage.evaluate('s=>s.getAnimations({subtree:true}).filter(a=>a.playState==="running"&&a.effect.getTiming().duration>1).length')==0
        p.keyboard.press('Escape')
        p.evaluate('window.atExample("motion")')
        p.locator('#motion-reduced112').check()
        p.locator('#motion-rewind').click()
        p.locator('#motion-play').click()
        p.wait_for_timeout(300)
        assert p.evaluate("motionTime112()")==0
        p.wait_for_function("()=>motionTime112()>=980")
        p.locator('#motion-play').click()
        time=p.evaluate("motionTime112()")
        p.wait_for_timeout(120)
        assert p.evaluate("motionTime112()")==time
        assert not errors,errors
        print("Shared pause, reduced previews, next slide preparation passed")
    finally:
        if errors:print("JS",errors)
        browser.close()
