// Keep the most recent ordered performance alongside the existing per-slide
// takes. Repeated visits can have different cues. No audio or external storage.
function readRoute112(entries,slides) {
  if(!Array.isArray(entries))return {};
  const ids=new Set(slides.map(s=>s.id)),route=[];
  for(const entry of entries){
    if(!ids.has(entry?.id))continue;
    const take=eae(entry);
    if(take)route.push({id:entry.id,...take});
  }
  return route.length?{route112:route}:{};
}

// Monotonic clock shared by the two players. Pausing never advances a cue.
function clock112(){
  let origin=performance.now(),pausedAt;
  return {
    read(){return (pausedAt??performance.now())-origin},
    get paused(){return pausedAt!=null},
    pause(value){
      if(value===this.paused)return;
      const now=performance.now();
      if(value)pausedAt=now;
      else {origin+=now-pausedAt;pausedAt=null}
    }
  };
}

function BNe({presenter,getDeck,getIndex,commit,report}){
  const show=Fp("presentation"),status=Fp("rehearsal-state"),last=Fp("record-last112");
  let session;
  function route(latest){
    const deck=getDeck();
    if(!latest)return deck.slides.flatMap((s,index)=>s.hidden||!s.rehearsal?[]:[{index,...s.rehearsal}]);
    const positions=new Map(deck.slides.map((s,i)=>[s.id,s.hidden?-1:i]));
    return (deck.route112||[]).flatMap(take=>{
      const index=positions.get(take.id);
      return index>=0?[{index,...take}]:[];
    });
  }
  function update(){
    const deck=getDeck(),current=deck.slides[getIndex()],items=route(false),latest=route(true);
    Fp("record-summary").textContent="Folie "+(getIndex()+1)+" · "+
      (current.rehearsal?Hl(current.rehearsal.duration)+" · "+current.rehearsal.cues.length+" Klicks":"keine Aufnahme");
    Fp("record-total").textContent=items.length?items.length+(items.length===1?" Folie · ":" Folien · ")+Hl(items.reduce((sum,e)=>sum+e.duration,0)):"";
    last.disabled=!latest.length;
    last.title=latest.length?"Mit Foliensprüngen wiederholen · "+Hl(latest.reduce((sum,e)=>sum+e.duration,0)):"Nimm zuerst eine Probe auf.";
    Fp("record-play").disabled=!items.length;
    Fp("record-clear").disabled=!current.rehearsal;
    Fp("record-from-start").disabled=!deck.slides.some(s=>!s.hidden);
    Fp("record-from-current").disabled=current.hidden;
  }
  function finishSlide(s){
    if(!s.record||!s.slide)return;
    const take=eae({duration:Math.max(1,s.clock.read()-s.start),cues:s.cues});
    s.takes.push({id:s.slide.id,...take});
  }
  function tick(s){
    if(session!==s||!show.open||s.clock.paused)return;
    const step=s.plan[s.pos];
    const elapsed=s.clock.read()-s.start;
    while(s.cue<step.cues.length&&step.cues[s.cue].at<=elapsed){
      const cue=step.cues[s.cue++];
      presenter.applyRecordedCue(cue.id,cue.undo);
    }
    if(elapsed>=step.duration){
      if(++s.pos>=s.plan.length){show.close();return}
      // Preserve absolute deadlines even if a frame was expensive.
      s.start+=step.duration;
      s.cue=0;
      const next=s.plan[s.pos];
      if(next.index===presenter.index){
        // A hidden or deleted slide can bring two visits together.
        for(const cue of [...s.played].reverse())presenter.applyRecordedCue(cue,true);
        s.played.clear();
        s.timer=setTimeout(()=>tick(s),0);
      }else if(!presenter.goToSlide(next.index))show.close();
      return;
    }
    const due=step.cues[s.cue]?.at??step.duration;
    s.timer=setTimeout(()=>tick(s),Math.max(1,s.start+due-s.clock.read()));
  }
  document.addEventListener("kulinna:playback-pause112",({detail})=>{
    const s=session;
    if(!s?.clock||!show.open||s.clock.paused===detail.paused)return;
    s.clock.pause(detail.paused);
    clearTimeout(s.timer);
    if(!s.record&&!detail.paused)tick(s);
  });
  show.addEventListener("kulinna:presenter-render",({detail})=>{
    const s=session;
    if(!s||!show.open)return;
    const slide=s.deck.slides[detail.index];
    if(s.slide===slide)return;
    clearTimeout(s.timer);
    finishSlide(s);
    s.clock??=clock112();
    s.slide=slide;s.cues=[];s.played.clear();
    if(s.record)s.start=s.clock.read();
    else{
      if(s.plan[s.pos]?.index!==detail.index){
        // Manual navigation during playback seeks to the selected slide.
        const position=s.plan.findIndex(item=>item.index===detail.index);
        if(position<0){show.close();return}
        s.pos=position;s.start=s.clock.read();
      }
      s.cue=0;
      s.timer=setTimeout(()=>tick(s),0);
    }
  });
  show.addEventListener("kulinna:presenter-cue",({detail:{id,undo}})=>{
    const s=session;
    if(!s?.slide)return;
    if(!s.record){if(undo)s.played.delete(id);else s.played.add(id);return}
    s.cues.push({id,undo,at:Math.round(s.clock.read()-s.start)});
  });
  show.addEventListener("kulinna:presenter-close",()=>{
    const s=session;
    if(!s)return;
    finishSlide(s);
    clearTimeout(s.timer);
    session=null;status.hidden=true;delete show.dataset.rehearsal;
    if(s.record&&s.deck===getDeck()&&s.takes.length){
      commit(()=>{
        const byId=new Map(s.takes.map(({id,...take})=>[id,take]));
        for(const slide of s.deck.slides)if(byId.has(slide.id))slide.rehearsal=byId.get(slide.id);
        s.deck.route112=s.takes;
      });
      report("Probe mit Klickabständen und Foliensprüngen im Entwurf gespeichert.");
    }
    update();
  });
  function start(record,from=0,plan=[]){
    if(presenter.active||from<0)return;
    session={record,deck:getDeck(),plan,pos:0,start:0,cue:0,takes:[],played:new Set()};
    status.textContent=record?"Aufnahme · Folien und Klicks":"Probe wird abgespielt";
    status.hidden=false;show.dataset.rehearsal=record?"record":"play";
    presenter.open(from);
    if(!presenter.active){session=null;status.hidden=true;delete show.dataset.rehearsal}
  }
  function play(latest){
    const plan=route(latest);
    if(plan.length)start(false,plan[0].index,plan);
  }
  Fp("record-from-start").addEventListener("click",()=>start(true));
  Fp("record-from-current").addEventListener("click",()=>start(true,getIndex()));
  last.addEventListener("click",()=>play(true));
  Fp("record-play").addEventListener("click",()=>play(false));
  Fp("record-clear").addEventListener("click",()=>{
    const deck=getDeck(),slide=deck.slides[getIndex()];
    if(slide.rehearsal)commit(()=>{
      delete slide.rehearsal;
      if(deck.route112)deck.route112=deck.route112.filter(t=>t.id!==slide.id);
    });
  });
  return update;
}

