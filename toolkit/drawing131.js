// All persisted graphics are ordinary validated SVG pictures. The temporary
// input surface stays outside the editable DOM, including during composition.
function assetInk131(svg,alt) {
  const src="data:image/svg+xml;base64,"+xFe(new TextEncoder().encode(svg));
  if(!au(src))throw new Error("Ungültige Vektorgrafik");
  return {kind:"image",src,alt};
}
function beginStroke131(surface,first,color,width) {
  const path=document.createElementNS("http://www.w3.org/2000/svg","path");
  for(const [name,value] of Object.entries({stroke:color,fill:"none","stroke-width":width,"stroke-linecap":"round","stroke-linejoin":"round"}))path.setAttribute(name,value);
  surface.append(path);
  const inverse=surface.getScreenCTM().inverse();
  const bounds=surface.viewBox.baseVal;
  let points=[],frame;
  const draw=()=>{
    frame=null;
    path.setAttribute("d","M"+points.join(" L")+(points.length===1?" l0.01 0":""));
  };
  function add(event){
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse);
    const x=Math.round(Math.max(0,Math.min(bounds.width,p.x))*10)/10;
    const y=Math.round(Math.max(0,Math.min(bounds.height,p.y))*10)/10;
    const last=points.at(-1);
    if(last && Math.hypot(last[0]-x,last[1]-y)<1)return;
    if(points.length<12000)points.push([x,y]);
    if(!frame)frame=requestAnimationFrame(draw);
  }
  add(first);
  return {add,finish(){cancelAnimationFrame(frame);draw()}};
}
function packStroke131(surface,padding,scale=1){
  const b=surface.getBBox();
  const x=b.x-padding,y=b.y-padding,w=Math.max(1,b.width+2*padding),h=Math.max(1,b.height+2*padding);
  const width=Math.ceil(w/scale),height=Math.ceil(h/scale);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="'+[x,y,w,h].join(" ")+'">'+surface.innerHTML+'</svg>';
  return {...assetInk131(svg,"Freihandzeichnung"),x,y,width,height};
}
function dialogInk131(title,content){
  const dialog=document.createElement('dialog');
  dialog.className='ink131';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML='<form method="dialog"><strong></strong>'+content+'<footer><label>Farbe <input type="color" value="#0f1728"></label><button type="button" data-cancel>Abbrechen</button><button type="submit">Übernehmen</button></footer></form>';
  dialog.querySelector("strong").textContent=title;
  dialog.querySelector("[data-cancel]").onclick=()=>dialog.close();
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.showModal();
  return dialog;
}
function mediaDraw131(close,done){
  const button=document.createElement('button');
  button.type='button';
  button.textContent='Zeichnen';
  button.className="draw-media131";
  close.before(button);
  button.onclick=()=>{
    const d=dialogInk131("Zeichnung einfügen",'<svg class="ink131-pad" viewBox="0 0 640 360" aria-label="Zeichenfläche"></svg>');
    const surface=d.querySelector("svg.ink131-pad"),submit=d.querySelector('[type=submit]');
    const undo=document.createElement('button');
    undo.textContent="Letzter Strich zurück";
    undo.type='button';
    d.querySelector("footer").prepend(undo);
    undo.onclick=()=>{surface.lastElementChild?.remove();submit.disabled=undo.disabled=!surface.childElementCount};
    submit.disabled=undo.disabled=true;
    let active,id;
    surface.onpointerdown=e=>{
      if(active||e.button!==0)return;
      surface.setPointerCapture(id=e.pointerId);
      active=beginStroke131(surface,e,d.querySelector("[type=color]").value,3);
      submit.disabled=undo.disabled=true;
    };
    surface.onpointermove=e=>{if(e.pointerId===id)active?.add(e)};
    surface.onlostpointercapture=surface.onpointerup=e=>{
      if(!active||id!==e.pointerId)return;
      active.finish();active=null;
      submit.disabled=undo.disabled=false;
    };
    d.querySelector("form").onsubmit=e=>{
      e.preventDefault();
      if(active||!surface.firstElementChild)return;
      const {src,alt}=packStroke131(surface,3);
      d.close();done({src,alt,kind:"image"});
    };
  };
}
function textInk131(editor,pos){
  const doc=editor.state.doc,prior=pos==null?null:doc.nodeAt(pos)?.attrs;
  const d=dialogInk131("Textfeld",'<textarea maxlength="4000" required aria-label="Text" placeholder="Text eingeben" autofocus></textarea><label>Schriftgröße in px <input type="number" value="22" min="8" max="160" required></label>');
  const text=d.querySelector("textarea"),size=d.querySelector("[type=number]"),color=d.querySelector("[type=color]");
  if(prior){
    try{
      const data=new TextDecoder().decode(Uint8Array.from(atob(prior.src.split(",")[1]),c=>c.charCodeAt(0)));
      const lines=[...new DOMParser().parseFromString(data,"image/svg+xml").querySelectorAll('text')];
      text.value=lines.map(t=>t.textContent).join("\n");
      size.value=lines[0].getAttribute("font-size");color.value=lines[0].getAttribute("fill");
    }catch{d.close();return}
  }
  d.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    if(!text.value.trim())return text.focus();
    if(editor!==De?.editor||editor.isDestroyed||editor.state.doc!==doc)return d.close();
    const lines=text.value.split("\n"),font=Number(size.value),ctx=document.createElement('canvas').getContext('2d');
    ctx.font=font+"px Arial";
    const w=Math.ceil(Math.max(...lines.map(line=>ctx.measureText(line).width)))+12,h=Math.ceil(font*1.3*lines.length+8);
    if(w>10000||h>10000)return $r("Bitte kürze die Zeilen oder verkleinere die Schrift.");
    const body=lines.map((line,i)=>{
      const escaped=line.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      return '<text xml:space="preserve" font-family="Arial" font-size="'+font+'" fill="'+color.value+'" x="6" y="'+(4+font+i*font*1.3)+'">'+escaped+'</text>';
    }).join('');
    const asset=assetInk131('<svg xmlns="http://www.w3.org/2000/svg" id="textbox131" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>',text.value);
    const width=Math.min(prior?.width||w,editor.view.dom.clientWidth||620);
    const attrs={src:asset.src,alt:asset.alt,width,height:Math.round(width*h/w)};
    d.close();
    if(prior)editor.view.dispatch(editor.state.tr.setNodeMarkup(pos,undefined,{...prior,...attrs}));
    else editor.chain().focus().insertContentAt(editor.state.selection.to,{type:'image',attrs:{...attrs,objectId:$e(),wrap:'flow'}}).run();
  };
}
document.addEventListener("DOMContentLoaded",()=>{
  const draw=document.getElementById("writer-ink131");
  document.getElementById("writer-text131").onclick=()=>{if(De?.editor?.isEditable)textInk131(De.editor)};
  window.addEventListener("dblclick",e=>{
    const image=e.target.closest?.(".writer-image-object")?.querySelector("img");
    const editor=De?.editor;
    if(!image||!editor?.isEditable||!editor.view.dom.contains(image)||!image.src.startsWith("data:image/svg+xml;base64,"))return;
    if(!atob(image.src.split(",")[1].slice(0,128)).includes('id="textbox131"'))return;
    let pos;
    editor.state.doc.descendants((node,at)=>{if(node.type.name==="image"&&editor.view.nodeDOM(at)===image.parentElement)pos=at});
    if(pos!=null){e.preventDefault();e.stopImmediatePropagation();textInk131(editor,pos)}
  },true);
  let mode,active;
  function cancel(){
    mode=null;
    draw.setAttribute("aria-pressed","false");
    document.documentElement.removeAttribute("data-ink131");
    active?.surface.remove();active=null;
  }
  draw.onclick=()=>{
    if(mode)return cancel();
    if(!De?.editor?.isEditable)return;
    mode=De.editor;
    document.documentElement.dataset.ink131="";
    draw.setAttribute("aria-pressed","true");
    $r("Auf der Seite zeichnen · Esc zum Abbrechen");
  };
  document.addEventListener("kulinna:workspace-changed",cancel);
  document.addEventListener("kulinna:documents",cancel);
  window.addEventListener('blur',cancel);
  document.addEventListener('keydown',e=>{if(mode&&e.key==='Escape')cancel()},true);
  window.addEventListener('pointerdown',e=>{
    if(!mode||active||e.button!==0||!e.isPrimary)return;
    if(De?.editor!==mode||mode.isDestroyed||!mode.view.dom.contains(e.target)){
      if(!draw.contains(e.target))cancel();return;
    }
    e.preventDefault();e.stopImmediatePropagation();
    const surface=document.createElementNS("http://www.w3.org/2000/svg","svg");
    surface.id="ink-preview131";surface.setAttribute("viewBox",'0 0 '+innerWidth+' '+innerHeight);
    document.body.append(surface);
    const dom=mode.view.dom,rect=dom.getBoundingClientRect(),scale=rect.width/dom.offsetWidth;
    const color=document.getElementById('writer-color')?.value;
    dom.setPointerCapture(e.pointerId);
    active={surface,rect,scale,id:e.pointerId,stroke:beginStroke131(surface,e,/^#[a-f\d]{6}$/i.test(color)?color:"#0f1728",3*scale)};
  },true);
  window.addEventListener("pointermove",e=>{
    if(active?.id!==e.pointerId)return;
    e.preventDefault();e.stopImmediatePropagation();active.stroke.add(e);
  },true);
  window.addEventListener("pointercancel",e=>{if(active?.id===e.pointerId)cancel()},true);
  window.addEventListener("pointerup",e=>{
    if(active?.id!==e.pointerId)return;
    e.preventDefault();e.stopImmediatePropagation();
    const {surface,scale,rect,stroke}=active,editor=mode;
    if(editor!==De?.editor||editor.isDestroyed)return cancel();
    stroke.add(e);stroke.finish();
    const asset=packStroke131(surface,3*scale,scale);
    cancel();
    editor.chain().focus(null,{scrollIntoView:false}).insertContentAt(editor.state.selection.to,{type:'image',attrs:{src:asset.src,alt:asset.alt,objectId:$e(),wrap:"front",width:asset.width,height:asset.height,imageX:(asset.x-rect.left)/scale,imageY:(asset.y-rect.top)/scale}}).run();
  },true);
});
