// One transport clock for cue offsets, the slide timer and animated backgrounds.
// Keep the independent wall clock and the editor's undo history untouched.
const playback112=(()=>{
  let stopped=null,spent=0,warm=null;
  const held=new Map();
  const clock=()=>(stopped??performance.now())-spent;
  function show(paused){
    const button=document.getElementById("slides-present-pause112");
    if(!button)return;
    const label=paused?"Effekte fortsetzen":"Effekte pausieren";
    button.title=label+" (P)";
    button.setAttribute("aria-label",label);
    button.setAttribute("aria-pressed",String(paused));
    button.replaceChildren(kv(paused?"play":"pause"));
  }
  function freeze(stage){
    if(stopped===null)return;
    const effects=stage.getAnimations({subtree:true}).filter(a=>a.playState==="running");
    for(const a of effects)held.set(a,a.currentTime??0);
    for(const a of effects){
      a.pause();
      a.currentTime=held.get(a);
    }
  }
  function toggle(stages){
    if(stopped===null){
      stopped=performance.now();
      for(const stage of stages)freeze(stage);
    }else{
      spent+=performance.now()-stopped;stopped=null;
      for(const [a,at] of held){
        if(!a.effect?.target?.isConnected||a.playState==="idle"||a.playState==="finished")continue;
        a.play();
        // Hold each animation's original offset, including a negative delay.
        if(a.timeline?.currentTime!=null&&a.playbackRate)a.startTime=a.timeline.currentTime-at/a.playbackRate;
        else a.currentTime=at;
      }
      held.clear();
    }
    show(stopped!==null);
    document.dispatchEvent(new CustomEvent("kulinna:playback-pause112",{detail:{paused:stopped!==null}}));
  }
  function release(){
    warm=null;held.clear();spent=0;stopped=null;show(false);
  }
  function reduce(){
    return !!document.getElementById("slides-show-reduced112")?.checked||
      document.documentElement.dataset.motion==="reduce";
  }
  // Precompute only one visible slide's click plan. No hidden live iframe, video
  // or shader context is created before its slide is actually needed.
  function prepare(slide){
    const visible=mqe(slide);
    warm={slide,plan:pw(visible),elements:visible.objects,transition:slide.motion.transition,
      duration:slide.motion.duration,entrances:visible.objects.map(item=>item.entrance),frames:new Map()};
    if(warm.transition!=="none"&&!reduce()){
      const stage=document.getElementById("slides-present-stage");
      const distance=.12*(warm.transition==="rise"?stage.clientHeight:stage.clientWidth);
      for(const entering of [false,true]){
        frames("fade",entering,1,0);
        frames(warm.transition,entering,1,distance);
      }
    }
  }
  function frames(type,incoming,direction,width){
    if(!warm||direction<0||type!==warm.transition&&type!=="fade")return WFe(type,incoming,direction,width);
    const key=[type,incoming,direction,width].join("/");
    if(!warm.frames.has(key))warm.frames.set(key,WFe(type,incoming,direction,width));
    return warm.frames.get(key);
  }
  function plan(slide,nodes){
    if(!warm||warm.slide.id!==slide.id||warm.duration!==slide.motion.duration||
       warm.transition!==slide.motion.transition||warm.elements.length!==slide.objects.length||
       !warm.elements.every((item,i)=>item===slide.objects[i]&&nodes.has(item.id)&&item.entrance===warm.entrances[i]))return null;
    return warm.plan;
  }
  return {clock,toggle,freeze,release,reduce,prepare,plan,frames,get paused(){return stopped!==null}};
})();
