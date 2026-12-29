"""Prepare the next visible click group independently in each Present surface."""


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"Present playback anchor {key[:90]}")
        bundle = bundle.replace(key, replacement, 1)

    # Reduced motion reveals the whole group on its intended click, including
    # delayed objects and interactive hotspots. Do not edit authored timings.
    edit('function UCt(t,e,n,r,i){let{duration:o,preset:a}=e.entrance;',
         '''function UCt(t,e,n,r,i,hold124){
    if(i)return;
    let{duration:o,preset:a}=e.entrance;''')
    edit('t.hasAttribute("data-cue-button")&&r<n){let f=t.animate(',
         'hold124!==true&&t.hasAttribute("data-cue-button")&&r<n){let f=t.animate(')
    edit('if(r>=n+o||i&&(r>=n||!n))return;if(!i&&L3(e)&&a.startsWith("letter")',
         '''if(r>=n+o)return;
    if(hold124===true&&a.startsWith("letter"))return;
    if(hold124&&hold124!==true&&hold124.delay===n&&hold124.entrance===e.entrance&&
       hold124.effect.target?.parentNode&&t.contains(hold124.effect.target)){
      const {animation}=hold124;
      const time=animation.timeline.currentTime;
      if(time!=null)animation.startTime=time-r;
      else {animation.play();animation.currentTime=r}
      return;
    }
    if(L3(e)&&a.startsWith("letter")''')
    edit('h=s.animate(d,{duration:i?1:o,delay:n,easing:u?"linear":"ease-out",fill:u?"both":"backwards"});',
         '''options124={duration:o,delay:n,easing:u?"linear":"ease-out",fill:u?"both":"backwards"};
    if(hold124===true){
      const win=s.ownerDocument.defaultView;
      if(!win?.KeyframeEffect||!win.Animation)return;
      const effect=new win.KeyframeEffect(s,d,options124);
      return {delay:n,entrance:e.entrance,effect,animation:new win.Animation(effect,s.ownerDocument.timeline)};
    }
    let h=s.animate(d,options124);''')
    edit('''function a(s,l,c=0){for(let{object:u,at:d,onset104}of s.tracks){let h=i.get(u.id);delete h.dataset.cueHidden,h.removeAttribute("aria-hidden"),UCt(h,u,n?d+l:onset104,c,o)}}if(n)return{groups:r.groups,undo(id){''',
         PREPARE + '''function a(s,l,c=0){
      for(let{object:u,at:d,onset104}of s.tracks){
        const h=i.get(u.id),ready=next124.get(h);
        next124.delete(h);
        delete h.dataset.cueHidden;
        h.removeAttribute("aria-hidden");
        UCt(h,u,n?d+l:onset104,c,o,ready);
      }
      if(s.type!=="auto")queue124();
    }
    if(n)return{groups:r.groups,undo(id){''')
    edit('''            for(const {object} of group.tracks){
                const node=i.get(object.id);
                if(!node)continue;
                for(const effect of node.getAnimations({subtree:true})){
                    if(!("animationName" in effect)&&!("transitionProperty" in effect))effect.cancel();
                }
                node.dataset.cueHidden="";
                node.setAttribute("aria-hidden","true");
            }
         },play(s,l){''',
         '''            // Snapshot every target before changing visibility. Mixing
            // getAnimations() with DOM writes forces a layout per object.
            const nodes=group.tracks.map(({object})=>i.get(object.id)).filter(Boolean);
            const animations=nodes.flatMap(node=>node.getAnimations({subtree:true}));
            for(const effect of animations){
              if(!("animationName" in effect)&&!("transitionProperty" in effect))effect.cancel();
            }
            for(const node of nodes){
              node.dataset.cueHidden="";
              node.setAttribute("aria-hidden","true");
            }
            queue124();
         },play(s,l){''')
    return header, bundle


PREPARE = r'''
    // WAAPI constructors leave an animation idle. No opacity, timeline, cue
    // event or editing model is changed until the real click. Keep every
    // target in its own document to prevent cross-window animation clocks.
    const next124=new WeakMap();
    const live124=n&&!o&&(t.id==="slides-present-stage"||t.ownerDocument!==document);
    let queued124=false;
    function prepare124(){
      queued124=false;
      if(!live124||!t.isConnected||t.ownerDocument.defaultView?.closed)return;
      let clicks=0,budget=24;
      for(const group of r.groups){
        if(group.type==="auto"||!group.tracks.length)continue;
        const first=i.get(group.tracks[0].object.id);
        if(!first?.hasAttribute("data-cue-hidden"))continue;
        if(group.type==="click"&&++clicks>2)break;
        for(const {object,at} of group.tracks){
          if(--budget<0)return;
          const node=i.get(object.id);
          if(!node||!t.contains(node)||next124.has(node))continue;
          const image=node.querySelector("img");
          if(image&&!image.complete&&image.decode)image.decode().catch(()=>{});
          try{
            const prepared=UCt(node,object,at,0,false,true);
            if(prepared)next124.set(node,prepared);
          }catch{ /* Unsupported effects still use Element.animate on click. */ }
        }
      }
    }
    function queue124(){
      if(!live124||queued124)return;
      queued124=true;
      if(window.requestIdleCallback)requestIdleCallback(prepare124,{timeout:100});
      else setTimeout(prepare124,16);
    }
    prepare124();
    '''
