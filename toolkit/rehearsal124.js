  const segmentButton124=Fp("record-segment124");
  const seconds124=ms=>(ms/1000).toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:3})+" s";
  segmentButton124.onclick=()=>timeline124();
  function timeline124(){
    if(presenter.active||session||!getDeck().route112?.length)return;
    const deck=getDeck(),visits=deck.route112,baseline=JSON.stringify(visits);
    const slides=new Map(deck.slides.map((slide,index)=>[slide.id,{slide,index}]));
    const redraw=[],events=[],counts=new Map(),plans=new Map(),latest=new Map();
    const dialog=Po("dialog");
    dialog.id="segment124";
    dialog.setAttribute("aria-labelledby","segment124-title");
    dialog.innerHTML=`
      <header><h2 id="segment124-title">Abschnitt proben</h2><button aria-label="Schließen" data-close></button></header>
      <p data-hint>Markiere den ersten und letzten Klick. Eine Überschneidung zeigt gleichzeitig laufende Effekte.</p>
      <div data-timeline role="group" aria-label="Klickfolge der letzten Probe"></div>
      <p role="status"></p>
      <footer>
        <button data-discard hidden>Verwerfen</button><button data-preview>Abschnitt abspielen</button>
        <button data-record>Neu proben</button><button data-apply hidden>Zeitpunkte übernehmen</button>
      </footer>`;
    const get=key=>dialog.querySelector("[data-"+key+"]");
    const timeline=get("timeline"),hint=get("hint"),feedback=dialog.querySelector("[role=status]");
    const preview=get("preview"),record=get("record"),apply=get("apply"),discard=get("discard"),close=get("close");
    for(const [button,icon] of [[preview,"play"],[record,"repeat-2"],[apply,"check"],[discard,"undo-2"],[close,"x"]])button.prepend(kv(icon));
    const explanation=hint.textContent;
    const grid=Po("div","","columns124");
    for(const name of ["Von","Bis","Klickfolge","Zeit auf der Folie"])grid.append(Po("strong",name));
    timeline.append(grid);
    for(const [visit,take] of visits.entries()){
      const {slide,index}=slides.get(take.id)??{};
      const count=(counts.get(take.id)||0)+1;
      counts.set(take.id,count);latest.set(take.id,visit);
      if(slide&&!plans.has(slide))plans.set(slide,pw(mqe(slide)));
      const plan=plans.get(slide);
      const groups=new Map((plan?.groups||[]).map(g=>[g.id,g]));
      const local=[];
      const title=Po("h3",(slide?"Folie "+(index+1):"Entfernte Folie")+
        (count>1?" · Besuch "+count:"")+(slide?.hidden?" · ausgeblendet":"")+" · "+seconds124(take.duration));
      timeline.append(title);
      function event(cue,n){
        const group=cue&&groups.get(cue.id),at=cue?cue.at:take.duration;
        const obj=group?.tracks[0]?.object;
        const name=cue?(cue.undo?"Zurück · ":"")+
           (obj?String(obj.text||wc(obj,slide.objects)).trim().slice(0,72)||"Effekt":"Effekt fehlt"):"Folienende";
        const step={visit,index,n,at,cue,number:events.length,name,span:0,
          blocked:!slide||slide.hidden||!!cue&&!group};
        local.push(step);events.push(step);
      }
      take.cues.forEach(event);event(null,take.cues.length);
      for(const step of local){
        const row=step.row=Po("div","","row124");
        row.dataset.event124=String(step.number);
        for(const boundary of ["from","to"]){
          const label=Po("label"),input=step[boundary]=Po("input");
          input.type="radio";input.name=boundary+"124";input.value=String(step.number);
          input.disabled=step.blocked;
          input.setAttribute("aria-label",(boundary==="from"?"Von":"Bis")+" · "+(step.number+1)+" · "+step.name);
          input.onchange=()=>{
            if(boundary==="from"){first=step.number;last=Math.max(first,last)}
            else{last=step.number;first=Math.min(first,last)}
            reset124();
          };
          label.append(input);row.append(label);
        }
        const label=Po("span",(step.number+1)+". "+step.name);
        step.label=label;step.badge=Po("small","Gleichzeitig","overlap124");
        const box=Po("div","","time124");
        step.time=Po("span",seconds124(step.at));box.append(step.time);
        const lane=Po("div","","lane124"),bar=Po("i");
        step.bar=bar;
        lane.append(bar);box.append(lane);row.append(label,box);timeline.append(row);
      }
      const oldTitle=title.textContent;
      function paint(times){
        const at=step=>times?.[step.number-first]??step.at;
        const limit=at(local.at(-1)),scale=local.reduce((max,s)=>Math.max(max,at(s)),limit);
        title.textContent=oldTitle+(limit===take.duration?"":" → "+seconds124(limit));
        // Each repeat is its own run. Stop its tracks at the very next undo
        // for that group, or on leaving the slide, whichever occurs first.
        const undoAt=new Map(),effects=[];
        for(let i=local.length-1;i>=0;i--){
          const step=local[i],cue=step.cue;
          step.overlap=false;
          let span=0;
          if(cue?.undo)undoAt.set(cue.id,at(step));
          else if(cue){
            const stop=Math.min(limit,undoAt.get(cue.id)??limit);
            for(const track of groups.get(cue.id)?.tracks||[]){
              const start=at(step)+track.at,end=Math.min(stop,start+track.object.entrance.duration);
              if(end<=start)continue;
              effects.push({start,end,step});
              span=Math.max(span,end-at(step));
            }
          }
          if(!times)step.span=span;
          step.bar.style.left=(100*at(step)/scale)+"%";
          step.bar.style.width=(100*span/scale)+"%";
        }
        effects.sort((a,b)=>a.start-b.start);
        let longest;
        for(const effect of effects){
          if(longest&&longest.end>effect.start)longest.step.overlap=effect.step.overlap=true;
          if(!longest||longest.end<effect.end)longest=effect;
        }
        for(const step of local){
          if(step.overlap)step.label.append(step.badge);else step.badge.remove();
          step.bar.toggleAttribute("data-overlap",step.overlap);
        }
      }
      redraw.push(paint);
    }
    let first=events.findIndex(step=>!step.blocked),last=events.findLastIndex(step=>!step.blocked);
    if(first<0){report("Für diese Probe fehlen die sichtbaren Folien.");return}
    let candidate,valid=false,running=false;
    const selected=()=>events.slice(first,last+1);
    const unchanged=()=>getDeck()===deck&&deck.route112===visits&&JSON.stringify(visits)===baseline&&
      selected().every(step=>deck.slides[step.index]?.id===visits[step.visit].id&&!deck.slides[step.index].hidden);
    function reset124(){
      if(candidate!==null)redraw.forEach(paint=>paint());
      candidate=null;valid=false;
      events[first].from.checked=true;events[last].to.checked=true;
      for(const step of events){
        step.row.toggleAttribute("data-selected",step.number>=first&&step.number<=last);
        step.time.textContent=seconds124(step.at);
      }
      const blocked=selected().some(step=>step.blocked);
      apply.hidden=discard.hidden=true;preview.hidden=false;
      preview.disabled=record.disabled=blocked;
      feedback.textContent=blocked?"Im Abschnitt fehlen sichtbare Folien oder Effekte. Wähle andere Grenzen.":
        "Schritt "+(first+1)+(first===last?"":" bis "+(last+1))+" · "+selected().filter(s=>s.overlap).length+" mit Überlappung";
      hint.textContent=explanation;
    }
    function finish124(times,error){
      running=false;
      reset124();segmentButton124.setAttribute("aria-expanded","true");
      dialog.showModal();
      if(error){feedback.textContent=error;return}
      if(!times)return;
      candidate=times;redraw.forEach(paint=>paint(times));
      const end=events[last];
      const next=events[last+1];
      valid=!next||next.visit!==end.visit||times.at(-1)<=next.at;
      selected().forEach((step,i)=>step.time.textContent=seconds124(step.at)+" → "+seconds124(times[i]));
      hint.textContent="Prüfe die neuen Zeitpunkte. Die Klickfolge und alle Schritte außerhalb deiner Auswahl bleiben erhalten.";
      preview.hidden=true;apply.hidden=discard.hidden=false;apply.disabled=!valid;
      feedback.textContent=valid?"Neue Probe bereit. Noch nicht gespeichert.":
        "Deine Probe reicht über den nächsten festen Zeitpunkt ("+seconds124(next.at)+") hinaus. Probe kürzer oder erweitere den Abschnitt.";
      events[first].row.scrollIntoView({block:"nearest"});
      (valid?apply:record).focus({preventScroll:true});
    }
    function begin124(capture){
      if(running||!unchanged()){feedback.textContent="Die Präsentation wurde geändert. Öffne den Abschnitt erneut.";return}
      const steps=selected();
      const controller=new AbortController(),{signal}=controller;
      let pos=0,clock,base=0,timer,pending=true,done=false,error="",ending=false;
      const times=[];
      running=true;dialog.close();segmentButton124.setAttribute("aria-expanded","false");
      function command(action,elapsed=0){
        show.executing124=true;show.elapsed124=elapsed;
        try{return action()}finally{delete show.elapsed124;delete show.executing124}
      }
      function fire(cue,elapsed=0){
        return command(()=>presenter.applyRecordedCue(cue.id,cue.undo),elapsed);
      }
      function fail(){
        error="Ein aufgezeichneter Effekt fehlt. Es wurden keine Zeiten geändert.";show.close();
      }
      function schedule(){
        clearTimeout(timer);
        if(!show.open||clock.paused||done)return;
        if(ending){timer=setTimeout(()=>show.close(),Math.max(1,ending-clock.read()));return}
        const step=steps[pos];
        status.textContent=(capture?"Neu proben":"Wiedergabe")+" · "+(pos+1)+"/"+steps.length+" · "+step.name;
        if(!capture)timer=setTimeout(advance,Math.max(0,step.at-base-clock.read()));
      }
      function ready(index){
        if(!pending||!show.open)return;
        const step=steps[pos];
        if(!step||index!==step.index){fail();return}
        pending=false;
        const prior=visits[step.visit].cues.slice(0,step.n);
        base=prior.at(-1)?.at||0;
        // Build the state before the cut without replaying earlier motion or
        // announcing artificial clicks to audience/rehearsal listeners.
        show.preparing124=true;
        try{
          const past=plans.get(deck.slides[index]);
          for(const cue of prior)if(!fire(cue,(past?.total||0)+1)){fail();return}
        }finally{delete show.preparing124}
        clock=clock112();schedule();
      }
      function advance(){
        if(!show.open||pending||!clock||clock.paused||ending||done)return;
        const step=steps[pos];
        const at=Math.min(864e5,Math.round(base+clock.read()));
        times.push(step.cue?at:Math.max(1,at));
        if(step.cue&&!fire(step.cue)){fail();return}
        if(++pos===steps.length){
          const hold=step.cue&&!playback112.reduce()&&!matchMedia("(prefers-reduced-motion: reduce)").matches?
            Math.min(step.span,1800):0;
          if(hold>0){
            ending=clock.read()+hold;
            status.textContent="Abschnitt beendet";
            schedule();
          }else show.close();
          return;
        }
        if(steps[pos].visit!==step.visit){
          pending=true;
          if(!command(()=>presenter.goToSlide(steps[pos].index)))fail();
        }else schedule();
      }
      show.step124=direction=>{if(capture&&direction>0)advance()};
      show.addEventListener("kulinna:presenter-render",e=>ready(e.detail.index),{signal});
      document.addEventListener("kulinna:playback-pause112",({detail})=>{
        if(!clock||!show.open)return;
        clock.pause(detail.paused);
        if(detail.paused)clearTimeout(timer);else schedule();
      },{signal});
      function stop(){
        if(done)return;
        done=true;clearTimeout(timer);controller.abort();delete show.step124;
        status.hidden=true;delete show.dataset.rehearsal;
        finish124(capture&&times.length===steps.length&&!error?times:null,error);
      }
      show.addEventListener("kulinna:presenter-close",stop,{signal,once:true});
      status.hidden=false;show.dataset.rehearsal=capture?"record":"play";
      presenter.open(steps[0].index);
      if(!presenter.active)stop();
    }
    close.onclick=()=>dialog.close();
    discard.onclick=reset124;
    preview.onclick=()=>begin124(false);
    record.onclick=()=>begin124(true);
    apply.onclick=()=>{
      if(!candidate||!valid||!unchanged()){feedback.textContent="Die Präsentation wurde geändert. Öffne den Abschnitt erneut.";return}
      const next=visits.slice(),changes=new Set();
      selected().forEach((step,i)=>{
        if(!changes.has(step.visit)){
          next[step.visit]={...visits[step.visit],cues:visits[step.visit].cues.slice()};
          changes.add(step.visit);
        }
        const take=next[step.visit];
        if(step.cue)take.cues[step.n]={...step.cue,at:candidate[i]};
        else take.duration=candidate[i];
      });
      commit(()=>{
        deck.route112=next;
        for(const index of changes){
          const {id,...take}=next[index];
          if(latest.get(id)===index)slides.get(id).slide.rehearsal=take;
        }
      });
      dialog.close();update();report("Zeitpunkte für den gewählten Abschnitt übernommen.");
    };
    dialog.onclose=()=>{
      if(running||dialog.open)return;
      dialog.remove();segmentButton124.setAttribute("aria-expanded","false");
      segmentButton124.focus({preventScroll:true});
    };
    reset124();segmentButton124.setAttribute("aria-expanded","true");
    document.body.append(dialog);dialog.showModal();
  }
