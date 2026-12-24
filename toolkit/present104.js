// Group playback shares the Web Animation instances with the full timeline.
// A single playhead keeps short effects seekable after their own end time.
let cue104;
const group104 = je("group90"), slow104 = je("slow104");
function labelGroup104(){
  const state=cue104;
  const [icon,label]=!state?["play","Gruppe"]:state.finished?["reset","Wiederholen"]:state.running?["pause","Pause"]:["play","Fortsetzen"];
  group104.innerHTML=_t(icon)+label;
  group104.title=state?label+" · Gewählte Klickgruppe":"Gewählte Klickgruppe abspielen";
  slow104.setAttribute("aria-pressed",String(state?.rate===.25));
}
function release104(){
  if(!cue104)return;
  cancelAnimationFrame(cue104.frame);
  cue104=null;
  labelGroup104();
}
function seek104(clock,value){
  clock.elapsed=Math.min(clock.length,Math.max(0,value));
  for(const a of clock.effects)a.currentTime=clock.elapsed;
  const position=clock.origin+clock.elapsed;
  const slider=je("slides-timeline-time");
  slider.value=position;
  const label=Hl(position);
  je("slides-timeline-position").value=label;
  slider.setAttribute("aria-valuetext",label);
  je("slides-motion-sequence").style.setProperty("--preview-time",position/Math.max(1,Number(slider.max))*100+"%");
}
function run104(clock,play){
  cancelAnimationFrame(clock.frame);
  clock.running=play;
  clock.finished=clock.elapsed>=clock.length;
  labelGroup104();
  if(!play)return;
  const at=performance.now(),from=clock.elapsed;
  const tick=()=>{
    if(cue104!==clock||!clock.running)return;
    seek104(clock,from+(performance.now()-at)*clock.rate);
    if(clock.elapsed>=clock.length)run104(clock,false);
    else clock.frame=requestAnimationFrame(tick);
  };
  clock.frame=requestAnimationFrame(tick);
}
function start104(rate){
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
  for(const a of mD)a.pause();
  const clock=cue104={effects:mD,length:group.length,origin:group.previewAt,rate,elapsed:0};
  seek104(clock,0);
  run104(clock,true);
  je("slides-timeline-edit").hidden=false;
  yD?.();
}
group104.addEventListener("click",()=>{
  if(!cue104||cue104.finished)return start104(cue104?.rate||1);
  run104(cue104,!cue104.running);
});
slow104.addEventListener("click",()=>{
  if(!cue104)return start104(.25);
  const rate=cue104.rate===1?.25:1;
  if(cue104.finished)return start104(rate);
  cue104.rate=rate;
  run104(cue104,cue104.running);
});
labelGroup104();
slow104.innerHTML=_t("clock")+"Zeitlupe";
