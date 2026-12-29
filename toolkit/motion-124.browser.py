"""Measure DOM mutations and verify that Motion playback equals the export renderer."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
hook="function wct({goHome:t,view,restore}){"
assert html.count(hook)==1
src=html.replace(hook,r"""
window.inspect124=async()=>{
  await toolkitKeepTourDraft({area:"motion",file:await toolkitTourFile({area:"motion",value:"Studio"})},false);
  const scene=qt(), text=scene.layers.find(l=>l.type==="text");
  const baseline=JSON.stringify(scene);
  Qk(text);
  const root=Ye("tracks");
  const observe=new MutationObserver(()=>{});
  observe.observe(root,{attributes:true,attributeFilter:["aria-pressed"],subtree:true});
  const probe=new MutationObserver(()=>{});
  probe.observe(Ye('transform-status'),{childList:true});
  const start=performance.now();
  ult();
  for(let i=1;i<=30;i++) Lf(gp(i*33.3,scene));
  const price=performance.now()-start;
  const count=observe.takeRecords().length,changes=probe.takeRecords().length;
  observe.disconnect();probe.disconnect();
  const raw=Ye("canvas"),control=document.createElement("canvas");
  const same=()=>{
    vp(control,scene,Ue.time,{invalidate:invalidateMotion95});
    return raw.toDataURL()===control.toDataURL();
  };
  let equal=same();
  for(const ms of [0,33,270,500,1180,2000,scene.duration]){
    Lf(gp(ms,scene));
    if(!same())equal=false;
  }
  Lf(1000);
  const hidden=Ye('selection-frame').hidden;
  ult();
  const restored=!Ye('selection-frame').hidden;
  return {count,changes,ms:+price.toFixed(2),equal,hidden,restored,unchanged:baseline===JSON.stringify(scene),keys:root.querySelectorAll(".motion-key").length};
};"""+hook)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1420,height=930))
 url="https://tools.kulinna.art/toolkit/studio/"
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(url,timeout=90000)
 report=p.evaluate("inspect124()")
 print(report,flush=True)
 p.screenshot(path=sys.argv[2])
 assert all(report[k] for k in ('equal','hidden','restored','unchanged')) and not errors,errors
 if 'motionPaint124' in html: assert report['changes']<12 and report['count']<30
 b.close()
