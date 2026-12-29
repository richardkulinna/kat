"""Keep Motion frames independent of selection handles and redundant inspector mutations."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('function zu(){let t=Ye("canvas"),[e,n]=Cs[qt().format];','''let motionSurface124;
    function motionPaint124(canvas){
      const selection=Ye("selection-frame"),ink=Ye("pasteboard-ink");
      if(!selection.hidden)selection.hidden=true;
      if(!ink.hidden)ink.hidden=true;
      const frame=selection.parentElement.querySelector(".toolkit-motion-isolated-group");
      if(frame&&!frame.hidden)frame.hidden=true;
      // Setting the first canvas font of a frame can flush the connected
      // timeline's layout. Draw at full scene size on a detached canvas.
      const surface=motionSurface124??=document.createElement("canvas");
      vp(surface,qt(),Ue.time,{invalidate:invalidateMotion95});
      if(canvas.width!==surface.width)canvas.width=surface.width;
      if(canvas.height!==surface.height)canvas.height=surface.height;
      const ctx=canvas.getContext("2d");
      ctx.save();
      ctx.globalCompositeOperation="copy";
      ctx.drawImage(surface,0,0);
      ctx.restore();
    }
    function zu(){let t=Ye("canvas"),[e,n]=Cs[qt().format];
      if(pm&&!za&&!qu)return motionPaint124(t);
    ''')
    edit('for(let r of Ye("tracks").querySelectorAll(".motion-key"))r.setAttribute("aria-pressed",String(r.dataset.key===e))','''for(const r of Ye("tracks").querySelectorAll(".motion-key")){
      const pressed=String(r.dataset.key===e);
      if(r.getAttribute("aria-pressed")!==pressed)r.setAttribute("aria-pressed",pressed)
    }''')
    edit('Ye("transform-status").textContent=e?"Keyframe":t.keyframes.length||Ue.time>0?"Pose bei "+iH(Ue.time,qt().fps):"Grundpose",Ye("keyframe-properties").hidden=!e,e&&','''const status=Ye("transform-status"),label=e?"Keyframe":t.keyframes.length||Ue.time>0?"Pose bei "+iH(Ue.time,qt().fps):"Grundpose";
    if(status.childNodes.length===1&&status.firstChild.nodeType===3){
      if(status.firstChild.data!==label)status.firstChild.data=label;
    }else status.textContent=label;
    const properties=Ye("keyframe-properties");
    if(properties.hidden!==!e)properties.hidden=!e;
    e&&''')
    edit('cancelAnimationFrame(pm.frame),pm=null,jlt()', 'cancelAnimationFrame(pm.frame),pm=null,motionSurface124=null,jlt()')
    edit('function pL(t){return(t/1e3).toLocaleString("de-DE",{maximumFractionDigits:2})+" s"}',
         'let formatTime124;function pL(t){return(formatTime124??=new Intl.NumberFormat("de-DE",{maximumFractionDigits:2})).format(t/1e3)+" s"}')
    header=header.replace('</head>',"""<style>
.motion-timeline-tools .motion-timeline-view:has(#motion-reduced112){margin-inline:var(--x);gap:.5em}
.motion-timeline-tools .motion-timeline-view:has(#motion-reduced112):focus-within{outline:2px solid currentColor;outline-offset:2px}
#motion-timecode,#motion-transform-status{font-variant-numeric:tabular-nums}
</style></head>""",1)
    return header,bundle
