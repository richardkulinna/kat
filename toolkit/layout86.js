// One pair of rulers follows the active viewport. Keep it outside document exports and undo history.
const layout86=(()=>{
 const defs={
   writer:["#writer-scroll",".writer-paper"],
   motion:["#motion-viewport","#motion-canvas"],
   data:["#data-scroll","#data-sheet"],
   pdf:["#pdf-viewer",".pdf-sheet-frame"],
   invoice:[".invoice-editorial-paper-scroll",".invoice-editorial-paper"],
   text:["#text-workspace .cm-scroller",".cm-content"],
   references:[".refs-records"],
   boards:[".b70-scroll",".b70-plane"],
   notes:[".nt-body textarea"],flow:['.kt-flow73 [name="text"]']
 };
 const key="toolkit.rulers86";
 let prefs={};
 try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const step=id=>Math.min(240,Math.max(4,Number(prefs[id]?.size)||20));
 const enabled=(id,e)=>!!prefs[id]?.snap&&!e.altKey;
 const snap=(id,n,e)=>enabled(id,e)?Math.round(n/step(id))*step(id):n;
 const zoom=id=>id==="pdf"?Number(document.getElementById("pdf-zoom")?.value)||1:
   id==="data"?Oh/100||1:1;
 const editable=["writer","motion","boards","data","pdf"];
 const style=document.createElement("style");
 style.textContent=`
 #writer-ruler{visibility:hidden}
 #data-scroll,.refs-records,#text-workspace .cm-scroller,.kt-notes70 .nt-body textarea,.kt-flow73 textarea[name=text]{
   margin-block-start:14px!important;margin-inline-start:14px!important;
 }
 #layout86{position:fixed;z-index:11;pointer-events:none;overflow:hidden;isolation:isolate;color:CanvasText}
 #layout86 canvas{position:absolute;background:color-mix(in srgb,Canvas 92%,CanvasText 8%);display:block}
 #layout86 .corner86{position:absolute;inset:0 auto auto 0;pointer-events:auto;background:Canvas;color:var(--toolkit-solid-accent,CanvasText);width:18px;height:18px;min-height:0;min-width:0;padding:0;line-height:1;font-size:15px;cursor:pointer}
 #layout86 .lines86{position:absolute;opacity:.24;background-image:linear-gradient(to right,currentColor 1px,transparent 1px),linear-gradient(to bottom,currentColor 1px,transparent 1px)}
 #grid86{border:1px solid #8886;border-radius:16px;padding:20px;max-width:90vw;background:Canvas;color:CanvasText}
 #grid86 label{display:flex;align-items:center;gap:8px;margin-block:14px}
 #grid86 button{padding:8px 16px}
 @media print{#layout86,#grid86{display:none!important}}
 `;
 document.head.append(style);
 const root=document.createElement("div");
 root.id="layout86";
 root.hidden=true;
 root.innerHTML='<div class="lines86"></div><canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas><button type="button" class="corner86" aria-label="Raster einstellen" title="Raster einstellen" data-toolkit-no-icon>⊞</button>';
 const [lines,x,y,corner]=root.children;
 const dialog=document.createElement("dialog");
 dialog.id="grid86";
 dialog.setAttribute("aria-label","Raster einstellen");
 dialog.innerHTML='<form method="dialog"><strong>Raster für diese App</strong><label>Abstand in px <input required type="number" min="4" max="240" name="size"></label><label><input type="checkbox" name="show">Raster anzeigen</label><label><input type="checkbox" name="snap">Am Raster einrasten</label><p>Mit Alt vorübergehend frei bewegen.</p><button value="save">Übernehmen</button> <button value="cancel" formnovalidate>Abbrechen</button></form>';
 document.body.append(root,dialog);
 let area,frame,selected,view,page,signature;
 const controls=dialog.querySelector("form").elements;
 corner.onclick=()=>{
  selected=area;
  controls.namedItem("size").value=step(area);
  for(const name of ["show","snap"])controls.namedItem(name).checked=!!prefs[area]?.[name];
  dialog.returnValue="";dialog.showModal();
 };
 dialog.addEventListener("close",()=>{
   if(dialog.returnValue!=="save")return;
   prefs[selected]={size:controls.namedItem("size").valueAsNumber,show:controls.namedItem("show").checked,snap:controls.namedItem("snap").checked};
   try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
   queue();
 });
 function draw(canvas,w,offset,z,vertical,color){
   const ratio=Math.min(3,devicePixelRatio||1),h=14;
   canvas.style.width=(vertical?h:w)+"px";canvas.style.height=(vertical?w:h)+"px";
   canvas.width=(vertical?h:w)*ratio;canvas.height=(vertical?w:h)*ratio;
   const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);
   if(vertical){ctx.translate(h,0);ctx.rotate(Math.PI/2)}
   ctx.fillStyle=color;ctx.font="10px system-ui";
   const unit=[1,2,5,10,20,50,100,200,500,1000,2000,5000].find(u=>u*z>=48)||10000;
   const gap=unit*z/5;
   for(let i=Math.ceil(-offset/gap);i*gap+offset<w;i++){
    const at=Math.round(offset+i*gap),major=i%5===0;
    ctx.fillRect(at,vertical?0:h-(major?8:4),1,major?8:4);
    if(major)ctx.fillText(String(i*unit/5),at+3,vertical?12:10);
   }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(paint)};
 const resize=new ResizeObserver(queue);
 function paint(){
   frame=0;
   const hub=document.querySelector("#kt-hub70[open]");
   area=hub?.dataset.area||document.body.dataset.activeWorkspace;
   const def=defs[area],v=def&&(hub||document).querySelector(def[0]);
   const hide=()=>{root.hidden=true;signature=null;};
   if(!v||(!hub&&document.body.hasAttribute("data-overview"))||v.closest("[hidden],[inert]"))return hide();
   const screenBox=v.getBoundingClientRect();
   const scale=toolkitInterfaceScale();
   const relative=box=>({left:box.left/scale,top:box.top/scale,width:box.width/scale,height:box.height/scale});
   const r=relative(screenBox);
   if(r.width<60||r.height<60)return hide();
   let p=def[1]?v.querySelector(def[1]):v;
   if(area==="pdf"||area==="invoice"){
     const center=document.elementFromPoint(screenBox.left+screenBox.width*.5,screenBox.top+screenBox.height*.5)?.closest(def[1]);
     p=center&&v.contains(center)?center:p;
   }
   if(!p)return hide();
   if(view!==v||page!==p){
     resize.disconnect();resize.observe(v);resize.observe(p);
     view=v;page=p;
   }
   const b=relative(p.getBoundingClientRect());
   let z=area==="motion"?b.width/p.width:area==="invoice"?b.width/595.28:area==="writer"||area==="boards"?b.width/p.offsetWidth:zoom(area);
   if(!Number.isFinite(z)||z<=0)z=1;
   const outer=["data","text","references","notes","flow"].includes(area)?14:0;
   const left=r.left-outer,top=r.top-outer,w=r.width+outer,h=r.height+outer;
   const dx=b.left-left-(v===p?v.scrollLeft:0),dy=b.top-top-(v===p?v.scrollTop:0);
   const color=getComputedStyle(v).color;
   const sig=[area,left,top,w,h,dx,dy,z,b.width,b.height,color,step(area),prefs[area]?.show,devicePixelRatio].join();
   if(sig===signature)return;
   signature=sig;
   if(root.parentNode!==(hub||document.body))(hub||document.body).append(root);
   root.hidden=false;
   Object.assign(root.style,{left:left+"px",top:top+"px",width:w+"px",height:h+"px"});
   corner.hidden=!editable.includes(area);
   lines.hidden=!prefs[area]?.show;
   if(!lines.hidden)Object.assign(lines.style,{left:dx+"px",top:dy+"px",width:b.width+"px",height:b.height+"px",backgroundSize:step(area)*z+"px "+step(area)*z+"px"});
   draw(x,w,dx,z,false,color);draw(y,h,dy,z,true,color);
 }
 new MutationObserver(queue).observe(document.body,{attributes:true,attributeFilter:["data-active-workspace","data-overview","class"]});
 new MutationObserver(queue).observe(document.body,{childList:true});
 document.addEventListener("scroll",queue,{capture:true,passive:true});
 for(const type of ["click","change","transitionend","toggle"])document.addEventListener(type,queue,true);
 window.addEventListener("resize",queue);
 queue();
 return {snap,enabled,zoom};
})();
