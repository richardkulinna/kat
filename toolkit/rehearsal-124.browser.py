"""Partial Present retake, real stage including pause/escape, repeated visits, unchanged surrounding cues and reopen."""
import sys,runpy
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if "function timeline124(" not in source:
    i=source.index('id="slides-record-play"')+3700
    source="".join(runpy.run_path(str(Path(__file__).with_name('patch-v124-rehearsal.py')))["apply"](source[:i],source[i:]))
if '--legacy' in sys.argv:
    s=Path(__file__).with_name('rehearsal-112.browser.py').read_text().replace('src=Path(sys.argv[1]).read_text()','src=source')
    sys.argv=sys.argv[:2]+[str(out/'legacy')]
    exec(s);sys.exit()
anchor="function wct({goHome:t,view,restore}){"
assert source.count(anchor)==1
source=source.replace(anchor,r'''
window.qa124={
seed(){
 en(()=>{
   const slide=yt(),base=slide.objects.find(o=>L3(o)&&o.text&&!o.placeholder);
   const other=ze.slides[1];other.hidden=false;
   for(const [j,s] of [slide,other].entries()){
     s.motion={...s.motion,transition:"none",shader:"none"};
     s.objects=["Forschung","Beobachtung","Auswertung"].map((name,i)=>({...base,id:"obj-"+j+"-"+i,
       text:name,x:55,y:100+i*150,w:430,h:90,size:28,
       entrance:kb({preset:"rise",start:"click",duration:450,order:i,delay:0})}));
     s.rehearsal=eae({duration:3200,cues:[{id:s.objects[0].id,at:50},{id:s.objects[1].id,at:230},{id:s.objects[2].id,at:1450}]});
   }
   La=slide.objects[0].id;
   ze.route112=[{id:slide.id,...slide.rehearsal},{id:other.id,...other.rehearsal},{id:slide.id,...slide.rehearsal}];
 });
 const presenter=Fp("presentation");window.log124=[];
 presenter.addEventListener("kulinna:presenter-render",e=>log124.push(["slide",e.detail.index]));
 presenter.addEventListener("kulinna:presenter-cue",e=>log124.push(["cue",e.detail.id]));
},
route:()=>ze.route112,
shortened(){
 en(()=>{
   const slide=ze.slides[0];
   slide.objects.forEach(o=>{o.entrance=kb({...o.entrance,duration:1500})});
   const cue=(i,at,undo=false)=>({id:slide.objects[i].id,at,undo});
   slide.rehearsal=eae({duration:2000,cues:[cue(1,350),cue(1,450,true),cue(0,480),cue(1,820),cue(2,1970)]});
   ze.route112=[{id:slide.id,...slide.rehearsal}];
 });
},
takes:()=>ze.slides.slice(0,2).map(s=>s.rehearsal),
roundtrip:()=>tae(JSON.stringify(q6(ze))).route112,
undo:()=>xV(d0,h0),redo:()=>xV(h0,d0),
reopen:()=>Ls.slides.openFile(new File([JSON.stringify(q6(ze))],"Probe.kpresent",{type:"application/json"})),
};
'''+anchor,1)
url="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1420,'height':940},reduced_motion="reduce")
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html; charset=utf-8') if r.request.url.split("#")[0]==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on('pageerror',lambda e:(errors.append(str(e)),print('error',str(e),flush=True)))
    p.set_default_timeout(20000)
    p.goto(url,timeout=90000)
    p.evaluate('window.atExample("slides")')
    p.evaluate('qa124.seed()')
    p.locator('#slides-tab-record').click()
    trigger=p.locator('#slides-record-segment124')
    d=p.locator('#segment124')
    stage=p.locator("#slides-present-stage")
    show=p.locator("#slides-presentation")
    play=d.locator('[data-preview]')
    record=d.locator('[data-record]')
    apply=d.locator('[data-apply]')
    route=lambda:p.evaluate("qa124.route()")
    orig=route()
    print('original',orig,flush=True)
    def mark(a,b):
        for pos,field in [(a,"from"),(b,"to")]:
            radio=d.locator(f'input[name={field}124][value="{pos}"]')
            radio.focus();radio.press("Space")
            assert radio.is_checked()
    trigger.click()
    d.wait_for()
    mark(1,1)
    assert d.locator('.overlap124:visible').count()==6
    p.screenshot(path=out/'timeline.png')
    play.click()
    show.wait_for(state="hidden")
    d.wait_for()
    print("play",p.evaluate("log124"),flush=True)
    assert route()==orig and p.evaluate("log124.filter(c=>c[0]==='cue').map(c=>c[1])")==["obj-0-1"]
    mark(1,3)
    record.click()
    stage.wait_for()
    p.keyboard.press("ArrowRight")
    p.keyboard.press("Escape")
    d.wait_for()
    assert route()==orig and not apply.is_visible()
    mark(1,1)
    record.click()
    stage.wait_for()
    p.keyboard.press("p")
    p.wait_for_timeout(175)
    p.keyboard.press("ArrowRight")
    assert show.is_visible()
    p.keyboard.press("p")
    p.wait_for_timeout(510)
    p.keyboard.press("ArrowRight")
    d.wait_for()
    assert route()==orig
    print(d.locator('[role=status]').inner_text(),flush=True)
    expect(apply).to_be_enabled()
    before=d.locator('[data-event124="1"] .lane124 i').evaluate('e=>parseFloat(e.style.left)')
    assert before>15 and d.locator('[data-event124="0"] .overlap124').count()==0
    p.screenshot(path=out/'review.png')
    apply.click()
    d.wait_for(state="hidden")
    first=route()
    assert abs(first[0]["cues"][1]["at"]/32-before)<.001
    assert first[1:]==orig[1:] and first[0]['cues'][0]==orig[0]['cues'][0] and first[0]['cues'][2]==orig[0]['cues'][2]
    assert first[0]['cues'][1]['at']!=orig[0]['cues'][1]['at'] and first[0]['duration']==orig[0]['duration']
    assert p.evaluate('qa124.takes()')[0]['cues']==orig[2]['cues']
    assert p.evaluate("qa124.roundtrip()")==first
    trigger.click()
    mark(3,5)
    record.click()
    stage.wait_for()
    p.evaluate('document.querySelector("#slides-present-stage").click()')
    p.wait_for_function('document.querySelector("#slides-present-stage").dataset.slideIndex==="1"')
    p.keyboard.press("ArrowRight")
    p.wait_for_timeout(125)
    p.keyboard.press("ArrowRight")
    d.wait_for()
    expect(apply).to_be_enabled()
    apply.click()
    final=route()
    print("final",final,flush=True)
    assert final[2]==orig[2] and final[0]['cues']==first[0]['cues'] and final[0]['duration']!=orig[0]['duration']
    assert final[1]['cues'][2]==orig[1]['cues'][2] and final[1]['duration']==orig[1]['duration']
    assert p.evaluate("qa124.roundtrip()")==final
    p.evaluate("qa124.undo()")
    assert route()==first
    p.evaluate("qa124.redo()")
    assert route()==final
    trigger.click()
    mark(4,4)
    record.click()
    stage.wait_for()
    p.wait_for_timeout(final[1]['cues'][1]['at']+120)
    p.keyboard.press("ArrowRight")
    d.wait_for()
    expect(apply).to_be_disabled()
    d.locator("[data-discard]").click()
    p.set_viewport_size({"width":320,"height":680})
    p.wait_for_timeout(200)
    p.screenshot(path=out/"narrow.png")
    assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    p.keyboard.press("Escape")
    assert route()==final and not errors,errors
    p.evaluate("qa124.reopen()")
    assert route()==final and not errors,errors
    p.set_viewport_size({"width":1420,"height":940})
    p.evaluate("qa124.shortened()")
    if not trigger.is_visible():p.locator("#slides-tab-record").click()
    trigger.click()
    d.wait_for()
    bars=d.locator(".lane124 i").evaluate_all('nodes=>nodes.map(i=>[parseFloat(i.style.width),i.hasAttribute("data-overlap")])')
    assert bars[0]==[5,False] and bars[1]==[0,False],bars
    assert bars[3]==[59,True] and bars[4]==[1.5,True],bars
    p.screenshot(path=out/"undo.png")
    assert not errors,errors
    browser.close()
    print("OK")
