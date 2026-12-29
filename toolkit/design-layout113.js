// The overlay belongs to the gesture, not the document or any exported SVG.
// All coordinates are artboard pixels. Labels keep a fixed size on screen.
function dimensions113(root,box,snaps,board,zoom,gesture,enabled) {
  if(!enabled || !(snaps?.x || snaps?.y || board.gridSnap)){
    gesture.ruler113?.remove();
    return;
  }
  if(!gesture.ruler113){
    const group=gesture.ruler113=yr("g",{"aria-hidden":"true","pointer-events":"none",class:"design-gaps113"});
    for(let i=0;i<2;i++){
      group.append(yr("path",{stroke:"#d50067","vector-effect":"non-scaling-stroke",fill:"none"}),
        yr("text",{"text-anchor":"middle","paint-order":"stroke",stroke:"white","stroke-linejoin":"round",
          fill:"#a0004f","font-family":"system-ui, sans-serif","font-weight":650}));
    }
  }
  const group=gesture.ruler113;
  if(group.parentNode!==root)root.append(group);
  let index=0;
  for(const key of ["x","y"]){
    const horizontal=key==="x", cross=horizontal?"y":"x";
    const extent=horizontal?board.width:board.height, span=snaps?.[cross]?.span;
    const [start,,end]=box[key];
    let a,b;
    if(span&&span[2]<start)[a,b]=[span[2],start];
    else if(span&&span[0]>end)[a,b]=[end,span[0]];
    else if(board.gridSnap||snaps?.[key]){
      [a,b]=Math.abs(start)<Math.abs(extent-end)?[0,start]:[end,extent];
    }
    const path=group.children[index++],label=group.children[index++];
    if(a==null || Math.abs(b-a)<.01){
      path.setAttribute("visibility","hidden"); label.setAttribute("visibility","hidden"); continue;
    }
    const at=snaps?.[cross]?.at??box[cross][1], tick=4/zoom;
    const point=(along,across)=>horizontal?along+" "+across:across+" "+along;
    const d="M"+point(a,at)+"L"+point(b,at)+"M"+point(a,at-tick)+"L"+point(a,at+tick)+
      "M"+point(b,at-tick)+"L"+point(b,at+tick);
    path.removeAttribute("visibility");label.removeAttribute("visibility");
    path.setAttribute("d",d);
    const x=horizontal?(a+b)/2:at+(at<board.width/2?34:-34)/zoom;
    const y=horizontal?at+(at*zoom<22?18:-7)/zoom:(a+b)/2+4/zoom;
    const inset=Math.min(36/zoom,board.width/2);
    label.setAttribute("x",Math.max(inset,Math.min(board.width-inset,x)));
    label.setAttribute("y",Math.max(14/zoom,Math.min(board.height-5/zoom,y)));
    label.setAttribute("font-size",12/zoom);
    label.setAttribute("stroke-width",3/zoom);
    const text=String(Math.round(Math.abs(b-a)*100)/100).replace(".",",")+" px";
    if(label.textContent!==text)label.textContent=text;
  }
}

// Measure exactly the text spans used by the exporter, including the caption
// line breaks. One detached build, then a single font/layout pass for all layers.
async function clipped113(page){
  const layers=projectPrint103(page).layers.filter(l=>l.type==="text"&&l.visible&&l.opacity!==0&&l.text?.trim());
  if(!layers.length)return [];
  const svg=yr("svg",{width:page.width,height:page.height,"aria-hidden":"true"});
  svg.style.cssText="visibility:hidden;pointer-events:none;position:fixed;inset:0;overflow:hidden";
  const entries=layers.map(layer=>{
    const text=j3t(layer);
    svg.append(text);
    return {layer,text};
  });
  document.body.append(svg);
  try{
    svg.getBoundingClientRect();
    await document.fonts.ready;
    return entries.filter(({layer:l,text})=>{
      const cx=l.x+l.width/2,cy=l.y+l.height/2;
      const matrix=new DOMMatrix().translate(cx,cy).rotate(l.rotation||0).translate(-cx,-cy);
      for(const row of text.children){
        if(!row.textContent.trim())continue;
        const {x,y,width,height}=row.getBBox();
        for(const px of [x,x+width])for(const py of [y,y+height]){
          const p=matrix.transformPoint({x:px,y:py});
          if(p.x<-.5||p.x>page.width+.5||p.y<-.5||p.y>page.height+.5)return true;
        }
      }
      return false;
    }).map(({layer})=>layer);
  }finally{svg.remove()}
}

async function checkText113(page){
  const issues=await clipped113(page);
  if(!issues.length)return true;
  const labels=issues.slice(0,5).map(layer=>{
    const title=layer.title?.trim().slice(0,30)||"Ebene "+(page.layers.indexOf(layer)+1);
    const excerpt=layer.text.trim().replace(/\s+/gu," ");
    return {message:title+" · „"+excerpt.slice(0,42)+(excerpt.length>42?"…":"")+"“"};
  });
  if(issues.length>5)labels.push({message:"Weitere betroffene Ebenen: "+(issues.length-5)});
  return Boolean(await Kt("Text außerhalb der Ausgabe",[
    {message:"Diese Texte liegen ganz oder teilweise außerhalb des Bildausschnitts. Verschiebe sie oder passe die Schriftgröße an."},
    ...labels
  ],"Trotzdem exportieren"));
}
