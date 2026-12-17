"""Present 0.90. Reuse the native cue planner, slide format and undo stack."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    anchor='<h2 id="slides-timeline-title">Zeitleiste</h2>'
    assert header.count(anchor)==1
    header=header.replace(anchor,anchor+'''
      <button type="button" id="group90" data-toolkit-no-icon title="Nur die gewählte Klickgruppe abspielen">▶ Gruppe</button>
      <button type="button" id="order90" data-toolkit-no-icon title="Klickgruppen nach sichtbarer Position ordnen. Zeiten bleiben am Objekt.">Neu ordnen</button>
      <button type="button" id="templates90" data-toolkit-no-icon popovertarget="library90">Vorlagen</button>
      <div id="library90" popover="auto" aria-label="Eigene Folienvorlagen">
        <strong>Eigene Folienvorlagen</strong>
        <p>Die aktuelle Folie mit Inhalten und Animationen als Present-Datei sichern. Notizen und Kommentare bleiben privat.</p>
        <button type="button" id="save90" data-toolkit-no-icon>Folie als Vorlage speichern</button>
        <button type="button" id="load90" data-toolkit-no-icon>Vorlage als neue Folie einfügen</button>
        <input type="file" id="file90" accept=".kpresent,.kpres,.kulinnaslides" hidden>
      </div>''').replace('</head>', '''<style>
#slides-motion-sequence .slides-timeline-tools{overflow-x:auto;flex-wrap:nowrap}
#slides-motion-sequence .slides-timeline-tools button{flex:none;white-space:nowrap}
#slides-motion-sequence .slides-timeline-item .slides-timeline-track:not([data-transition]){touch-action:none;height:20px;cursor:grab}
#slides-motion-sequence .slides-timeline-track .end90{position:absolute;inset-block:0;left:clamp(0px,calc(var(--track-start) + var(--track-duration) - 7px),100% - 14px);width:14px;cursor:ew-resize;z-index:3;border-radius:4px;background:var(--studio-action,#a72364);color:white;display:grid;place-items:center}
#library90{margin:auto;max-width:min(360px,90vw);border:1px solid #8886;border-radius:18px;padding:20px;white-space:normal;line-height:1.45;color:CanvasText;background:color-mix(in srgb,Canvas 70%,transparent);backdrop-filter:blur(26px)}
#library90:popover-open{display:grid;gap:12px}
#library90 p{margin:0;white-space:normal}
#library90 button{color:inherit;background:transparent;border:1px solid #8886;padding:8px;white-space:normal}
#library90 button:hover{border-color:currentColor}
</style></head>''')
    edit('T.append(M),T});if(a){let w=document.createElement("li")','bindTrack90(M,w,j,o),T.append(M),T});if(a){let w=document.createElement("li")')
    edit('function jqe(t){My();','function jqe(t){My();syncGroup90(t);')
    edit('setupPresets86();',JS+'\nsetupPresets86();')
    edit('present72Stage(a,t(),s,l);','present72Stage(a,t(),s,l);warm90(Ae[J(s+1,1)],[document,...d().map(v=>v.window.document)]);')
    # Anchor entrances to the current display frame. Without this Web Animations
    # can wait a second frame before the first nonzero change in the popup.
    edit('r>0&&(h.currentTime=r)}function KP(', 'if(s.ownerDocument.timeline.currentTime!=null)h.startTime=s.ownerDocument.timeline.currentTime-r;else if(r>0)h.currentTime=r}function KP(')
    # A static next-slide thumbnail depends on the slide, not on how many
    # effects have played. The step-by-step view still follows each cue.
    edit('...ut.map(({id:Xo})=>Xo),"/",...z.keys()].join("|")','...ut.map(({id:Xo})=>Xo),"/",...(P?z.keys():[])].join("|")')
    edit('function rTt(t){let e=Number(t.value);','function rTt(t){let e=Number(t.value);if(Ol.dataset.group90)My();')
    edit('function My(){if(I3?.stop(),!Ol.hidden){','function My(){if(I3?.stop(),!Ol.hidden){delete Ol.dataset.group90;')
    return header,bundle

JS=r"""
// One drag is one undo step. Only update the track during pointer movement.
function bindTrack90(button,obj,at,total){
  const rail=button.querySelector(".slides-timeline-track"),end=document.createElement("span");
  end.className="end90";end.textContent="↔";rail.append(end);
  rail.title="Balken ziehen für Verzögerung · Ende ziehen für Dauer · Alternativ die Zeitfelder oben verwenden";
  rail.addEventListener("pointerdown",event=>{
    if(event.button!==0||!event.isPrimary)return;
    const field=event.target===end?"duration":"delay",label=button.querySelector("small");
    const start=obj.entrance[field],caption=label.textContent,scale=total/rail.getBoundingClientRect().width;
    let value=start;
    event.preventDefault();event.stopPropagation();
    rail.setPointerCapture(event.pointerId);
    rail.onpointermove=e=>{
      if(e.pointerId!==event.pointerId)return;
      value=Math.min(60000,Math.max(field==="delay"?0:100,start+10*Math.round((e.clientX-event.clientX)*scale/10)));
      rail.style.setProperty("--track-duration",(field==="duration"?value:obj.entrance.duration)/total*100+"%");
      rail.style.setProperty("--track-start",(at+(field==="delay"?value-start:0))/total*100+"%");
      label.textContent=(field==="delay"?"Verzögerung ":"Dauer ")+Hl(value);
    };
    rail.onpointerup=rail.onlostpointercapture=rail.onpointercancel=e=>{
      if(e.pointerId!==event.pointerId)return;
      rail.onpointermove=rail.onpointerup=rail.onlostpointercapture=rail.onpointercancel=null;
      rail.style.setProperty("--track-start",at/total*100+"%");
      rail.style.setProperty("--track-duration",obj.entrance.duration/total*100+"%");
      label.textContent=caption;
      if(e.type==="pointerup"&&value!==start&&yt().objects.includes(obj)){
        en(()=>{obj.entrance[field]=value});
      }
    };
  });
}
function selected90(slide){
  const plan=pw(slide);
  return plan.tracks.find(track=>track.object.id===La)?.group??plan.tracks[0]?.group;
}
function syncGroup90(slide){
  const group=selected90(slide);
  je("group90").disabled=!group;
  je("order90").disabled=!group;
  je("group90").title=group?"Nur diese Gruppe abspielen · "+SV(group.tracks[0].object):"Zuerst einen Effekt hinzufügen";
}
je("group90").addEventListener("click",()=>{
  My();
  const slide=yt(),group=selected90(slide);
  if(!group)return;
  Xt.hidden=true;Ol.hidden=false;Ol.dataset.group90="true";Np(jc,Ol);
  ih(Ol,slide,n1(),false);
  const {plan,elements}=PO(Ol,slide);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="reduce";
  for(const entry of plan.groups){
    for(const {object,at} of entry.tracks){
      const node=elements.get(object.id);
      delete node.dataset.cueHidden;node.removeAttribute("aria-hidden");
      if(entry.id===group.id)UCt(node,object,at,0,reduce);
    }
    if(entry.id===group.id)break;
  }
  mD=Ol.getAnimations({subtree:true});
  je("slides-timeline-edit").hidden=false;
  yD?.();
});
je("order90").addEventListener("click",()=>{
  My();
  const rank=new Map((visibleOrder86()||[]).map((obj,i)=>[obj.id,i]));
  const groups=pw(yt()).groups.filter(g=>g.tracks.length);
  const pos=g=>Math.min(...g.tracks.map(t=>rank.get(t.object.id)??Infinity));
  // Preserve triggers, batch members and relative delays within click groups.
  groups.sort((a,b)=>Number(b.type==="auto")-Number(a.type==="auto")||pos(a)-pos(b));
  en(()=>{
    let order=0;
    for(const group of groups){
      const tracks=group.tracks;
      if(group.type==="auto"&&tracks.every(t=>t.object.entrance.start==="auto"&&!t.object.entrance.batch))
        tracks.sort((a,b)=>(rank.get(a.object.id)??Infinity)-(rank.get(b.object.id)??Infinity));
      for(const {object} of tracks)object.entrance.order=order++;
    }
  });
  Yr("Gruppen nach sichtbarer Position geordnet. Manuelle Zeiten wurden beibehalten.");
});
je("save90").addEventListener("click",()=>{
  My();
  const title="Folienvorlage "+(Jr+1);
  const slide={...yt(),comments:[],notes:"",hidden:false,rehearsal:undefined};
  const data=q6({title,theme:ze.theme,aspect:ze.aspect,standard:ze.standard,design:ze.design,slides:[slide]});
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/octet-stream"}));
  link.download=title+".kpresent";link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  je("library90").hidePopover();
});
je("load90").addEventListener("click",()=>je("file90").click());
je("file90").addEventListener("change",async e=>{
  const file=e.target.files[0],deck=ze,index=Jr;
  e.target.value="";je("library90").hidePopover();
  if(!file)return;
  try{
    const raw=JSON.parse(await file.text());
    if(deck!==ze||Jr!==index)return Yr("Folie gewechselt. Bitte Vorlage erneut wählen.");
    if(raw?.format!=="kulinna-slides"||raw.version!==1||raw.deck?.slides?.length!==1||!Array.isArray(raw.deck.slides[0].objects))
      return Yr("Bitte eine Present-Vorlage mit genau einer Folie auswählen.");
    const source=Sb(raw.deck);
    if(source.aspect!==ze.aspect)return Yr("Bitte eine Vorlage im gleichen Seitenverhältnis wählen.");
    const copy=ZTe(source.slides[0]);
    en(()=>{na.clear();ze.slides.splice(++Jr,0,copy);La=copy.objects[0]?.id});
  }catch{Yr("Die Folienvorlage konnte nicht gelesen werden.")}
});
let warmGeneration90=0;
function warm90(slide,docs){
  const generation=++warmGeneration90;
  if(!slide)return;
  const fonts=new Map(),images=new Set();
  for(const o of slide.objects){
    if(o.placeholder)continue;
    if(o.type==="image"&&o.src)images.add(o.src);
    if(o.font&&o.text){
      const key=(o.italic?"italic ":"")+(o.bold?"bold ":"")+"16px "+JSON.stringify(o.font);
      fonts.set(key,(fonts.get(key)||"")+o.text.slice(0,128));
    }
  }
  const queue=[];
  for(const doc of docs)for(const [font,text] of fonts)
    queue.push(()=>doc.fonts.load(font,text).catch(()=>{}));
  for(const src of images)queue.push(()=>{
    const image=new Image();image.decoding="async";image.src=src;image.decode().catch(()=>{});
  });
  function next(){
    if(generation!==warmGeneration90||!queue.length)return;
    queue.shift()();
    if(queue.length)schedule();
  }
  function schedule(){
    if(window.requestIdleCallback)requestIdleCallback(next,{timeout:350});
    else setTimeout(next,16);
  }
  schedule();
}
"""
