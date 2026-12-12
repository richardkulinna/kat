const toolkitMotion72=(()=>{
  // Offsets and distances are measured in scene pixels, time in milliseconds.
  const ranges={
    x:["Kamera X",-3000,3000,0],y:["Kamera Y",-3000,3000,0],z:["Kamera Z",-2400,1000,0],
    yaw:["Schwenken (°)",-40,40,0],pitch:["Neigen (°)",-40,40,0],
    focus:["Fokusebene",-900,4000,0],aperture:["Tiefenunschärfe",0,28,0],
    shutter:["Verschlusswinkel (°)",0,360,0],bpm:["Tempo (BPM)",30,240,120],
    depth:["Tiefe Z",-900,4000,0],beat:["Puls (%)",0,80,0],
    tracking:["Laufweite (px)",-8,40,0,.5],leading:["Zeilenhöhe",.6,3,1.21,.01],weight:["Schriftstärke",100,900,700,100]
  };
  const cameraKeys=["x","y","z","yaw","pitch","focus","aperture"];
  const projectKeys=[...cameraKeys,"shutter","bpm"];
  const layerKeys=["depth","beat","tracking","leading","weight"];
  const numeric=(src,keys)=>Object.fromEntries(keys.map(k=>{
    const [,lo,hi,def]=ranges[k];
    return [k,Ka(src?.[k],lo,hi,def)];
  }));
  function camera(src){
    if(!src||typeof src!=="object")return {};
    const frames=Array.isArray(src.frames)?src.frames.slice(0,120).map(f=>({
      time:Ka(f?.time,0,3600000,0),...numeric(f,cameraKeys)
    })).sort((a,b)=>a.time-b.time):[];
    return {studio72:{...numeric(src,projectKeys),frames}};
  }
  function layer(src){
    if(!src||typeof src!=="object")return {};
    return {studio72:{...numeric(src,layerKeys),parent:Lje(src.parent)?src.parent:"",master:Lje(src.master)?src.master:""}};
  }
  function curve(v){
    return Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)?{curve72:v.map(n=>Math.max(0,Math.min(1,n)))}:{};
  }
  function ease(key,time){
    if(!key.curve72)return z3t(key.ease,time);
    const [x1,y1,x2,y2]=key.curve72;
    const bez=(p,q,u)=>3*(1-u)**2*u*p+3*(1-u)*u*u*q+u**3;
    let lo=0,hi=1;
    for(let i=0;i<16;i++){
      const mid=(lo+hi)/2;
      if(bez(x1,x2,mid)<time)lo=mid;else hi=mid;
    }
    return time===0||time===1?time:bez(y1,y2,(lo+hi)/2);
  }
  function cameraAt(p,time){
    const c=p.studio72;
    if(!c?.frames?.length)return c;
    let a={...c,time:0};
    for(const b of c.frames){
      if(b.time===time)return b;
      if(b.time>time){
        const t=z3t("smooth",(time-a.time)/(b.time-a.time));
        const values={};
        for(const k of cameraKeys)values[k]=a[k]+(b[k]-a[k])*t;
        return values;
      }
      a=b;
    }
    return a;
  }
  function world(p,l,time,draft,level=0){
    const v=l.studio72;
    const result={...(draft?.id===l.id?draft.pose:Za(l,time)),depth:v?.depth||0};
    if(v?.beat){
      const phase=time*(p.studio72?.bpm||120)/60000%1;
      result.scale*=1+v.beat/100*Math.exp(-phase*9);
    }
    const parent=v?.parent&&level<24&&p.layers.find(a=>a.id===v.parent&&a!==l);
    if(parent){
      const base=Za(parent,0),now=world(p,parent,time,draft,level+1);
      const turn=now.angle-base.angle,rad=turn*Math.PI/180,scale=now.scale/(base.scale||100);
      const x=result.x-base.x,y=result.y-base.y;
      result.x=now.x+(x*Math.cos(rad)-y*Math.sin(rad))*scale;
      result.y=now.y+(x*Math.sin(rad)+y*Math.cos(rad))*scale;
      result.scale*=scale;result.angle+=turn;result.depth+=now.depth;
      result.opacity*=now.opacity/100;
    }
    return result;
  }
  function pose(p,l,time,draft){
    if(!p.studio72&&!l.studio72)return draft?.id===l.id?draft.pose:Za(l,time);
    const v=world(p,l,time,draft);
    const c=cameraAt(p,time);
    if(!c&&!v.depth)return v;
    // A pinhole camera projects the world-space centres of flat, front-facing layers.
    const [w,h]=Cs[p.format],lens=Math.max(w,h);
    const yaw=(c?.yaw||0)*Math.PI/180,pitch=(c?.pitch||0)*Math.PI/180;
    const x=v.x-w/2-(c?.x||0),y=v.y-h/2-(c?.y||0),z=lens+v.depth-(c?.z||0);
    const z1=x*Math.sin(yaw)+z*Math.cos(yaw);
    const distance=y*Math.sin(pitch)+z1*Math.cos(pitch);
    if(distance<=lens*.03)return {...v,scale:0,opacity:0};
    const magnification=lens/distance;
    return {...v,x:w/2+(x*Math.cos(yaw)-z*Math.sin(yaw))*magnification,
      y:h/2+(y*Math.cos(pitch)-z1*Math.sin(pitch))*magnification,scale:v.scale*magnification,
      blur:c?.aperture?Math.min(36,Math.abs(v.depth-c.focus)/600*c.aperture):0};
  }
  // Undo the local-to-screen projection for editing. The two basis vectors
  // account for a parent's scale/rotation and the camera's perspective.
  function unproject(p,l,time,initial,target,rotate){
    if(!p.studio72&&!l.studio72)return target;
    let x=initial.x,y=initial.y;
    const project=(x,y)=>pose(p,l,time,{id:l.id,pose:{...initial,x,y}});
    const original=project(x,y);
    for(let i=0;i<5;i++){
      const origin=project(x,y),u=project(x+1,y),v=project(x,y+1);
      const a=u.x-origin.x,b=v.x-origin.x,c=u.y-origin.y,d=v.y-origin.y;
      const det=a*d-b*c,dx=target.x-origin.x,dy=target.y-origin.y;
      if(Math.abs(det)<.000001||Math.hypot(dx,dy)<.005)break;
      x+=(d*dx-b*dy)/det;y+=(a*dy-c*dx)/det;
    }
    return L2({...target,x,y,angle:rotate?target.angle-original.angle+initial.angle:target.angle},initial);
  }
  function draw(ctx,p,l,time,draft,invalidate){
    const master=l.studio72?.master&&p.layers.find(a=>a.id===l.studio72.master&&a.type===l.type);
    const appearance=master?{...master,w:l.w,h:l.h}:l;
    const exposure=(p.studio72?.shutter||0)/360*1000/p.fps;
    const n=exposure?6:1;
    const base=pose(p,l,time,draft);
    for(let i=0;i<n;i++){
      const sample=i?pose(p,l,Math.max(0,time-i*exposure/(n-1)),draft):base;
      if(sample.opacity<=0||sample.scale<=0)continue;
      if(sample.blur>.1){
        ctx.save();
        ctx.filter="blur("+(sample.blur*Math.hypot(ctx.getTransform().a,ctx.getTransform().b))+"px)";
      }
      // Alpha-correct temporal samples keep stationary layers opaque.
      const faded=n===1?sample:{...sample,opacity:sample.opacity/(n-(n-i-1)*sample.opacity/100)};
      U3t(ctx,appearance,faded,invalidate);
      if(sample.blur>.1)ctx.restore();
    }
  }

  // Called by the native timeline, selection and history render paths.
  // Playback only updates the time and camera values, not the whole drawer.
  let panel;
  function sync(){
    if(!panel)return;
    const {host,session,update}=panel;
    if(!host.isConnected||host.closest("[hidden]")){panel=null;return;}
    if(session!==Ue){
      panel=null;host.replaceChildren();mount(host);return;
    }
    update();
  }
  function mount(host){
    host.className="m72";
    if(!Ue){host.textContent="Öffne eine Animation, um die Bewegung zu bearbeiten.";return;}
    const session=Ue;
    const status=document.createElement("p");status.setAttribute("role","status");
    const note=text=>{status.textContent=text;};
    const make=(tag,parent,label="")=>{
      const element=document.createElement(tag);element.textContent=label;parent.append(element);return element;
    };
    const btn=(parent,label,run)=>{
      const b=make("button",parent,label);b.type="button";b.onclick=()=>{
        if(Ue===session)run();else note("Das Projekt hat gewechselt. Öffne Erweitert erneut.");
      };
      return b;
    };
    const row=(parent)=>make("div",parent);
    const group=(title,opened=false)=>{
      const details=make("details",host);details.open=opened;
      make("summary",details,title);return details;
    };
    const pick=(parent,text,items,value)=>{
      const wrap=make("label",parent,text),select=make("select",wrap);
      items.forEach(item=>select.add(new Option(item.name,item.id)));
      select.value=value||"";return select;
    };
    function numericInputs(parent,keys,values){
      const controls={};
      const grid=row(parent);grid.className="m72-grid";
      for(const k of keys){
        const [title,min,max,def,step=1]=ranges[k];
        const node=make("input",make("label",grid,title));
        node.type="number";node.dataset.motion72=k;
        Object.assign(node,{min,max,step,value:values?.[k]??def});
        controls[k]=node;
      }
      return ()=>numeric(Object.fromEntries(keys.map(k=>[k,Number(controls[k].value)])),keys);
    }
    const project=qt();
    const choose=pick(host,"Ebene",project.layers,sa()?.id??project.layers[0]?.id);
    const target=()=>qt().layers.find(l=>l.id===choose.value);
    const section=group("Keyframes und Kurve",true);
    make("p",section,"Der Zeitcode zeigt Minuten, Sekunden und Frames. Die Kurve steuert den Übergang zum gewählten Keyframe.");
    const time=make("input",make("label",section,"Abspielposition (Sekunden)"));
    time.type="number";time.min="0";time.max=String(project.duration/1000);time.step=".001";
    const keys=make("div",section);keys.className="m72-keys";
    let values;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","-12 -12 264 174");svg.setAttribute("aria-label","Bézierkurve für den Übergang zum gewählten Keyframe");
    svg.innerHTML='<path d="M0 150L240 0" stroke-dasharray="4 5"/><path/><path/><circle r="8"/><circle r="8"/>';
    section.append(svg);
    const handles=row(section);handles.className="m72-grid";
    const numbers=["X1","Y1","X2","Y2"].map((caption,i)=>{
      const input=make("input",make("label",handles,caption));input.type="number";
      Object.assign(input,{min:0,max:1,step:.01});
      input.onchange=()=>{values[i]=Ka(Number(input.value),0,1,0);graph();};
      return input;
    });
    function graph(){
      const [x,y,a,b]=values;
      svg.children[1].setAttribute("d","M0 150L"+x*240+" "+(1-y)*150+" M240 0L"+a*240+" "+(1-b)*150);
      svg.children[2].setAttribute("d","M0 150C"+x*240+" "+(1-y)*150+" "+a*240+" "+(1-b)*150+" 240 0");
      for(let i=0;i<2;i++){
        svg.children[3+i].setAttribute("cx",values[i*2]*240);
        svg.children[3+i].setAttribute("cy",150-values[i*2+1]*150);
      }
      numbers.forEach((v,i)=>v.value=Number(values[i].toFixed(3)));
    }
    let drag;
    svg.onpointerdown=e=>{
      if(e.target.tagName!=="circle")return;
      drag=e.target===svg.children[3]?0:2;svg.setPointerCapture(e.pointerId);
    };
    svg.onpointermove=e=>{
      if(drag==null)return;
      const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      values[drag]=Ka(pt.x/240,0,1,0);values[drag+1]=Ka(1-pt.y/150,0,1,0);graph();
    };
    svg.onpointerup=svg.onpointercancel=()=>{drag=null;};
    const curveActions=row(section);
    btn(curveActions,"Keyframe mit Kurve setzen",()=>{
      const l=target();if(!l)return note("Bitte zuerst eine Ebene wählen.");
      const t=gp(Number(time.value)*1000,qt());
      if(l.keyframes.length>=Cg&&!l.keyframes.some(k=>k.time===t))return note("Keyframe-Grenze erreicht.");
      Mo(()=>{const key=J6(l,t,Za(l,t));key.curve72=values.slice();Ue.time=t;});
      refresh();note(t===0?"Startpose gesetzt. Setze den nächsten Keyframe später auf der Zeitleiste.":"Kurve bis zum Keyframe gespeichert.");
    });
    btn(curveActions,"Kurve entfernen",()=>{
      const key=target()?.keyframes.find(k=>k.time===Ue.time);
      if(key?.curve72)Mo(()=>{delete key.curve72;});
      refresh();
    });
    const cam=group("3D-Kamera und Schärfe");
    make("p",cam,"Bewege die Kamera vor flachen Ebenen. Fokus und Tiefe verwenden dieselbe Z-Achse.");
    const camBody=make("section",cam);
    const props=group("Ebene, Parenting und Komponenten");
    const type=group("Typografie");
    const beat=group("Beats und Motion Blur");
    const rhythm=numericInputs(beat,["bpm","shutter"],project.studio72);
    make("p",beat,"Ein Puls vergrößert die gewählte Ebene auf jedem Taktschlag. 0° deaktiviert die Bewegungsunschärfe.");
    const pulse=numericInputs(beat,["beat"],target()?.studio72);
    btn(beat,"Rhythmus anwenden",()=>{
      const l=target();
      Mo(p=>{
        Object.assign(p,camera({...p.studio72,...rhythm()}));
        if(l)Object.assign(l,layer({...l.studio72,...pulse()}));
      });refresh();note("Tempo und Verschlusswinkel gespeichert.");
    });
    let lastProject,lastRevision,lastSelection,lastTime;
    function refresh(){
      if(session!==Ue)return;
      const p=qt(),t=Ue.time;
      const changed=lastProject!==p||lastRevision!==Ue.revision||lastSelection!==Ue.selectedId;
      if(!changed&&t===lastTime)return;
      if(changed){
        choose.replaceChildren(...p.layers.map(item=>new Option(item.name,item.id)));
        choose.value=sa()?.id??p.layers[0]?.id??"";
        for(const k of ["bpm","shutter"])host.querySelector('[data-motion72="'+k+'"]').value=p.studio72?.[k]??ranges[k][3];
        time.max=String(p.duration/1000);
      }
      lastProject=p;lastRevision=Ue.revision;lastSelection=Ue.selectedId;lastTime=t;
      const l=target();note("");
      time.value=Number((t/1000).toFixed(3));
      keys.replaceChildren();
      for(const key of l?.keyframes||[]){
        const b=btn(keys,Number((key.time/1000).toFixed(3))+" s",()=>{El();Lf(key.time);refresh();});
        b.setAttribute("aria-pressed",String(key.time===t));
      }
      const key=l?.keyframes.find(k=>k.time===t);
      values=key?.curve72?.slice()||[.25,.1,.25,1];graph();
      camBody.replaceChildren();
      const settings=numericInputs(camBody,cameraKeys,cameraAt(p,t));
      const actions=row(camBody);
      const record=frames=>{
        Mo(project=>Object.assign(project,camera({...project.studio72,frames})));
        refresh();
      };
      btn(actions,"Kamerapose setzen",()=>{
        const frames=(qt().studio72?.frames||[]).filter(f=>f.time!==Ue.time);
        if(frames.length>=120)return note("Maximal 120 Kameraposen.");
        record([...frames,{time:Ue.time,...settings()}]);note("Kamerapose gespeichert.");
      });
      btn(actions,"Pose entfernen",()=>{
        const frames=qt().studio72?.frames||[];
        if(!frames.some(f=>f.time===Ue.time))return;
        Mo(project=>Object.assign(project,camera({...project.studio72,frames:frames.filter(f=>f.time!==Ue.time)})));refresh();
      });
      const poses=row(camBody);poses.className="m72-keys";
      for(const f of p.studio72?.frames||[])btn(poses,Number((f.time/1000).toFixed(3))+" s",()=>{El();Lf(f.time);refresh();});
      props.replaceChildren(props.firstChild);type.replaceChildren(type.firstChild);
      if(!l)return;
      host.querySelector('[data-motion72="beat"]').value=l.studio72?.beat??0;
      const depth=numericInputs(props,["depth"],l.studio72);
      const others=p.layers.filter(item=>item!==l);
      const parent=pick(props,"Bewegung übernehmen von",[{id:"",name:"Keine übergeordnete Ebene"},...others],l.studio72?.parent);
      const master=pick(props,"Komponente übernehmen von",[{id:"",name:"Unabhängige Gestaltung"},...others.filter(o=>o.type===l.type&&!o.studio72?.master)],l.studio72?.master);
      make("p",props,"Eine Instanz übernimmt Inhalt und Gestaltung. Größe, Position und Animation bleiben eigenständig.");
      btn(props,"Ebene aktualisieren",()=>{
        const l=target(),p=qt();
        if(!l)return note("Bitte zuerst eine Ebene wählen.");
        let id=parent.value;
        const seen=new Set([l.id]);
        while(id){
          if(seen.has(id)||seen.size>=24)return note("Diese Verbindung erzeugt einen Kreis oder ist zu tief.");
          seen.add(id);id=p.layers.find(item=>item.id===id)?.studio72?.parent;
        }
        if(master.value&&p.layers.some(item=>item.studio72?.master===l.id))return note("Eine Quelle kann nicht gleichzeitig Instanz sein.");
        Mo(()=>Object.assign(l,layer({...l.studio72,...depth(),parent:parent.value,master:master.value})));
        refresh();note("Verbindungen und Tiefe gespeichert.");
      });
      if(l.type!=="text"||l.attribution||l.studio72?.master)make("p",type,"Wähle eine eigenständige Textebene.");
      else{
        const text=numericInputs(type,["tracking","weight","leading"],l.studio72);
        btn(type,"Typografie anwenden",()=>{
          const l=target();
          if(l?.type!=="text"||l.attribution||l.studio72?.master)return note("Wähle eine eigenständige Textebene.");
          Mo(()=>Object.assign(l,layer({...l.studio72,...text()})));refresh();note("Typografie gespeichert.");
        });
      }
    }
    time.onchange=()=>{if(Ue===session){El();Lf(Number(time.value)*1000);refresh();}};
    choose.onchange=()=>{if(Ue===session&&target()){Qk(target());refresh();}};
    function update(){
      if(pm){
        time.value=Number((Ue.time/1000).toFixed(3));
        if(cam.open){
          const c=cameraAt(qt(),Ue.time);
          for(const input of camBody.querySelectorAll("input[data-motion72]")){
            const k=input.dataset.motion72;
            input.value=Number((c?.[k]??ranges[k][3]).toFixed(2));
          }
        }
        lastTime=undefined;
      }else refresh();
    }
    host.append(status);
    panel={host,session,update};refresh();
  }
  queueMicrotask(()=>registerToolkitAdvancedPanel("motion",{key:"motion72",title:"Animation und Kamera",mount}));
  return {curve,ease,layer,camera,pose,draw,unproject,sync};
})();
