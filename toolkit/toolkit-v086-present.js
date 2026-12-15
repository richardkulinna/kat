  return ordered.sort((a,b)=>a.top-b.top||a.left-b.left).map(row=>row.object);
}

// In a stagger, onset belongs to the slot, not the artwork. A moved title
// must not leave the first cue waiting for a predecessor that no longer exists.
function reorder86(before,after){
  const stagger=before.every((o,i)=>!o.entrance.batch&&!o.entrance.target&&
    (i===0?["auto","click"]:["with","after","click"]).includes(o.entrance.start));
  const slots=before.map(({entrance:{start,delay}})=>({start,delay}));
  after.forEach((o,order)=>Object.assign(o.entrance,stagger?slots[order]:{},{order}));
}
function templateMotion86(deck){
  for(const slide of deck.slides){
    if(slide.objects.some(o=>o.entrance.preset!=="none"))continue;
    const subjects=slide.objects.filter(o=>L3(o)&&o.text.trim()||["image","table","chart"].includes(o.type))
      .sort((a,b)=>a.y-b.y||a.x-b.x);
    subjects.forEach((o,order)=>{
      const title=L3(o)&&o.role==="heading"&&order===0&&o.text.length<=50;
      o.entrance=kb({order,preset:title?"letterRise":L3(o)?"fade":"rise",
        start:order?"with":"auto",duration:title?620:320,delay:order?Math.min(110,Math.floor(950/subjects.length)):0});
    });
  }
  return deck;
}
function cue86(mode,o,order){
  const click=mode==="click"||!order;
  const preset=mode==="story"?(L3(o)?"letterRise":o.type==="image"?"zoom":"fade"):
    mode==="bounce"?(L3(o)?"letterBounce":"pop"):
    mode==="soft"?(L3(o)?"letterFade":"fade"):mode==="click"?"rise":mode;
  return kb({preset,order,start:click?"click":"with",duration:preset.startsWith("letter")?900:460,delay:click?0:160});
}
function present85ApplyPreset(mode){
  My();
  const ordered=visibleOrder86()||[];
  if(!ordered.length&&mode!=="none")return Yr("Auf dieser Folie ist kein Objekt sichtbar.");
  if(mode==="sort"){
    const before=pw(yt()).tracks.map(t=>t.object);
    if(!before.length)return Yr("Wähle zuerst eine Animation aus.");
    const groups=Pqe(pw(yt()).tracks);
    const rank=new Map(ordered.map((o,i)=>[o.id,i]));
    const position=g=>Math.min(...g.map(o=>rank.get(o.id)??Infinity));
    groups.sort((a,b)=>position(a)-position(b));
    en(()=>reorder86(before,groups.flat()));
    return Yr("Eingänge nach sichtbarer Position sortiert.");
  }
  en(()=>{
    for(const o of yt().objects)o.entrance=kb();
    if(mode!=="none")ordered.forEach((o,i)=>o.entrance=cue86(mode,o,i));
  });
  Yr(mode==="none"?"Eingänge entfernt.":"Vorlage angewendet. Der erste Klick startet die Animation.");
}
function setupPresets86(){
  const button=je("whole86"),menu=je("whole86-list"),legacy=je("slides-whole-preset");
  const options={fade:"Einblenden",rise:"Aufsteigen",story:"Buchstaben & Bilder",click:"Klick für Klick",
    soft:"Sanftes Auftauchen",bounce:"Springende Buchstaben",wipe:"Aufziehen",left:"Von links",zoom:"Heranzoomen",
    sort:"Nach Position sortieren",none:"Eingänge entfernen"};
  let timer,order,cleanup=[];
  function clear(){
    clearTimeout(timer);
    cleanup.splice(0).forEach(fn=>fn());
  }
  function preview(mode){
    clear();
    if(document.documentElement.dataset.motion==="reduce"||["sort","none"].includes(mode)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    timer=setTimeout(()=>{
      if(!menu.matches(":popover-open"))return;
      order??=visibleOrder86()||[];
      const nodes=new Map([...Xt.querySelectorAll(":scope > .slide-object")].map(node=>[node.dataset.id,node]));
      order.forEach((o,i)=>{
        const source=nodes.get(o.id);
        if(!source?.isConnected)return;
        // Never mutate the editable text or the document's history for a hover.
        const clone=source.cloneNode(true),visibility=source.style.visibility;
        clone.inert=true;
        clone.removeAttribute("id");
        clone.removeAttribute("data-id");
        clone.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));
        source.before(clone);
        source.style.visibility="hidden";
        cleanup.push(()=>{clone.remove();source.style.visibility=visibility});
        UCt(clone,{...o,entrance:cue86(mode,o,i)},i*(mode==="click"?450:160),0,false);
      });
    },110);
  }
  for(const [mode,label] of Object.entries(options)){
    const item=document.createElement("button");
    item.type="button";item.dataset.mode=mode;item.textContent=label;item.dataset.toolkitNoIcon="";
    item.addEventListener("pointerenter",()=>preview(mode));
    item.addEventListener("focus",()=>preview(mode));
    item.addEventListener("click",()=>{menu.hidePopover();present85ApplyPreset(mode)});
    menu.append(item);
  }
  menu.addEventListener("pointerleave",clear);
  menu.addEventListener("focusout",clear);
  menu.addEventListener("beforetoggle",e=>{
    button.setAttribute("aria-expanded",String(e.newState==="open"));
    clear();order=null;
  });
  button.addEventListener("click",e=>{
    if(menu.matches(":popover-open"))return menu.hidePopover();
    My();
    menu.showPopover({source:button});
    const rect=button.getBoundingClientRect();
    menu.style.left=Math.max(4,Math.min(innerWidth-menu.offsetWidth-4,rect.left))+"px";
    menu.style.top=Math.max(4,Math.min(innerHeight-menu.offsetHeight-4,rect.bottom+4))+"px";
    if(!e.detail)menu.firstChild.focus();
  });
  legacy.addEventListener("change",()=>{if(legacy.value)present85ApplyPreset(legacy.value);legacy.value=""});
}
setupPresets86();

function previewTemplate86(container,slide){
  if(!slide||matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="reduce")return;
  const nodes=new Map([...container.querySelectorAll(".slide-object")].map(node=>[node.dataset.id,node]));
  const plan=pw(slide);
  for(const {object,at,group} of plan.tracks){
    const node=nodes.get(object.id);
    if(node)UCt(node,object,at+group.previewAt,0,false);
  }
}
function describeTemplates86(catalog){
  const hints={
    slides:"Folien und Zeitabläufe in Present bearbeiten.",
    writer:"Gliederung und Tabellen an den eigenen Standard anpassen.",
    data:"Beispielwerte ersetzen und Formeln prüfen.",
    design:"Farben und einzelne Gestaltungselemente bearbeiten.",
    motion:"Ablauf in der Vorschau abspielen.",
    text:"Vor der Weitergabe die Live-Vorschau prüfen.",
    pdf:"Felder ausfüllen und eine Kopie sichern.",
    references:"Quellen vor dem Import prüfen.",
    invoice:"Vor dem Versand Absender und Kundendaten prüfen."
  };
  for(const [area,rows] of Object.entries(catalog)){
    if(!hints[area])continue;
    for(const row of rows){
      row.description=row.description.trim().replace(/\.?$/u,".")+" "+hints[area];
    }
  }
}
