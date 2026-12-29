"""100 selected shapes, actual Design pointer handler, two frame budgets and PNG raster time."""
from pathlib import Path
import sys,json
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
k="function Kot(){toolkitWriter"
assert html.count(k)==1
html=html.replace(k,"""window.qa113=async corner=>{
  const tick=()=>new Promise(requestAnimationFrame);
  const layers=Array.from({length:100},(_,i)=>Qm({type:i%2?"rectangle":"ellipse",x:40+i%10*46,y:40+Math.floor(i/10)*46,width:32,height:32,visible:true,fill:"#f51d70",locked:false}));
  ec({...Re.document,width:760,height:760,layers,grid:false},layers.map(l=>l.id));
  await tick();await tick();
  const active=EC(),origin={x:480,y:480};
  if(active.length!==100)throw Error('Missing layers '+active.length);
  const anchor=tlt(active),matrix=ti.getScreenCTM();
  ss={id:113,layer:active[0],layers:active,anchor,origin,corner,session:Re};
  const frame=[],handler=[];
  let at=await tick();
  for(let i=0;i<36;i++){
    const p=new DOMPoint(500+i*2,500+i).matrixTransform(matrix),start=performance.now();
    Hst({pointerId:113,clientX:p.x,clientY:p.y});
    handler.push(performance.now()-start);
    const now=await tick();frame.push(now-at);at=now;
  }
  if(ss.next?.length!==100)throw Error('Selection changed');
  const moved=ss.next.map(({layer,values})=>({...layer,...values}));
  for(const layer of moved){
    const node=ti.querySelector('[data-layer="'+layer.id+'"]');
    if(!node)throw Error('Missing shape');
    const box=node.getBoundingClientRect(),at=new DOMPoint(layer.x,layer.y).matrixTransform(ti.getScreenCTM());
    if(Math.abs(box.left-at.x)>1||Math.abs(box.top-at.y)>1||Math.abs(box.width-layer.width*ti.getScreenCTM().a)>1)throw Error('Lost position '+layer.id);
  }
  ss=null;ec({...Re.document,layers:moved},[]);
  const quantile=a=>a.sort((x,y)=>x-y)[Math.ceil(.95*a.length)-1];
  const result={mode:corner||"drag",handler:quantile(handler),p95:quantile(frame)};
  if(corner){
    const start=performance.now(),url=URL.createObjectURL(new Blob([B2(Re.document)],{type:"image/svg+xml"}));
    try{
      const img=new Image();img.src=url;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=canvas.height=3040;
      canvas.getContext("2d").drawImage(img,0,0,3040,3040);
      const file=await new Promise(r=>canvas.toBlob(r,"image/png"));result.png=file.size;result.ms=performance.now()-start;
    }finally{URL.revokeObjectURL(url)}
  }
  return result;
};"""+k)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 p=b.new_page(viewport=dict(width=1366,height=850))
 p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 errors=[];p.on("pageerror",lambda e: errors.append(str(e)))
 p.goto(url,timeout=45000)
 p.evaluate("window.atExample('design')")
 p.wait_for_timeout(650)
 for i in range(int(sys.argv[2]) if len(sys.argv)>2 else 1):
  for mode in ['', 'se']:
   print(json.dumps(p.evaluate('qa113',mode)),flush=True)
 assert not errors,errors[:2]
 b.close()
