"""Offline PPTX layout, selection, override protection, persistence and click timing."""
from pathlib import Path
from io import BytesIO
import base64,sys
from pptx import Presentation
from playwright.sync_api import sync_playwright
deck=Presentation()
for index in [8,1]:
    slide=deck.slides.add_slide(deck.slide_layouts[index])
    slide.shapes.title.text="Titel"
buf=BytesIO()
deck.save(buf)
html=Path(sys.argv[1]).read_text()
anchor="setupPresets86();"
assert html.count(anchor)==1
html=html.replace(anchor,anchor+"""
window.masterTest=async b=>{
  const imported=(await cV(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],"Test.pptx"))).deck;
  const roundtrip=tae(JSON.stringify(q6(imported)));
  const roles=roundtrip.masters131[0].slots.map(s=>s.role).sort();
  if(roles.join(",")!=="body,heading,image")throw Error("roles "+roles);
  if(pages131("0,1",2)!==null||pages131("1–3",2)!==null)throw Error("bad range");
  const layout=roundtrip.masters131[0];
  const base=Ss({type:"text",role:"heading",text:"A long title that spans more than one line"});
  const body=Ss({type:"text",role:"body",text:"B"});
  const photo=Ss({type:"image",placeholder:true});
  en(()=>{
    ze.aspect=roundtrip.aspect;ze.masters131=roundtrip.masters131;
    ze.slides[0].objects=[base,body,photo];
    ze.slides[1].objects=[Ss({type:"text",role:"heading",text:"Do not change",x:27})];
    Jr=0;La=base.id;
  });
  const result=applyMaster131(layout,pages131("1",ze.slides.length));
  if(result.changed!==3||ze.slides[1].objects[0].x!==27)throw Error("changed wrong slides");
  base.x=17;
  const persisted=tae(JSON.stringify(q6(ze)));
  if(!persisted.slides[0].objects[0].box131)throw Error("missing inherited positions");
  if(applyMaster131(layout,new Set([0])).protectedCount!==1||base.x!==17)throw Error("override");
  const objects=[base,body,photo].map((obj,i)=>({...obj,entrance:kb({preset:"fade",duration:500,order:i,delay:i*100,start:["click","with","after"][i]})}));
  const plan=pw({...yt(),objects,motion:{transition:"fade",duration:300}});
  const starts=plan.tracks.map(t=>t.onset104);
  if(starts.join(",")!=="300,400,1100")throw Error("timeline "+starts);
  window.masterState=()=>[body.x,base.x];
  return roles;
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    p=browser.new_page(viewport={"width":1440,"height":920})
    url="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=html,content_type="text/html; charset=utf-8") if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if (window===top) localStorage.setItem("kulinna-tour-v1","done")')
    p.on('pageerror',lambda e: print(e))
    p.goto(url)
    p.evaluate('window.atExample("slides")')
    p.locator('#slides-tab-design').click()
    print(p.evaluate('masterTest',base64.b64encode(buf.getvalue()).decode()))
    p.set_default_timeout(5000)
    p.locator('#slides-master131').click()
    p.locator('dialog[open] [name=slot]').select_option('edit')
    p.locator('dialog[open] button[type=submit]').click()
    p.locator('dialog[open] [name=index]').select_option(label="3 · Text")
    p.locator('dialog[open] button[type=submit]').click()
    p.locator('dialog[open] [name=x]').fill("20")
    p.locator('dialog[open] button[type=submit]').click()
    p.wait_for_timeout(350)
    assert p.evaluate('masterState()')==[20,17],p.evaluate('masterState()')
    browser.close()
