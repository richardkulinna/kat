// Coordinates use the deck's intrinsic pixel grid. Only geometry is inherited.
// Keep slide text, pictures, styling, effects and identity in the owning slide.
const keys131=["x","y","w","h"];
function objectMaster131(obj) {
  const box=obj.box131;
  if(obj.direct131===true)return {direct131:true};
  if(box && keys131.every(k=>Number.isFinite(box[k])))return {box131:Object.fromEntries(keys131.map(k=>[k,box[k]]))};
  return {};
}
function cleanMasters131(input,height){
  if(!Array.isArray(input))return {};
  const masters131=[];
  for(const entry of input.slice(0,100)){
    if(!Array.isArray(entry?.slots))continue;
    const slots=[];
    for(const slot of entry.slots.slice(0,64)){
      if(!['heading','body','image'].includes(slot?.role)||!keys131.every(k=>Number.isFinite(slot[k])))continue;
      const x=Math.max(0,Math.min(1188,slot.x)),y=Math.max(0,Math.min(height-12,slot.y));
      slots.push({role:slot.role,x,y,w:Math.max(12,Math.min(1200-x,slot.w)),h:Math.max(12,Math.min(height-y,slot.h))});
    }
    if(slots.length)masters131.push({name:String(entry.name||"Layout").slice(0,80),slots});
  }
  return masters131.length?{masters131}:{};
}
function readMaster131(layout,master,cx,cy,width,height){
  const bases=aD(master,"sp"),slots=[];
  for(const shape of [...aD(layout,"sp"),...aD(layout,"pic")]){
    const ph=gn(shape,"ph");
    if(!ph)continue;
    const base=AFe(ph,bases),type=$n(ph,"type")||"obj";
    const role=["title","ctrTitle"].includes(type)?"heading":["body","obj","subTitle"].includes(type)?"body":type==="pic"?"image":null;
    if(!role)continue;
    const tr=oD(gn(shape,"spPr"))||oD(gn(base,"spPr"));
    const off=gn(tr,"off"),ext=gn(tr,"ext");
    if(!off||!ext)continue;
    slots.push({role,x:Number($n(off,"x"))/cx*width,y:Number($n(off,"y"))/cy*height,
      w:Number($n(ext,"cx"))/cx*width,h:Number($n(ext,"cy"))/cy*height});
  }
  return {name:$n(gn(layout,"cSld"),"name")||"PowerPoint",slots};
}
function pages131(raw,count){
  const pages=new Set();
  for(const token of raw.split(',')){
    const match=/^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/.exec(token);
    if(!match)return null;
    const start=Number(match[1]),end=Number(match[2]||match[1]);
    if(start<1||start>end||end>count)return null;
    for(let i=start;i<=end;i++)pages.add(i-1);
  }
  return pages;
}
function applyMaster131(layout,pages){
  let changed=0,protectedCount=0;
  for(const index of pages){
    const slots=layout.slots.slice();
    for(const object of ze.slides[index].objects){
      if(object.generatedCaption||object.presentationInk||object.sourceElement)continue;
      const role=object.type==="image"?"image":object.type==="text"?object.role==="heading"?"heading":"body":null;
      if(object.direct131){protectedCount++;continue}
      const match=slots.findIndex(slot=>slot.role===role);
      if(match<0)continue;
      const [slot]=slots.splice(match,1);
      if(object.locked||object.group||object.styleLock103||
        object.box131&&keys131.some(k=>Math.abs(object.box131[k]-object[k])>.01)){
        protectedCount++;continue;
      }
      const {x,y,w,h}=slot;
      object.box131={x,y,w,h};
      Object.assign(object,object.box131);
      changed++;
    }
  }
  return {changed,protectedCount};
}
async function openMaster131(){
  const deck=ze,rev=ff;
  if(!deck?.slides?.length)return;
  const [width,height]=Xh[deck.aspect];
  const layouts=structuredClone(deck.masters131||[]);
  if(!layouts.length){
    layouts.push({name:"Titel mit Bild",slots:[
      {role:"heading",x:60,y:50,w:1080,h:height*.18},
      {role:"body",x:60,y:height*.32,w:510,h:height*.58},
      {role:"image",x:630,y:height*.32,w:510,h:height*.58}
    ]});
  }
  const action=await Kt("Folienmaster",[
    {message:"Beim Öffnen einer PPTX übernimmt Present die verwendeten Layouts. Gesperrte Objekte und individuelle Positionen aus PowerPoint bleiben geschützt."},
    {name:"layout",label:"Layout",options:layouts.map((m,i)=>({label:(i+1)+" · "+m.name,value:String(i)}))},
    {name:"slot",label:"Aktion",options:[{label:"Layout anwenden",value:"apply"},{label:"Platzhalter anpassen",value:"edit"}]},
    {name:"range",label:"Foliennummern, z. B. 1, 3–5",value:String(Jr+1),required:true}
  ],"Weiter");
  if(!action||ze!==deck||ff!==rev)return;
  const pages=pages131(action.range,deck.slides.length);
  if(!pages)return $r("Prüfe die Foliennummern. Diese Präsentation hat "+deck.slides.length+" Folien.");
  const layout=layouts[Number(action.layout)];
  if(!layout)return;
  if(action.slot==="edit"){
    const labels={heading:"Titel",image:"Bild",body:"Text"};
    const choice=await Kt("Platzhalter wählen",[{name:"index",label:"Bereich",options:layout.slots.map((s,i)=>({label:(i+1)+" · "+labels[s.role],value:String(i)}))}],"Weiter");
    if(!choice)return;
    const slot=layout.slots[Number(choice.index)];
    const edit=await Kt(labels[slot.role]+" anpassen",[
      {message:"Position und Größe in Pixeln auf "+width+" × "+height+"."},
      ...keys131.map((key,i)=>({name:key,label:["Links","Oben","Breite","Höhe"][i],type:"number",min:i<2?0:12,max:i%2?height:width,required:true,value:Math.round(slot[key])}))
    ],"Auf gewählte Folien anwenden");
    if(!edit)return;
    for(const key of keys131)slot[key]=Number(edit[key]);
    if(slot.x+slot.w>width||slot.y+slot.h>height)return $r("Der Platzhalter muss vollständig auf die Folie passen.");
  }
  if(ze!==deck||ff!==rev)return;
  let result;
  en(()=>{deck.masters131=layouts;result=applyMaster131(layout,pages)});
  $r(result.changed+" Objekte angepasst · "+result.protectedCount+" geschützt");
}
document.getElementById("slides-master131")?.addEventListener("click",openMaster131);
