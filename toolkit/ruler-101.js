 // Ruler coordinates are unscaled CSS pixels. Only pointer input and output
 // are converted to and from the actual screen, once per frame.
 const session101=new Map();
 let frame101,drag101,cursor101,cursorFrame101,scope101,menuTarget101;
 const add101=(cls,tag="div")=>{
   const el=document.createElement(tag);
   el.className=cls;root.append(el);
   el.setAttribute("aria-hidden","true");
   return el;
 };
 const labelsX101=add101(""),labelsY101=add101("");
 const guides101=add101("guides101");
 const tracking101=add101("tracking101");
 const pointerX101=document.createElement("i"),pointerY101=document.createElement("i");
 tracking101.append(pointerX101,pointerY101);
 const ghost101=add101("ghost101"),badge101=add101("badge101","output");
 const menu101=document.createElement("div");
 menu101.id="ruler-actions101";
 menu101.popover="auto";
 menu101.setAttribute("role","menu");
 const remove101=document.createElement("button");
 remove101.type="button";remove101.setAttribute("role","menuitem");
 remove101.textContent="Hilfslinie löschen";
 menu101.append(remove101);document.body.append(menu101);
 const empty101={x:[],y:[]};
 function state101(id,p){
   if(id==="slides"){
     const d=ze.design;
     return {key:id+":"+zi,enabled:d.rulers,x:d.showGuides?d.xGuides:[],y:d.showGuides?d.yGuides:[]};
   }
   if(id==="design"){
     const d=Re.document;
     return {key:id+":"+Re.id+":"+d.artboardId,enabled:true,...(d.guides101||empty101)};
   }
   // A session guide must never follow the user into a different document.
   if(!scope101||scope101.area!==id||id==="boards"){
     const doc=id==="boards"?root.closest("#kt-hub70")?.querySelector('[data-b="list"]')?.value
        ||document.querySelector('#kt-hub70 [data-b="list"]')?.value
        :wh?.[id]?.documents().find(row=>row.active)?.id;
     scope101={area:id,key:id+":"+(doc||"")};
   }
   return {key:scope101.key,enabled:true,...(session101.get(scope101.key)||empty101)};
 }
 document.addEventListener("kulinna:documents",()=>{scope101=null;queue()});
 function manual101(id){
   const m=frame101?.model;
   return m&&area===id&&(m.x.length||m.y.length)?m:null;
 }
 // In Write, image coordinates are relative to the paragraph area, in
 // Data they are relative to the scrolled cell layer. Resolve these offsets
 // once at gesture start, before any style writes.
 function bounds101(id,box){
   if(!manual101(id))return;
   const f=frame101;
   return {x:(box.left/f.scale-f.left-f.x.origin)/f.x.scale,
     y:(box.top/f.scale-f.top-f.y.origin)/f.y.scale,
     width:box.width/f.scale/f.x.scale,height:box.height/f.scale/f.y.scale};
 }
 function guideSnap101(id,axis,value,extent,event,box,origin=0){
   const m=manual101(id);
   if(m&&!event.altKey){
     const tolerance=6/(frame101[axis].scale*frame101.scale);
     const visual=box?value-origin+box[axis]:value;
     if(box)extent=axis==="x"?box.width:box.height;
     let best=Infinity;
     for(const at of m[axis]){
       for(const off of [0,extent/2,extent]){
         const delta=at-visual-off;
         if(Math.abs(delta)<Math.abs(best))best=delta;
       }
     }
     if(Math.abs(best)<=tolerance)return value+best;
   }
   return snap(id,value,event);
 }
 function change101(key,axis,was,to){
   if(!frame101||frame101.model.key!==key||!page||root.hidden)return;
   const current=state101(area,page);
   if(current.key!==key)return;
   const before=area==="slides"?ze.design[axis+"Guides"]:current[axis];
   const values=before.filter(at=>at!==was);
   if(to!=null&&!values.includes(to)&&values.length<512)values.push(to);
   values.sort((a,b)=>a-b);
   if(before.join()===values.join())return;
   if(area==="slides"){
     const field=axis+"Guides";
     en(()=>{ze.design=D2({...ze.design,showGuides:true,[field]:values},1200,mr())});
   }else{
     const updated={x:current.x,y:current.y,[axis]:values};
     if(area==="design")ec({...Re.document,guides101:updated});
     else if(values.length||updated.x.length||updated.y.length){
       session101.set(key,updated);
       if(session101.size>256)session101.delete(session101.keys().next().value);
     }else session101.delete(key);
   }
   signature=null;
   queue();
 }
 function reset101(){
   endDrag101();frame101=undefined;tracking101.hidden=true;
   if(menu101.matches(":popover-open"))menu101.hidePopover();
 }
 function position101(model,left,top,w,h,dx,dy,z,zy,b,scale,native){
   if(frame101?.model.key!==model.key)reset101();
   frame101={model,left,top,w,h,scale,
     x:{origin:dx,scale:z,max:b.width/z},
     y:{origin:dy,scale:zy,max:b.height/zy}};
   root.dataset.editor101=area;
   x.hidden=y.hidden=!model.enabled;
   const cls=area==="slides"?"slide":"design";
   for(const [axis,node] of [["x",labelsX101],["y",labelsY101]]){
     node.className="axis101"+(native?" "+cls+"-ruler "+cls+"-ruler-"+axis:"");
     node.hidden=!native||!model.enabled;
   }
   const marks=document.createDocumentFragment();
   for(const axis of ["x","y"]){
     const a=frame101[axis];
     for(const at of model[axis]){
       const spot=a.origin+at*a.scale;
       if(spot<0||spot>(axis==="x"?w:h))continue;
       const item=document.createElement("i");
       item.dataset.axis=axis;item.dataset.value=String(at);
       item.style[axis==="x"?"left":"top"]=spot+"px";
       marks.append(item);
     }
   }
   guides101.replaceChildren(marks);
   showCursor101();
 }
 function point101(e){
   return {x:e.clientX/frame101.scale-frame101.left,y:e.clientY/frame101.scale-frame101.top};
 }
 function inside101(p){
   return p.x>=0&&p.x<=frame101.w&&p.y>=0&&p.y<=frame101.h;
 }
 function nearest101(p,which){
   if(!frame101||!inside101(p))return;
   let closest,dist=5/frame101.scale;
   for(const axis of (which?[which]:["x","y"])){
     const a=frame101[axis];
     for(const at of frame101.model[axis]){
       const gap=Math.abs(p[axis]-a.origin-at*a.scale);
       if(gap<=dist){dist=gap;closest={key:frame101.model.key,axis,at}}
     }
   }
   return closest;
 }
 function showCursor101(){
   if(!frame101||!cursor101||!frame101.model.enabled){tracking101.hidden=true;return}
   const p=point101(cursor101);
   if(!inside101(p)){tracking101.hidden=true;return}
   tracking101.hidden=false;
   pointerX101.style.transform="translateX("+Math.round(p.x)+"px)";
   pointerY101.style.transform="translateY("+Math.round(p.y)+"px)";
   if(drag101)preview101(p);
 }
 function preview101(p){
   const {axis}=drag101,vertical=axis==="x",g=frame101[axis];
   const at=Math.round((p[axis]-g.origin)/g.scale);
   const valid=inside101(p)&&p[axis]>=14&&at>=0&&at<=Math.round(g.max);
   drag101.to=valid?at:null;
   ghost101.hidden=badge101.hidden=!valid;
   if(!valid)return;
   ghost101.dataset.axis=axis;
   ghost101.style[vertical?"left":"top"]=(g.origin+at*g.scale)+"px";
   badge101.textContent=axis.toUpperCase()+" "+at;
   badge101.style.left=Math.max(2,Math.min(frame101.w-76,p.x+12))+"px";
   badge101.style.top=Math.max(2,Math.min(frame101.h-28,p.y+12))+"px";
 }
 function endDrag101(){
   const d=drag101;
   drag101=undefined;
   ghost101.hidden=badge101.hidden=true;
   if(d?.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);
 }
 function open101(hit,x,y){
   menuTarget101=hit;
   if(menu101.parentElement!==root.parentElement)root.parentElement.append(menu101);
   menu101.showPopover();
   const rect=menu101.getBoundingClientRect();
   const scale=toolkitInterfaceScale();
   menu101.style.left=Math.max(4,Math.min(innerWidth-rect.width-5,x))/scale+"px";
   menu101.style.top=Math.max(4,Math.min(innerHeight-rect.height-5,y))/scale+"px";
   remove101.focus({preventScroll:true});
 }
 remove101.onclick=()=>{
   menu101.hidePopover();
   const m=menuTarget101;
   if(m)change101(m.key,m.axis,m.at,null);
 };
 function onEditor101(e){
   if(!frame101||root.hidden||!view||menu101.matches(":popover-open"))return false;
   return root.contains(e.target)||view.contains(e.target);
 }
 window.addEventListener("contextmenu",e=>{
   if(!onEditor101(e))return;
   const hit=nearest101(point101(e));
   if(!hit)return;
   e.preventDefault();e.stopImmediatePropagation();
   open101(hit,e.clientX,e.clientY);
 },true);
 window.addEventListener("pointerdown",e=>{
   if(e.button===2&&onEditor101(e)&&nearest101(point101(e)))e.stopImmediatePropagation();
 },true);
 window.addEventListener("pointermove",e=>{
   if(!frame101||drag101&&drag101.id!==e.pointerId)return;
   cursor101={clientX:e.clientX,clientY:e.clientY};
   if(!cursorFrame101)cursorFrame101=requestAnimationFrame(()=>{
     cursorFrame101=0;showCursor101();
   });
 },{capture:true,passive:true});
 function leave101(){cursor101=undefined;tracking101.hidden=true;endDrag101()}
 window.addEventListener("blur",leave101);
 document.documentElement.addEventListener("pointerleave",()=>{if(!drag101)leave101()});
 window.addEventListener("keydown",e=>{
   if(drag101&&e.key==="Escape"){
     e.preventDefault();e.stopImmediatePropagation();endDrag101();
   }
 },true);
 for(const axis of [x,y]){
   axis.dataset.ruler101=axis===x?"top":"left";
   axis.title=axis===x?"Horizontale Hilfslinie herausziehen":"Vertikale Hilfslinie herausziehen";
   axis.onpointerdown=e=>{
     if(e.button!==0||!frame101||drag101)return;
     e.preventDefault();e.stopPropagation();
     const hit=nearest101(point101(e),axis===x?"x":"y");
     drag101={target:axis,id:e.pointerId,key:frame101.model.key,axis:hit?.axis||(axis===x?"y":"x"),was:hit?.at};
     axis.setPointerCapture(e.pointerId);
   };
   axis.onpointerup=e=>{
     if(drag101?.id!==e.pointerId)return;
     preview101(point101(e));
     const d=drag101;
     endDrag101();
     if(d.to!=null)change101(d.key,d.axis,d.was,d.to);
   };
   axis.onpointercancel=axis.onlostpointercapture=()=>{if(drag101?.target===axis)endDrag101()};
   axis.addEventListener("wheel",e=>{
     if(!view||e.ctrlKey||!e.cancelable)return;
     e.preventDefault();view.scrollBy({top:e.shiftKey?0:e.deltaY,left:e.deltaX+(e.shiftKey?e.deltaY:0),behavior:"instant"});
   },{passive:false});
 }
 reset101();