function readMotion112(take,limit){
  if(!Array.isArray(take?.cues)||!Number.isFinite(take.duration)||take.duration<=0)return {};
  let end=0,at=0;
  const cues=[];
  for(const cue of take.cues){
    if(!Number.isFinite(cue?.at)||cue.at<at||cue.at>take.duration||
      !Number.isFinite(cue.end)||cue.end<=end||cue.end>limit)return {};
    at=cue.at;end=cue.end;
    cues.push({at,end});
  }
  return cues.length?{take112:{cues,duration:take.duration}}:{};
}

function openMotion112(){
  El(true);
  const entry=Ue,project=qt();
  const ends=new Set([project.duration]);
  for(const layer of project.layers)if(!layer.hidden)
    for(const frame of layer.keyframes)if(frame.time>0&&frame.time<=project.duration)ends.add(frame.time);
  for(const frame of project.studio72?.frames||[])if(frame.time>0&&frame.time<=project.duration)ends.add(frame.time);
  const stops=[...ends].sort((a,b)=>a-b);
  const dialog=document.createElement("dialog");
  dialog.id="rehearsal112";
  dialog.setAttribute("aria-labelledby","rehearsal112-title");
  dialog.innerHTML=`
    <header><h2 id="rehearsal112-title">Probelauf</h2><button type="button" data-close>Schließen</button></header>
    <p>Klicke bei der Aufnahme auf die Vorschau, um bis zum nächsten Keyframe zu spielen. Jeder Klick zählt. Pausen werden ausgelassen.</p>
    <button type="button" data-preview aria-label="Bis zum nächsten Keyframe abspielen"><canvas></canvas></button>
    <div role="status"></div>
    <footer>
      <button type="button" data-record>Aufnehmen</button>
      <button type="button" data-play>Probe abspielen</button>
      <button type="button" data-delete>Probe löschen</button>
      <button type="button" data-next>Weiter</button>
      <button type="button" data-pause>Pause</button>
      <button type="button" data-stop>Übernehmen</button>
    </footer>`;
  const get=key=>dialog.querySelector("[data-"+key+"]");
  const canvas=dialog.querySelector("canvas"),summary=dialog.querySelector("[role=status]");
  const reduced=document.getElementById("motion-reduced112")?.checked;
  let run,raf,position=0,lastDraw=-1,saved=readMotion112(project.take112,project.duration).take112;

  function draw(time,force=false){
    position=gp(time,project);
    if(!force&&position===lastDraw)return;
    lastDraw=position;
    vp(canvas,project,position,{maxEdge:1080,invalidate:()=>{if(dialog.open)draw(position,true)}});
  }
  function update(){
    const record=run?.record,count=run?.index||0,paused=run?.clock.paused;
    for(const id of ["record","play","delete"])get(id).hidden=!!run;
    for(const id of ["pause","stop"])get(id).hidden=!run;
    get("next").hidden=!record;
    get("play").disabled=get("delete").disabled=!saved;
    get("preview").disabled=get("next").disabled=!record||paused||count>=stops.length;
    get("pause").textContent=paused?"Fortsetzen":"Pause";
    get("stop").textContent=record?"Übernehmen":"Stopp";
    get("stop").disabled=!!record&&!count;
    get("close").textContent=record?"Abbrechen":"Schließen";
    summary.textContent=run?((paused?"Pause":record?"Aufnahme":"Wiedergabe")+" · "+count+" von "+
      (record?stops.length:run.cues.length)+(record&&count===stops.length?" · Alle Abschnitte gestartet":"")):
      saved?saved.cues.length+(saved.cues.length===1?" Klick":" Klicks")+" · "+Hl(saved.duration)+" · Im Projekt gespeichert":
      stops.length+(stops.length===1?" Abschnitt":" Abschnitte")+" · Noch keine Probe";
  }
  function reset(){
    cancelAnimationFrame(raf);run=null;update();
  }
  function tick(){
    if(!run||!dialog.open||run.clock.paused)return;
    const time=run.clock.read();
    const before=run.index;
    while(run.index<run.cues.length&&run.cues[run.index].at<=time)run.index++;
    if(run.index!==before)update();
    const cue=run.cues[run.index-1];
    if(cue){
      const start=run.cues[run.index-2]?.end||0;
      draw(reduced?cue.end:Math.min(cue.end,start+Math.min(time,run.duration)-cue.at));
    }
    if(!run.record&&time>=run.duration){reset();return}
    if(!run.record||(cue&&position<cue.end&&!reduced))raf=requestAnimationFrame(tick);
  }
  function begin(record){
    if(run||(!record&&!saved))return;
    draw(0);
    run={record,index:0,cues:record?[]:saved.cues,duration:record?Infinity:saved.duration,clock:clock112()};
    update();tick();
    (record?get("preview"):get("pause")).focus({preventScroll:true});
  }
  function advance(){
    if(!run?.record||run.clock.paused||run.cues.length>=stops.length)return;
    run.cues.push({at:Math.floor(run.clock.read()),end:stops[run.cues.length]});
    cancelAnimationFrame(raf);tick();
  }
  function change(take){
    if(entry!==Ue||project!==qt()){dialog.close();return}
    saved=take;
    Mo(p=>{if(take)p.take112=take;else delete p.take112});
    reset();
  }
  get("record").onclick=()=>begin(true);
  get("play").onclick=()=>begin(false);
  get("preview").onclick=get("next").onclick=advance;
  get("stop").onclick=()=>{
    if(!run?.record){reset();return}
    if(run.cues.length)change({duration:Math.max(1,Math.ceil(run.clock.read())),cues:run.cues});
  };
  get("pause").onclick=()=>{
    run.clock.pause(!run.clock.paused);
    cancelAnimationFrame(raf);update();tick();
  };
  get("delete").onclick=()=>change(null);
  get("close").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>{cancelAnimationFrame(raf);dialog.remove()},{once:true});
  dialog.addEventListener("keydown",event=>event.stopPropagation());
  document.body.append(dialog);update();dialog.showModal();draw(0);
  Wm(project).then(()=>{if(dialog.open)draw(position,true)}).catch(()=>{});
}
