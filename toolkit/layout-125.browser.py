"""Drag/resize p95, real high-resolution PNG and active cancellation plus fit/clip checks."""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright,expect


path,out=Path(sys.argv[1]),Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
html=path.read_text()
modern='function transform125(' in html
# Share the pre-existing 100-layer scenario but time the actual PNG command
# separately. Give startup and newly rendered panes a chance to settle.
fixture=Path(__file__).with_name("speed-113.browser.py").read_text().split('html=html.replace(k,"""')[1].split('  if(corner){')[0]
fixture=fixture.replace('await tick();await tick();','await tick();await tick();await new Promise(r=>setTimeout(r,1400));')
fixture+=r"""
  return result;
};
window.render125=async cancel=>{
  const ctrl=new AbortController();
  const scene=Re.document;
  const output={...scene,width:3040,height:3040};
  const started=performance.now();
  let stopped=0,fired=false,path="none";
  const request=type=>{
    if(path!=="none")return;
    path=type;
    if(cancel)setTimeout(()=>{fired=true;stopped=performance.now();ctrl.abort()},5);
  };
  const old=HTMLCanvasElement.prototype.toBlob;
  const post=Worker.prototype.postMessage;
  HTMLCanvasElement.prototype.toBlob=function(...args){request("canvas");return old.apply(this,args)};
  Worker.prototype.postMessage=function(...args){if(args[0] instanceof ImageBitmap)request("worker");return post.apply(this,args)};
  try{
    const blob=await eH(output,{focalPage113:scene,signal:ctrl.signal});
    const ms=performance.now()-started;
    if(!cancel)ri(blob,"Große Ausgabe","png","image/png");
    return {path,ms,bytes:blob.size,cancelled:false,msAfterAbort:fired?performance.now()-stopped:null};
  }catch(err){
    if(err.name!=="AbortError"||!fired)throw err;
    return {path,msAfterAbort:performance.now()-stopped,cancelled:true};
  }finally{HTMLCanvasElement.prototype.toBlob=old;Worker.prototype.postMessage=post}
};
window.clips125=(fix=false)=>{
  ec({...Re.document,width:760,height:480,layers:[
    Qm({type:"rectangle",x:0,y:0,width:760,height:480,fill:"#262339",title:"Hintergrund"}),
    Qm({type:"text",x:48,y:100,width:550,height:100,font:"Arial",size:58,bold:true,fill:"#faf5e8",title:"Titel",text:"Sommerfest"}),
    Qm({type:"text",x:fix?48:492,y:205,width:450,height:110,font:"Arial",size:35,fill:"#ffaac6",title:"Veranstaltungsort",text:"Stadtpark am Ufer"}),
    Qm({type:"text",x:700,y:455,width:90,height:95,font:"Arial",size:32,visible:false,text:"versteckt"}),
  ]},[]);
};
window.art125=()=>{
  const canvas=document.createElement("canvas");
  canvas.width=120;canvas.height=120;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#199e72";ctx.fillRect(0,0,120,120);
  ec({...Re.document,width:760,height:480,background:"#192638",transparent:false,layers:[
    Qm({type:"image",src:canvas.toDataURL(),x:320,y:180,width:120,height:120,title:"Bild"}),
    Qm({type:"rectangle",x:80,y:180,width:120,height:120,fill:"#ff106e",title:"A"}),
    Qm({type:"rectangle",x:560,y:180,width:120,height:120,fill:"#ff106e",title:"B"}),
    Qm({type:"rectangle",x:950,y:180,width:120,height:120,fill:"#ff106e",title:"Außen"})
  ]},[]);
};
window.saved125=()=>Jz(Oae(Re.document)).focal113;
"""
hook='function Kot(){toolkitWriter'
assert html.count(hook)==1
html=html.replace(hook,fixture+hook)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto(url,timeout=60000)
    p.evaluate("window.atExample('design')")
    p.wait_for_timeout(650)
    results={}
    for mode in ['', 'se']:
        stats=p.evaluate('qa113',mode)
        results[stats['mode']]=stats
        print(stats,flush=True)
    with p.expect_download(timeout=30000) as download:
        results['png']=p.evaluate('render125(false)')
    print(results['png'],flush=True)
    picture=Image.open(download.value.path())
    assert picture.size==(3040,3040)
    picture.load()
    results['cancel']=p.evaluate('render125(true)')
    print(results['cancel'],flush=True)
    (out/'times.json').write_text(json.dumps(results))
    if modern:
        assert results['cancel']['cancelled']
        p.evaluate('clips125()')
        expect(p.locator("[data-clip125]")).to_have_count(1,timeout=12000)
        expect(p.locator("[data-clip125]")).to_have_accessible_name("Veranstaltungsort · Text abgeschnitten")
        p.screenshot(path=out/'clip.png')
        p.evaluate('clips125(true)')
        p.wait_for_timeout(420)
        expect(p.locator("[data-clip125]")).to_have_count(0)
        p.evaluate('art125()')
        p.locator('#design-tab-board').click()
        p.locator('#design-focal113-board').click()
        dlg=p.locator('#focal113')
        dlg.locator('[data-fit125] input').check()
        p.screenshot(path=out/'fit.png')
        for mode,w,h in [('wide',1920,1080),('portrait',1080,1920),('square',1080,1080)]:
            for ext in ['png','svg']:
                with p.expect_download() as download:
                    dlg.locator(f'[data-format={mode}] [data-export={ext}]').click()
                if ext=='svg':
                    root=ET.parse(download.value.path()).getroot()
                    assert root.get('viewBox')==f'0 0 {w} {h}'
                    assert root.find('.//{*}clipPath[@id="focal-board125"]') is not None
                    continue
                image=Image.open(download.value.path())
                assert image.size==(w,h)
                scale=min(w/760,h/480)
                for delta,color in [(0,'199e72'),(-240,'ff106e'),(240,'ff106e'),(-120,'192638'),(120,'192638')]:
                    pixel=image.getpixel((round(w/2+delta*scale),h//2))[:3]
                    assert pixel==tuple(bytes.fromhex(color)),(mode,delta,pixel)
        dlg.locator('[data-apply]').click()
        assert p.evaluate("saved125().fit125") is True
        print("Clipping, 3 PNG, 3 SVG, center, image spacing and saved setting passed")
    assert not errors,errors[:2]
    browser.close()
