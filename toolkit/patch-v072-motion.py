"""Use the same Motion renderer for editor playback and frame exports."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v072-motion.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v072-motion.js").read_text(encoding="utf-8")

    def patch(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Unexpected Motion anchor {old[:110]}")
        bundle=bundle.replace(old,new,1)

    patch('function Fje(t,e){',js+'\nfunction Fje(t,e){')
    patch('s.set(c,{id:u,time:c,value:L2(l?.value,o),ease:', 's.set(c,{id:u,time:c,value:L2(l?.value,o),...toolkitMotion72.curve(l?.curve72),ease:')
    patch('return{id:Lje(t?.id)?t.id:$e(),name:typeof t?.name', 'return{...toolkitMotion72.layer(t?.studio72),id:Lje(t?.id)?t.id:$e(),name:typeof t?.name')
    patch('profile:Xr(t.profile),alignSnap:t.alignSnap!==!1,layers:[]','profile:Xr(t.profile),...toolkitMotion72.camera(t.studio72),alignSnap:t.alignSnap!==!1,layers:[]')
    patch('o=z3t(r.ease,Ka((e-i.time)/(r.time-i.time),0,1,0))','o=toolkitMotion72.ease(r,Ka((e-i.time)/(r.time-i.time),0,1,0))')
    patch('o!==a.ease&&Mo(()=>{a.ease=o})','(o!==a.ease||a.curve72)&&Mo(()=>{a.ease=o;delete a.curve72})')
    patch('let l=s.id===i?.id?i.pose:Za(s,n);U3t(t,s,l,o)','toolkitMotion72.draw(t,e,s,n,i,o)')
    patch('a&&V3t(t,a,i?.id===a.id?i.pose:Za(a,n),Cs[e.format][0])','a&&V3t(t,a,toolkitMotion72.pose(e,a,n,i),Cs[e.format][0])')
    patch('let i=Za(r,e);if(i.opacity<=0||i.scale<=0)', 'let i=toolkitMotion72.pose(t,r,e);if(i.opacity<=0||i.scale<=0)')
    patch('bY(h,Za(h,Ue.time))','bY(h,toolkitMotion72.pose(o,h,Ue.time))')
    patch('return p?gY(p,p.pose):gY(f,Za(f,Ue.time))','return p?gY(p,toolkitMotion72.pose(o,f,Ue.time,{id:f.id,pose:p.pose})):gY(f,toolkitMotion72.pose(o,f,Ue.time))')
    patch('function Plt(t,e,n,r,i){let o=Za(e,Ue.time)','function Plt(t,e,n,r,i){let o=toolkitMotion72.pose(qt(),e,Ue.time)')
    patch('t.font=(e.attribution?"400 ":"700 ")+e.fontSize', 't.letterSpacing=(e.studio72?.tracking??0)+"px",t.font=(e.attribution?"400 ":((e.studio72?.weight??700)+" "))+e.fontSize')
    patch('h=e.fontSize*1.21;for(let[f,p]of d.entries())','h=e.fontSize*(e.studio72?.leading??1.21);for(let[f,p]of d.entries())')
    patch('box:gY(d,Za(d,Ue.time))','box:gY(d,toolkitMotion72.pose(qt(),d,Ue.time))')
    patch('.map(d=>bY(d,Za(d,Ue.time))),pointer:i.pointerId','.map(d=>bY(d,toolkitMotion72.pose(qt(),d,Ue.time))),pointer:i.pointerId')
    patch('v=Ka(w.width*100/m.scale,1,4e3,v),k=Ka(w.height*100/m.scale,1,4e3,k)',
          'v=Ka(w.width*p.w/g.width,1,4e3,v),k=Ka(w.height*p.h/g.height,1,4e3,k)')
    patch('[p.id,{layer:p,pose:b,w:v,h:k}]','[p.id,{layer:p,pose:toolkitMotion72.unproject(qt(),p,Ue.time,m,b,l==="rotate"),w:v,h:k}]')
    patch('MO(group.map(layer=>gY(layer,Za(layer,Ue.time))))','MO(group.map(layer=>gY(layer,toolkitMotion72.pose(qt(),layer,Ue.time))))')
    patch('Ha("key-ease",e.ease)','Ha("key-ease",e.curve72?"curve72":e.ease)')
    patch('Ye("key-ease").add(new Option(a,o));let e=', 'Ye("key-ease").add(new Option(a,o));Ye("key-ease").add(Object.assign(new Option("Eigene Bézierkurve","curve72"),{disabled:true}));Ye("timecode").title="Minuten : Sekunden : Frames";let e=')
    patch('function Clt(){Ye("timeline").style.setProperty(', 'function Clt(){toolkitMotion72.sync();Ye("timeline").style.setProperty(')
    patch('function kA(){let t=Ue,e=qt();','function kA(){toolkitMotion72.sync();let t=Ue,e=qt();')
    patch('pm=null,jlt(),t&&Lf(Ue.time)', 'pm=null,jlt(),toolkitMotion72.sync(),t&&Lf(Ue.time)')
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle
