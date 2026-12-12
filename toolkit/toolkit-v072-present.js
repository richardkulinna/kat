function present72Read(slide){
  const cfg=slide.present72;
  if(!cfg)return {};
  const id=value=>typeof value==="string"&&/^[\w-]{1,100}$/.test(value)?value:"";
  return {present72:{zoom:id(cfg.zoom),object:id(cfg.object),target:id(cfg.target),seconds:ST(cfg.seconds,0,0,7200)}};
}
function present72Zoom(stage,old,cfg,duration,direction,tracks){
  const focus=stage.querySelector(':scope > [data-id="'+CSS.escape(cfg.zoom)+'"]');
  if(!focus)return;
  const x=focus.offsetLeft+focus.offsetWidth/2,y=focus.offsetTop+focus.offsetHeight/2;
  const origin=x+"px "+y+"px";
  const opts={duration,easing:"cubic-bezier(.22,.77,.24,1)",fill:"both"};
  if(old)tracks.push(old.animate([{transformOrigin:origin,transform:"none",opacity:1},
    {transformOrigin:origin,transform:"perspective(1200px) translateZ(480px) rotateY("+(-7*direction)+"deg)",opacity:0}],opts));
  for(const item of stage.querySelectorAll(":scope > .slide-object")){
    const dx=x-item.offsetLeft-item.offsetWidth/2,dy=y-item.offsetTop-item.offsetHeight/2;
    const depth=item===focus?-180:-480;
    tracks.push(item.animate([
      {transform:"translate("+dx*.38+"px,"+dy*.38+"px) perspective(1200px) translateZ("+depth+"px) rotateY("+8*direction+"deg)"},
      {transform:"none"}
    ],{...opts,composite:"add"}));
  }
}
function present72Follow(event,deck,index,jump){
  const cfg=deck.slides[index]?.present72;
  if(!cfg?.target||!cfg.object||event.target.closest?.(".slide-object")?.dataset.id!==cfg.object)return false;
  const destination=deck.slides.findIndex(s=>s.id===cfg.target);
  return destination>=0&&jump(destination);
}
let present72Clock, present72Capture;
function present72Stage(dialog,deck,index,preview){
  const bar=je("present72-controls");
  if(!bar)return;
  clearInterval(present72Clock);
  const cfg=deck.slides[index]?.present72;
  const btn=bar.querySelector("button"),status=bar.querySelector("output");
  const target=deck.slides.findIndex(s=>s.id===cfg?.target&&!s.hidden);
  btn.hidden=preview||target<0;
  btn.textContent="↗ Folie "+(target+1);
  btn.onclick=()=>df.goToSlide(target);
  const start=performance.now();
  function tick(){
    if(!dialog.open){clearInterval(present72Clock);return}
    const elapsed=Math.floor((performance.now()-start)/1000);
    const remaining=cfg?.seconds?cfg.seconds-elapsed:elapsed;
    status.textContent=(cfg?.seconds?(remaining<0?"Überzogen ":"Restzeit "):"Folie ")+Math.floor(Math.abs(remaining)/60)+":"+String(Math.abs(remaining)%60).padStart(2,"0");
  }
  tick();present72Clock=setInterval(tick,1000);
  if(cfg?.target&&cfg.object&&target>=0){
    const object=je("slides-present-stage").querySelector('[data-id="'+CSS.escape(cfg.object)+'"]');
    if(object){object.style.cursor="pointer";object.title="Zu Folie "+(target+1)}
  }
}
async function present72Start(){
  if(present72Capture) return;
  let stream;
  try{
    stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
    const recorder=new MediaRecorder(stream,{mimeType:"video/webm"});
    const chunks=[];
    const stop=je("present72-stop"),dialog=je("slides-presentation");
    function end(){
      if(recorder.state!=="inactive")recorder.stop();
      stream.getTracks().forEach(track=>track.stop());
    }
    recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
    recorder.onstop=()=>{
      dialog.removeEventListener("close",end);
      stream.getTracks().forEach(track=>track.stop());
      stop.hidden=true;present72Capture=null;
      if(chunks.length)ri(new Blob(chunks,{type:"video/webm"}),"Vortrag","webm","video/webm");
      else Yr("Die Aufnahme enthält keine Videodaten.");
    };
    stream.getVideoTracks()[0].onended=end;
    dialog.addEventListener("close",end,{once:true});
    stop.onclick=end;
    df.open();
    if(!dialog.open){end();return}
    recorder.start(1000);present72Capture=recorder;stop.hidden=false;
  }catch{
    stream?.getTracks().forEach(track=>track.stop());
    Yr("Die Bildschirmaufnahme wurde abgebrochen oder ist hier nicht verfügbar.");
  }
}
function present72Open(mode){
  if(!rh||!yt())return;
  const slide=yt(),cfg=slide.present72||{},prior=Ife(Jr);
  const el=(parent,tag,text)=>{
    const node=document.createElement(tag);parent.append(node);
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const dialog=el(document.body,"dialog");
  dialog.id="present72";dialog.setAttribute("aria-label","Vortrag planen");
  const header=el(dialog,"header");el(header,"h2","Vortrag planen · Folie "+(Jr+1));
  function button(parent,text,run){
    const b=el(parent,"button",text);b.type="button";b.dataset.toolkitNoIcon="";
    b.onclick=()=>{try{run()}catch(e){report.textContent=e.message}};return b;
  }
  function select(parent,title,options,value){
    const control=el(el(parent,"label",title),"select");
    for(const [id,text] of options)control.add(new Option(text,id));
    if(options.some(([id])=>id===value))control.value=value;
    return control;
  }
  const names=o=>String(o.name||o.text||o.alt||o.type).slice(0,55);
  const objects=s=>s.objects.map((o,i)=>[o.id,(i+1)+" · "+names(o)]);
  button(header,"Schließen",()=>dialog.close());
  const tool=select(dialog,"Werkzeug",[["zoom","Morph und Raumzoom"],["path","Interaktive Wege"],["layout","Layoutvarianten"],["live","Live-Diagramm"],["record","Aufnahme"]],mode);
  const report=el(dialog,"p");report.setAttribute("role","status");
  const content=el(dialog,"div");
  function apply(run){
    if(yt()!==slide)throw Error("Öffne die Folie erneut.");
    en(run);dialog.close();Yr("Folie aktualisiert.");
  }
  function render(){
    report.textContent="";content.replaceChildren();
    const row=el(content,"section");
    const note=text=>el(content,"p",text);
    switch(tool.value){
      case "zoom":{
        const destination=select(row,"Zielobjekt",objects(slide),slide.objects.some(o=>o.id===cfg.zoom)?cfg.zoom:$a()?.id);
        const source=select(row,"Aus vorheriger Folie",prior?objects(prior):[],undefined);
        note("Morph verbindet das gewählte Paar. Raumzoom richtet die neue Folie am Zielobjekt aus. Bei reduzierter Bewegung entfallen die Übergänge.");
        button(content,"Morph zuordnen",()=>{
          const from=prior.objects.find(o=>o.id===source.value),to=slide.objects.find(o=>o.id===destination.value);
          if(from.type!==to.type)throw Error("Wähle zwei Objekte desselben Typs.");
          apply(()=>{
            const key=from.morphKey||from.id;
            for(const o of slide.objects)if(o.morphKey===key)o.morphKey="";
            to.morphKey=key;slide.motion.transition="morph";
          });
        }).disabled=!source.value||!destination.value;
        button(content,"Raumzoom anwenden",()=>apply(()=>{
          slide.present72={...cfg,zoom:destination.value};
          slide.motion.transition="zoom";
        })).disabled=!destination.value;
        if(!prior)note("Für Morph brauchst du eine sichtbare Folie davor.");
        break;
      }
      case "path":{
        const trigger=select(row,"Anklickbares Objekt",objects(slide),cfg.object||$a()?.id);
        const target=select(row,"Sprungziel",[["","Kein Sprung"],...ze.slides.flatMap((s,i)=>s===slide||s.hidden?[]:[[s.id,(i+1)+" · "+(s.objects.find(o=>o.type==="text")?.text||"Folie").slice(0,45)]])],cfg.target);
        const time=el(el(content,"label","Zeit für diese Folie in Sekunden · 0 zählt aufwärts"),"input");
        time.type="number";time.min=0;time.max=7200;time.value=cfg.seconds||0;
        note("Ein Klick auf das Objekt führt direkt zum Ziel. Die Referentenansicht zeigt die Zeit und eine zusätzliche Sprungtaste. In der Toolkit-Datei bleiben diese Einstellungen erhalten.");
        button(content,"Weg und Zeit speichern",()=>{
          if(!time.reportValidity())return;
          if(target.value&&!trigger.value)throw Error("Wähle ein Objekt auf der Folie.");
          apply(()=>{slide.present72={...cfg,object:trigger.value,target:target.value,seconds:Number(time.value)}});
        });
        break;
      }
      case "layout":{
        const items=slide.objects.filter(o=>!o.locked&&!o.group&&!o.captionFor&&!o.presentationInk&&!slide.objects.some(c=>c.captionFor===o.id));
        note("Erstellt eine neue Folie mit denselben Inhalten. Die "+items.length+" freien Objekte werden proportional eingepasst. Gruppen, gesperrte Elemente und Bildquellen bleiben an ihrem Platz.");
        for(const [label,columns] of [["Zwei Spalten",2],["Drei Spalten",3],["Untereinander",1]]){
          button(content,label,()=>apply(()=>{
            const copy=ZTe(slide),rows=Math.ceil(items.length/columns);
            const width=1100/columns,height=(mr()-90)/rows;
            for(const [index,item] of items.entries()){
              const next=copy.objects[slide.objects.indexOf(item)],scale=Math.min((width-20)/item.w,(height-20)/item.h);
              const w=item.w*scale,h=item.h*scale;
              Object.assign(next,{x:50+index%columns*width+(width-w)/2,y:45+Math.floor(index/columns)*height+(height-h)/2,w,h});
              if(item.size)next.size=Math.max(8,Math.min(240,item.size*scale));
            }
            copy.motion.transition="morph";ze.slides.splice(++Jr,0,copy);La=copy.objects[0]?.id;na.clear();
          })).disabled=!items.length||items.length>18;
        }
        if(items.length>18)note("Layoutvarianten unterstützen bis zu 18 freie Objekte.");
        break;
      }
      case "live":{
        const sheets=ei.filter(s=>s.chart);
        const list=select(row,"Diagramm aus Data",sheets.map(s=>[s.id,s.title+" · "+s.chart.title]),undefined);
        note("Das Diagramm bleibt mit dem Datenblatt verknüpft. Änderungen übernimmt Present über die lokale Data-Verknüpfung.");
        if(!sheets.length)note("Öffne in Data zuerst eine Tabelle mit Diagramm.");
        button(content,"Live einfügen",()=>{
          const sheet=ei.find(s=>s.id===list.value);
          const chart=toolkitChartRegistrySnapshot(sheet,Hc(sheet));
          if(!chart?.src)throw Error(chart?.error||"Das Diagramm ist nicht verfügbar.");
          dialog.close();yw({type:"image",src:chart.src,alt:chart.alt,x:160,y:(mr()-492.8)/2,w:880,h:492.8,dataLink:toolkitChartLink(sheet)});
        }).disabled=!sheets.length;
        break;
      }
      case "record":{
        note("Ablauf speichert Folienzeiten und Klicks in der Präsentation. Video zeichnet die freigegebene Bildschirmfläche ohne Ton als WebM auf. Auch Notizen sind sichtbar, wenn du das ganze Fenster teilst. Deaktiviere die Referentenansicht bei vertraulichen Notizen.");
        button(content,"Ablauf ab hier aufnehmen",()=>{dialog.close();je("slides-record-from-current").click()});
        const capture=button(content,"Bildschirm wählen und aufnehmen",()=>{dialog.close();present72Start()});
        capture.disabled=!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder?.isTypeSupported("video/webm");
        if(capture.disabled)note("Dieser Browser unterstützt keine WebM-Bildschirmaufnahme.");
      }
    }
  }
  tool.onchange=render;render();
  dialog.onclose=()=>dialog.remove();dialog.showModal();
}
document.addEventListener("click",event=>{
  const action=event.target.closest?.("[data-present72]");
  if(action)present72Open(action.dataset.present72);
});
