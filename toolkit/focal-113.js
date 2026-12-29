const formats113=[
  {id:"portrait",label:"Hochformat",width:1080,height:1920},
  {id:"wide",label:"Querformat",width:1920,height:1080},
  {id:"square",label:"Quadrat",width:1080,height:1080}
];
function readFocal113(raw){
  const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
  if(!valid(raw?.shared))return {};
  const focal113={shared:{x:raw.shared.x,y:raw.shared.y}};
  for(const {id} of formats113)if(valid(raw[id]))focal113[id]={x:raw[id].x,y:raw[id].y};
  return {focal113};
}
function crop113(board,format,point){
  const scale=Math.min(board.width/format.width,board.height/format.height);
  const width=scale*format.width,height=scale*format.height;
  const offset=(full,part,fraction)=>Math.max(0,Math.min(full-part,full*fraction-part/2));
  return {width,height,x:offset(board.width,width,point.x),y:offset(board.height,height,point.y)};
}

async function openFocal113(event){
  const owner=Re,board=owner?.document,trigger=event.currentTarget;
  if(!board)return;
  const modal=document.createElement("dialog");
  modal.id="focal113";modal.setAttribute("aria-labelledby","focal-title113");
  modal.innerHTML=`
    <header><h2 id="focal-title113">Bildausschnitte</h2><button data-close aria-label="Schließen"></button></header>
    <p>Setze den Mittelpunkt auf deiner Zeichenfläche. Wähle ein Format, wenn du seinen Ausschnitt unabhängig anpassen möchtest.</p>
    <div data-body>
      <section>
        <div data-source><span><canvas aria-label="Zeichenfläche"></canvas><i hidden></i><b></b></span></div>
        <label data-axis>Horizontal<input type="range" min="0" max="100" step="1" data-x><output></output></label>
        <label data-axis>Vertikal<input type="range" min="0" max="100" step="1" data-y><output></output></label>
        <div data-scope>
          <button data-select="shared" aria-pressed="true">Gemeinsam</button>
          <button data-reset><span data-reset-label>Zur Mitte</span></button>
        </div>
      </section>
      <section data-formats aria-label="Ausgabeformate">
        ${formats113.map(f=>`<div data-format="${f.id}">
          <button data-select="${f.id}" aria-pressed="false" aria-label="${f.label} anpassen">
            <canvas width="${f.width/5}" height="${f.height/5}"></canvas>
          </button>
          <div><strong>${f.label}</strong><small>${f.width} × ${f.height} px</small>
            <small data-origin>Gemeinsam</small>
            <div data-actions><button data-export="png" aria-label="${f.label} als PNG exportieren">PNG</button>
              <button data-export="svg" aria-label="${f.label} als SVG exportieren">SVG</button></div>
          </div>
        </div>`).join("")}
      </section>
    </div>
    <footer><span role="status">Vorschau wird vorbereitet …</span>
      <button data-discard hidden>Verwerfen</button><button data-keep hidden>Weiterbearbeiten</button>
      <button data-apply>Übernehmen</button></footer>`;
  const find=s=>modal.querySelector(s),all=s=>[...modal.querySelectorAll(s)];
  const source=find("[data-source] span"),canvas=source.querySelector("canvas");
  const hint=find("[role=status]"),marker=source.querySelector("b"),frame=source.querySelector("i");
  const axes=["x","y"].map(key=>find("[data-"+key+"]"));
  const slots=formats113.map(f=>find('[data-format="'+f.id+'"]'));
  const clone=()=>readFocal113(board.focal113).focal113||{shared:{x:.5,y:.5}};
  let state=clone(),mode="shared",busy=false,activeDrag=null;
  const selected=key=>state[key]||state.shared;
  const changed=()=>JSON.stringify(state)!==JSON.stringify(clone());
  const message=text=>{if(hint.textContent!==text)hint.textContent=text};
  function render(){
    const pt=selected(mode);
    marker.style.left=pt.x*100+"%";marker.style.top=pt.y*100+"%";
    frame.hidden=mode==="shared";
    for(const button of all("[data-select]"))button.setAttribute("aria-pressed",String(mode===button.dataset.select));
    axes.forEach((axis,i)=>{
      axis.value=Math.round((i?pt.y:pt.x)*100);
      axis.style.setProperty("--toolkit-range-value",axis.value+"%");
      axis.nextElementSibling.value=axis.value+" %";
    });
    find("[data-reset-label]").textContent=mode==="shared"?"Zur Mitte":"Gemeinsame Mitte nutzen";
    for(const [i,f] of formats113.entries()){
      const crop=crop113(board,f,selected(f.id)),slot=slots[i],out=slot.querySelector("canvas");
      if(f.id===mode)Object.assign(frame.style,{
        left:100*crop.x/board.width+"%",top:100*crop.y/board.height+"%",
        width:100*crop.width/board.width+"%",height:100*crop.height/board.height+"%"
      });
      const ctx=out.getContext("2d");
      ctx.clearRect(0,0,out.width,out.height);
      const sx=canvas.width/board.width,sy=canvas.height/board.height;
      ctx.drawImage(canvas,crop.x*sx,crop.y*sy,crop.width*sx,crop.height*sy,0,0,out.width,out.height);
      const label=slot.querySelector("[data-origin]"),text=state[f.id]?"Eigene Mitte":"Gemeinsam";
      if(label.textContent!==text)label.textContent=text;
    }
  }
  function change(point){state[mode]=point;message("");render()}
  function close(){
    if(!changed()){modal.close();return}
    message("Änderungen an den Ausschnitten behalten?");
    find("[data-discard]").hidden=find("[data-keep]").hidden=false;
    find("[data-keep]").focus();
  }
  find("[data-close]").onclick=close;
  modal.addEventListener("cancel",e=>{e.preventDefault();close()});
  find("[data-discard]").onclick=()=>modal.close();
  find("[data-keep]").onclick=()=>{
    find("[data-discard]").hidden=find("[data-keep]").hidden=true;
    message("");axes[0].focus();
  };
  find("[data-apply]").onclick=()=>{
    if(owner!==Re||board!==owner.document)return message("Die Zeichenfläche hat sich geändert. Öffne den Dialog erneut.");
    if(changed())ec({...board,focal113:state});
    modal.close();
  };
  for(const button of all("[data-select]"))button.onclick=()=>{
    mode=button.dataset.select;
    render();
    message(mode==="shared"?"Für alle Formate ohne eigene Mitte.":"Lege die Mitte nur für dieses Format fest.");
  };
  find("[data-reset]").onclick=()=>{
    if(mode==="shared")change({x:.5,y:.5});
    else{delete state[mode];render();message("Die gemeinsame Mitte gilt wieder.")}
  };
  for(const [index,axis] of axes.entries())axis.oninput=()=>{
    change({...selected(mode),[index?"y":"x"]:Number(axis.value)/100});
  };
  function move(e){
    if(activeDrag?.id!==e.pointerId)return;
    const rect=activeDrag.rect;
    const unit=n=>Math.max(0,Math.min(1,n));
    change({x:unit((e.clientX-rect.x)/rect.width),y:unit((e.clientY-rect.y)/rect.height)});
  }
  source.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    activeDrag={id:e.pointerId,rect:canvas.getBoundingClientRect(),initial:state[mode]};
    source.setPointerCapture(e.pointerId);move(e);
  };
  source.onpointermove=move;
  source.onpointerup=e=>{if(activeDrag?.id===e.pointerId){move(e);activeDrag=null}};
  source.onlostpointercapture=source.onpointercancel=e=>{
    if(activeDrag?.id!==e.pointerId)return;
    if(activeDrag.initial)state[mode]=activeDrag.initial;else delete state[mode];
    activeDrag=null;render();
  };

  async function save(format,type){
    if(busy)return;
    const rect=crop113(board,format,selected(format.id));
    const page={...board,width:rect.width,height:rect.height,
      layers:board.layers.map(layer=>({...layer,x:layer.x-rect.x,y:layer.y-rect.y}))};
    busy=true;
    const buttons=all("[data-export]");
    buttons.forEach(b=>b.disabled=true);
    try{
      if(!await checkText113(page)||!modal.open)return;
      const output={...page,width:format.width,height:format.height};
      const name=board.title+" – "+format.label;
      const png=type==="png";
      const result=png?await eH(output,{focalPage113:page}):B2(output,{focalPage113:page});
      if(!modal.open)return;
      ri(result,name,type,png?"image/png":"image/svg+xml;charset=utf-8");
      message(format.label+" als "+type.toUpperCase()+" erstellt.");
    }catch{message("Die Ausgabe ist fehlgeschlagen. Prüfe die eingebetteten Bilder.")}
    finally{busy=false;buttons.forEach(b=>b.disabled=false)}
  }
  for(const [index,slot] of slots.entries())for(const button of slot.querySelectorAll("[data-export]")){
    button.prepend(kv("download"));
    button.onclick=()=>save(formats113[index],button.dataset.export);
  }
  find("[data-close]").prepend(kv("x"));
  find("[data-apply]").prepend(kv("check"));
  find("[data-reset]").prepend(kv("rotate-ccw"));
  modal.addEventListener("keydown",event=>event.stopPropagation());
  modal.addEventListener("close",()=>{modal.remove();trigger.focus({preventScroll:true})},{once:true});
  find("[data-body]").hidden=true;
  document.body.append(modal);modal.showModal();
  // Decode the original once. During a drag, only the three small previews
  // redraw. Exports never sample the lower-resolution preview buffer.
  let url;
  try{
    url=URL.createObjectURL(new Blob([B2(board,{watermark:false})],{type:"image/svg+xml"}));
    const original=await mp(url);
    if(!modal.open)return;
    const factor=Math.min(1,1600/Math.max(board.width,board.height));
    canvas.width=Math.max(1,Math.round(board.width*factor));
    canvas.height=Math.max(1,Math.round(board.height*factor));
    canvas.getContext("2d").drawImage(original,0,0,canvas.width,canvas.height);
    find("[data-body]").hidden=false;message("");render();
  }catch{message("Die Zeichenfläche konnte nicht geladen werden.")}
  finally{if(url)URL.revokeObjectURL(url)}
}
for(const name of ["board","file"])document.getElementById("design-focal113-"+name).addEventListener("click",openFocal113);
