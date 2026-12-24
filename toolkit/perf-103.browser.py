"""100-layer end-to-end gesture comparison using real Chromium mouse events.
Usage: python perf-103.browser.py FILE.html /tmp/report [--compare]
--compare applies the patch to an unpatched FILE after testing the old UI
(with only the Motion cap lifted, otherwise a 100-layer comparison is impossible).
"""
import argparse
import json
import math
import runpy
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

HOOK = '''window.perf103={
  seed(design){
    this.design=design;
    const doc=design?{...Re.document,width:1920,height:1200}:null, [w,h]=design?[doc.width,doc.height]:Cs.wide;
    const layers=Array.from({length:100},(_,i)=>{
      const x=Math.round(w*(i===99?.4:(i%10+1)/12)),
            y=Math.round(h*(i===99?.4:(1+Math.floor(i/10))/12)),
            width=Math.round(w*(i===99?.2:.065)),height=Math.round(h*(i===99?.2:.065)),
            rotation=i%3*3, fill=["#844dd2","#f52b83","#188d91","#f4a54d"][(i+Math.floor(i/10))%4];
      return design?Qm({...qT(doc,doc.standard,"rectangle"),id:"layer-"+i,x,y,width,height,rotation,fill})
        :{id:crypto.randomUUID(),type:"rectangle",name:"Ebene "+i,w:width,h:height,color:fill,
          transform:{x:x+width/2,y:y+height/2,angle:rotation}};
    });
    if(design)ec({...doc,layers},["layer-99"]);
    else{
      Ue.project=N2({format:"wide",layers});Ue.time=0;Ue.extraSelected=[];Ue.selectedId=qt().layers[99].id;
      kA();DC(true);
    }
    return [w,h];
  },
  state(){
    if(this.design){
      const {x,y,width,height}=Re.document.layers[99];
      return [x,y,width,height];
    }
    const {transform:{x,y},w,h}=qt().layers[99];
    return [x,y,w,h];
  },
  async png(){
    if(this.design)return eH(Re.document,{embedFonts:false,watermark:false});
    const canvas=document.createElement("canvas");
    vp(canvas,qt(),0,{watermark:false});
    return new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  },
  async output(){
    const t0=performance.now(),blob=await this.png(),t1=performance.now(),
          image=await createImageBitmap(blob),t2=performance.now();
    const [width,height]=[image.width,image.height];image.close();
    const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
    const count=this.design?
      new DOMParser().parseFromString(B2(Re.document,{embedFonts:false}),"image/svg+xml").querySelectorAll('rect').length
      :aH(VT(qt())).layers.length;
    return {width,height,count,exportMs:t1-t0,decodeMs:t2-t1,
            hash:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("")};
  },
  mixedScene(){
    if(this.design){
      const base=Re.document, layers=base.layers.slice();
      layers[99]=Qm({...layers[99],type:"text",text:"Studio für Gestaltung und Typografie",size:55,rotation:13});
      ec({...base,layers},["layer-99"]);
      return Jz(Oae(Re.document)).layers.length;
    }
    const layers=qt().layers.slice();
    layers[99]={...layers[99],effect:"shadow",type:"ellipse",transform:{...layers[99].transform,angle:13}};
    layers[0]={...layers[0],transform:{...layers[0].transform,x:0},style:"outline",stroke:3};
    Ue.project=N2({...qt(),layers});kA();
    return aH(VT(qt())).layers.length;
  },
  live(){
    if(this.design){
      const entry=ss?.next?.[0];
      if(!entry)return false;
      const layer={...entry.layer,...entry.values}, live=ti.querySelector('[data-layer="layer-99"]');
      const target=$z(layer,true);
      return live.isEqualNode(target)&&ti.querySelector(".design-selection").getAttribute("transform")===zT(layer);
    }
    const ink=Ye("pasteboard-ink");
    const pixels=new Uint32Array(ink.getContext("2d").getImageData(0,0,ink.width,ink.height).data.buffer);
    return za?.proposals?.size===1 && pixels.some(Boolean);
  },
  start(){
    this.times=[];
    let last;
    const tick=t=>{if(last)this.times.push(t-last);last=t;this.handle=requestAnimationFrame(tick)};
    this.handle=requestAnimationFrame(tick);
  },
  stop(){cancelAnimationFrame(this.handle);return this.times}
};'''


