"""Exercise the editor rulers with real pointer events, plus serialization and snap checks."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_bytes()
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
if out:out.mkdir(parents=True,exist_ok=True)
anchor=b'const toolkitWebsiteOpenedSamples = new Set();'
assert source.count(anchor)==1
source=source.replace(anchor,b'''window.ruler101test={
  open:id=>id==="boards"?toolkitHub70.open(id):atExample(id),
  seed(id){
    if(id==="slides"){
      const obj={...yt().objects[0],x:172,y:132,w:178,h:132,id:"box101",locked:false,type:"rectangle",rotation:0,group:null};
      en(()=>{yt().objects=[obj]});
      $O(obj.id);
      return obj.x;
    }
    const doc=Re.document;
    const rect=Qm({...qT(doc,doc.standard,"rectangle"),id:"box101",x:172,y:132,width:178,height:132,rotation:0,fill:"#fc3577"});
    ec({...doc,layers:[rect]},[rect.id]);
    return rect.x;
  },
  getX(id){return id==="slides"?yt().objects[0].x:Re.document.layers[0].x},
  test(id,n){
    if(id==="slides"){
      const a=ze.design;
      return [a.xGuides.includes(n),D2(JSON.parse(JSON.stringify(a)),1200,mr()).xGuides.includes(n),
        UTe({x:n+3,y:0},{w:30,h:30},[],{...a,snapObjects:false},1200,mr()).x===n];
    }
    if(id==="design"){
      const d=Re.document,b={x:n+3,y:10,width:20,height:30,rotation:0};
      return [d.guides101.x.includes(n),Jz(Oae(d)).guides101.x.includes(n),
        Dst(b,{x:0,y:0},d,{tolerance:5}).changes.x===n];
    }
    return [!!layout86.manual101(id),layout86.guideSnap101(id,"x",n+1,0,{})===n,
      layout86.guideSnap101(id,"x",n+1,0,{altKey:true})===n+1]
  }
};'''+anchor)
url='https://tools.kulinna.art/toolkit/studio/'
views={
    "slides":"#slides-viewport","design":"#design-viewport","motion":"#motion-viewport",
    "writer":"#writer-scroll","pdf":"#pdf-viewer","data":"#data-scroll","boards":".b70-scroll"
}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    p=browser.new_page(viewport={"width":1366,"height":768}, reduced_motion="reduce")
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(6500)
    p.route("**/*",lambda r:r.fulfill(body=source,content_type="text/html;charset=utf-8") if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=60000)
    def photo(name):
        if out:p.screenshot(path=out/(name+".png"))
    def drag(x,y,u,v):
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(u,v,steps=6)
        p.mouse.up()
        p.wait_for_timeout(200)
    try:
        for app,viewport in views.items():
            p.evaluate('id=>ruler101test.open(id)',app)
            overlay=p.locator('#layout86[data-editor101="'+app+'"]')
            expect(overlay).to_be_visible(timeout=12000)
            p.wait_for_timeout(750)
            rect=overlay.bounding_box()
            clip=p.locator(viewport).first.bounding_box()
            expected=14 if app in ("boards","data") else 0
            assert all(abs(rect[u]+expected-clip[u])<1.5 for u in ("x","y")), (app,rect,clip)
            assert overlay.locator('canvas').evaluate_all("""canvases=>canvases.every(el=>{
               const s=getComputedStyle(el);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.borderTopWidth==='0px'
            })""")
            x=round(rect['x']+rect['width']*.52)
            y=round(rect['y']+rect['height']*.44)
            left,top=rect['x']+6,rect['y']+6
            p.mouse.move(x,y)
            p.wait_for_timeout(70)
            pointers=overlay.locator(".tracking101 i")
            expect(pointers.first).to_be_visible()
            assert abs(pointers.first.bounding_box()['x']-x)<=1
            assert abs(pointers.last.bounding_box()['y']-y)<=1
            drag(left,y-30,x,y)
            vx=overlay.locator('.guides101 i[data-axis=x]')
            expect(vx).to_have_count(1)
            spot=vx.bounding_box()['x']
            assert abs(spot-x)<2,(app,spot,x)
            value=int(vx.get_attribute("data-value"))
            assert all(p.evaluate('([a,n])=>ruler101test.test(a,n)',[app,value])),app
            drag(x-30,top,x,y)
            hy=overlay.locator('.guides101 i[data-axis=y]')
            expect(hy).to_have_count(1)
            assert abs(hy.bounding_box()['y']-y)<2
            p.mouse.move(x+55,y+25)
            p.wait_for_timeout(110)
            photo(app)
            if app in ("slides","design"):
                orig=p.evaluate("a=>ruler101test.seed(a)",app)
                p.wait_for_timeout(300)
                item=p.locator('#slides-stage [data-id="box101"]' if app=="slides" else '#design-artboard [data-layer=box101]')
                obj=item.bounding_box()
                spot=vx.bounding_box()['x']
                photo('seed-'+app)
                drag(obj['x']+obj['width']/2,obj['y']+obj['height']/2,spot+obj['width']/2-3,obj['y']+obj['height']/2)
                result=p.evaluate('a=>ruler101test.getX(a)',app)
                print(app,"expected",value,"actual",result,"old",orig,flush=True)
                photo("snapped-"+app)
                assert abs(result-value)<1,(app,result,value)
                p.click('#slides-zoom-in' if app=="slides" else '#design-zoom-in')
                p.wait_for_timeout(600)
                after=overlay.bounding_box()
                assert abs(after["x"]-rect["x"])<2 and abs(after["y"]-rect["y"])<2
                spot=vx.bounding_box()['x']
                assert abs(item.bounding_box()['x']-spot)<3
                photo("zoom-"+app)
            if app=="writer":
                p.evaluate("document.getElementById('writer-scroll').scrollTop+=80")
                p.wait_for_timeout(180)
                assert abs(overlay.bounding_box()['y']-rect['y'])<2
                assert abs(hy.bounding_box()['y']-y+80)<2
            p.mouse.click(spot,y+30,button='right')
            menu=p.locator('#ruler-actions101')
            expect(menu).to_be_visible()
            if app in ("design","slides"):photo(app+'-menu')
            menu.get_by_role('menuitem').click()
            expect(vx).to_have_count(0)
            expect(hy).to_have_count(1)
            assert not errors,errors
            print(app,"OK",flush=True)
    finally:
        if errors:print("ERRORS",errors)
        photo('last')
        browser.close()
