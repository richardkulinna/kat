const anchors131=["Oben links","Oben","Oben rechts","Links","Mitte","Rechts","Unten links","Unten","Unten rechts"];
function validAnchor131(n){return /^[0-8]$/.test(String(n))?Number(n):4}
function anchorPosition131(n){n=validAnchor131(n);return (n%3)*50+"% "+Math.floor(n/3)*50+"%"}
function wireEffect131(form){
  const field=name=>form.elements.namedItem(name);
  form.addEventListener("input",event=>{
    const key=event.target.name,anchor=field("anchor131");
    form.querySelector("[data-jpeg131]").hidden=field("encode131").value!=="jpeg";
    field("quality131").disabled=field("encode131").value!=="jpeg";
    if(key==="x"||key==="y")anchor.value="";
    if(anchor.value!==""&&["anchor131","w","h"].includes(key)){
      const n=validAnchor131(anchor.value);
      field("x").value=Math.round((100-Number(field("w").value))*(n%3)/2);
      field("y").value=Math.round((100-Number(field("h").value))*Math.floor(n/3)/2);
    }
  });
}
function encode131(canvas,form){
  if(form.elements.namedItem("encode131").value!=="jpeg")return canvas.toDataURL("image/png");
  const ctx=canvas.getContext("2d");
  ctx.globalCompositeOperation="destination-over";
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",Number(form.elements.namedItem("quality131").value)/100);
}
let imagePick131;
function clearImages131(){
  if(imagePick131)for(const element of imagePick131.elements)element.removeAttribute("data-picked131");
  imagePick131=null;
}
function imageList131(editor,position){
  const {view,state}=editor;
  const elements=imagePick131?.editor===editor&&imagePick131.doc===state.doc&&imagePick131.elements.has(view.nodeDOM(position))
    ?imagePick131.elements:new Set([view.nodeDOM(position)]);
  return Array.from(elements,element=>{
    const item=toolkitWriterNodeAtElement(view,element,"image");
    if(!item||!element.isConnected)return null;
    const {node,position}=item;
    return {element,node,position,x:element.offsetLeft,y:element.offsetTop,w:element.offsetWidth,h:element.offsetHeight};
  }).filter(Boolean);
}
async function formatImages131(editor,position,reset=false){
  if(editor.isDestroyed||!editor.isEditable)return;
  const doc=editor.state.doc,items=imageList131(editor,position);
  if(!items.length)return;
  const choice=reset?null:await Kt(items.length===1?"Bild ausrichten":items.length+" Bilder bearbeiten",[
    {name:"anchor",label:"Anker im Rahmen",value:String(items[0].node.attrs.anchor131??4),options:anchors131.map((label,i)=>({label,value:String(i)}))},
    {name:"scale",label:"Größe in %",type:"number",min:5,max:500,value:100,required:true},
    {name:"fit",label:"Rahmen",options:toolkitTableSelectOptions([["keep","Beibehalten"],["contain","Einpassen"],["cover","Ausfüllen"]])},
    {name:"layer",label:"Textfluss",options:toolkitTableSelectOptions([["keep","Beibehalten"],["front","Vor den Text"],["behind","Hinter den Text"],["flow","Seitenformatierung folgen"]])}
  ]);
  if(!reset&&!choice||editor.isDestroyed||editor!==De?.editor||doc!==editor.state.doc)return;
  const tr=editor.state.tr;
  for(const {node,position,x,y,w,h} of items){
    const attrs={...node.attrs};
    if(reset||choice.layer==="flow")Object.assign(attrs,{wrap:"flow",imageX:0,imageY:0});
    else if(choice.layer!=="keep")Object.assign(attrs,{wrap:choice.layer,imageX:x,imageY:y});
    if(choice){
      const anchor=validAnchor131(choice.anchor),scale=Number(choice.scale)/100;
      attrs.anchor131=anchor;
      if(choice.fit!=="keep")attrs.imageFit=choice.fit;
      if(scale!==1){
        attrs.width=Math.max(10,Math.min(10000,Math.round(w*scale)));
        attrs.height=Math.max(10,Math.min(10000,Math.round(h*scale)));
        if(N7(attrs.wrap)){
          attrs.imageX=Math.round(x+(w-attrs.width)*(anchor%3)/2);
          attrs.imageY=Math.round(y+(h-attrs.height)*Math.floor(anchor/3)/2);
        }
      }
    }
    tr.setNodeMarkup(position,undefined,attrs);
  }
  clearImages131();editor.view.dispatch(tr);aA();
}
document.addEventListener("pointerdown",event=>{
  if(event.button!==0||event.target.closest?.('[role=menu],dialog,.writer-image-grip'))return;
  const frame=event.target.closest?.('.writer-image-object'), editor=De?.editor;
  if(!frame||!editor?.isEditable||!editor.view.dom.contains(frame))return clearImages131();
  const {doc,selection}=editor.state;
  if(imagePick131?.doc!==doc||imagePick131.editor!==editor)clearImages131();
  if(event.shiftKey){
    event.preventDefault();event.stopImmediatePropagation();
    if(!imagePick131){
      imagePick131={editor,doc,elements:new Set()};
      if(selection.node?.type.name==="image"){
        const first=editor.view.nodeDOM(selection.from);
        if(first&&first!==frame)imagePick131.elements.add(first);
      }
    }
    const els=imagePick131.elements;
    if(els.delete(frame))frame.removeAttribute("data-picked131");else els.add(frame);
    for(const el of els)el.setAttribute("data-picked131","");
    return;
  }
  if(!imagePick131?.elements.has(frame)||imagePick131.elements.size<2)return clearImages131();
  const target=toolkitWriterNodeAtElement(editor.view,frame,"image");
  if(!target)return;
  const items=imageList131(editor,target.position),paper=frame.closest(".writer-paper");
  if(!paper||items.length<2)return clearImages131();
  event.preventDefault();event.stopImmediatePropagation();
  const zoom=paper.getBoundingClientRect().width/paper.offsetWidth||1;
  const ref=items.find(item=>item.element===frame),bounds=layout86.bounds101("writer",frame.getBoundingClientRect());
  const listeners=new AbortController(),id=event.pointerId;
  frame.setPointerCapture(id);
  let dx=0,dy=0;
  function paint(e){
    if(e.pointerId!==id)return;
    dx=layout86.guideSnap101("writer","x",ref.x+(e.clientX-event.clientX)/zoom,ref.w,e,bounds,ref.x)-ref.x;
    dy=layout86.guideSnap101("writer","y",ref.y+(e.clientY-event.clientY)/zoom,ref.h,e,bounds,ref.y)-ref.y;
    for(const {element} of items)element.style.translate=dx+"px "+dy+"px";
  }
  function finish(e){
    if(e.pointerId!==id)return;
    listeners.abort();
    for(const {element} of items)element.style.removeProperty("translate");
    if(e.type!=="pointerup"||editor.isDestroyed||editor.state.doc!==doc||(!dx&&!dy))return;
    const tr=editor.state.tr;
    for(const {node,position,x,y} of items)tr.setNodeMarkup(position,undefined,{...node.attrs,wrap:N7(node.attrs.wrap)?node.attrs.wrap:"front",imageX:Math.round(x+dx),imageY:Math.round(y+dy)});
    editor.view.dispatch(tr);
    clearImages131();aA();
  }
  frame.addEventListener("pointermove",paint,{signal:listeners.signal});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])frame.addEventListener(type,finish,{signal:listeners.signal});
},true);
document.addEventListener("keydown",event=>{if(event.key==="Escape")clearImages131()});
document.addEventListener("kulinna:workspace-changed",clearImages131);