def exercise(browser, html, folder, app, name, mixed=False):
    design = app == 'design'
    url = 'https://tools.kulinna.art/toolkit/studio/'
    anchor = 'function Cnn(t){if(!Re'
    assert html.count(anchor) == 1
    if not mixed:
        html = html.replace(anchor, HOOK + anchor)
    p = browser.new_page(viewport=dict(width=1440, height=920))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*', lambda r: r.fulfill(body=html,content_type='text/html;charset=utf-8')
            if r.request.url == url else r.abort())
    p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    p.set_default_timeout(10000)
    p.goto(url+'#app='+app+'&editor=1')
    try:
        p.wait_for_selector('#design-artboard' if design else '#motion-canvas')
        size = p.evaluate('design=>perf103.seed(design)', design)
        p.wait_for_timeout(650)
        assert not errors, errors
        if design:
            assert p.locator('#design-artboard [data-layer]').count()==100
        stats = {}
        for gesture in (() if mixed else ('move', 'resize')):
            selector = ('#design-artboard [data-layer=layer-99]' if design else '#motion-selection-frame')
            if gesture == 'resize':
                selector = '[data-'+app+'-corner=se]'
            box = p.locator(selector).bounding_box()
            x,y = box['x']+box['width']/2, box['y']+box['height']/2
            old = p.evaluate('perf103.state()')
            p.mouse.move(x,y)
            p.mouse.down()
            # Normalize travel to artboard coordinates. UI chrome can shift by a
            # CSS pixel after focus, changing the fit zoom in the next gesture.
            canvas=p.locator('#design-artboard' if design else '#motion-canvas').bounding_box()
            sx,sy=canvas['width']/size[0],canvas['height']/size[1]
            p.evaluate('perf103.start()')
            for i in range(65):
                p.mouse.move(x+sx*2.5*i, y+sy*math.sin(i*.12)*54)
            times = sorted(p.evaluate('perf103.stop()'))
            p.mouse.up()
            assert len(times) >= 20, times
            changed = p.evaluate('perf103.state()')
            assert changed[0 if gesture=='move' else 2]!=old[0 if gesture=='move' else 2], (box, old, changed, errors)
            stats[gesture] = dict(frames=len(times),p50=round(statistics.median(times),2),
                                  p95=round(times[math.ceil(.95*len(times))-1],2),scale=[sx,sy],state=changed)
            print(name,app,gesture,stats[gesture],flush=True)
            p.screenshot(path=folder/f'{name}-{app}-{gesture}.png')
            if design:
                p.keyboard.press('Control+z')
            else:
                p.locator('#motion-undo').click()
            p.wait_for_function('old=>JSON.stringify(perf103.state())===JSON.stringify(old)',arg=old)
            p.wait_for_timeout(300)
        runs = [p.evaluate('perf103.output()') for _ in range(3)]
        assert all([r['width'],r['height']]==size and r['count']>=100 for r in runs),runs
        out = runs[0]
        for field in ('exportMs','decodeMs'):
            out[field] = round(statistics.median(r[field] for r in runs),2)
        stats['output'] = out
        if not mixed:
            print(name,app,out,flush=True)
        # Use a fresh editor for the synthetic cancellation fixture. Replacing
        # the project behind the active undo stack leaves stale references.
        if not mixed:
            assert not errors,errors
            stats['mixedSceneAndCancel']=exercise(browser,html,folder,app,name,True)['mixedSceneAndCancel']
            return stats
        # Exercise pointer cancellation on a rotated text object or a
        # shadowed ellipse, with another object across the artboard boundary.
        assert p.evaluate('perf103.mixedScene()') == 100
        p.wait_for_timeout(300)
        old = p.evaluate('perf103.state()')
        target = p.locator('[data-'+app+'-corner=se]')
        grip = target.bounding_box()
        x,y = grip['x']+grip['width']/2, grip['y']+grip['height']/2
        p.evaluate("""document.addEventListener("pointerdown",e=>window.drag103=e.pointerId,{capture:true,once:true})""")
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(x-35, y+15,steps=4)
        p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))")
        assert p.evaluate("perf103.live()")
        p.screenshot(path=folder/f'{name}-{app}-mixed.png')
        p.evaluate("""() => {
          const root=document.querySelector('#'+(perf103.design?'design-artboard':'motion-canvas'));
          root.dispatchEvent(new PointerEvent('pointercancel',{pointerId:drag103,bubbles:true}));
        }""")
        p.mouse.up()
        assert p.evaluate("perf103.state()")==old
        stats['mixedSceneAndCancel'] = True
        assert not errors,errors
        return stats
    except Exception:
        print(errors,flush=True)
        p.screenshot(path=folder/f'{name}-{app}-error.png')
        raise
    finally:
        p.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file',type=Path)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--compare',action='store_true')
    args = parser.parse_args()
    args.folder.mkdir(exist_ok=True,parents=True)
    source = args.file.read_text()
    versions = {}
    if args.compare:
        versions['baseline-cap100'] = source.replace('wp=40,Cg=160,Mae=500','wp=100,Cg=160,Mae=500')
        source = runpy.run_path(str(Path(__file__).with_name('patch-v103-perf.py')))['apply']('',source)[1]
    versions['current'] = source
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
        report = {'browser':browser.version}
        for name,html in versions.items():
            report[name] = {app:exercise(browser,html,args.folder,app,name) for app in ['design','motion']}
        (args.folder/'report.json').write_text(json.dumps(report,indent=2))
        if args.compare:
            for app in ['design','motion']:
                a,b = report['baseline-cap100'][app], report['current'][app]
                assert a['output']['hash']==b['output']['hash'],(a,b)
                for key in ['move','resize']:
                    assert all(abs(x-y)<=0.01 for x,y in zip(a[key]['state'],b[key]['state'])),(a,b)
        browser.close()
