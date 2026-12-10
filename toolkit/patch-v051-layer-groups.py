"""Preserve grouped transforms and allow editing an individual canvas layer."""

def apply(header, bundle):
    anchors = {
        'function HU(t,e){': '''const toolkitIsolatedCanvasMembers = new WeakMap();
const toolkitGroupClickGuards = new WeakMap();

function toolkitBindGroupClickGuard(surface, memberAt) {
  if (toolkitGroupClickGuards.has(surface)) return;
  const guard = {press:null, last:null, pair:null};
  toolkitGroupClickGuards.set(surface, guard);
  surface.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    guard.pair = null;
    const member = memberAt(event);
    guard.press = member ? {member, id:event.pointerId, x:event.clientX, y:event.clientY} : null;
    if (!guard.press) guard.last = null;
  }, true);
  surface.addEventListener("pointerup", event => {
    const press = guard.press;
    if (!press || press.id !== event.pointerId) return;
    guard.press = null;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) { guard.last = null; return; }
    const now = performance.now();
    const last = guard.last;
    if (last?.member === press.member && now - last.time <= 650 &&
        Math.hypot(last.x - press.x, last.y - press.y) <= 8) guard.pair = press.member;
    guard.last = {...press, time:now};
  }, true);
  surface.addEventListener("pointercancel", () => { guard.press = guard.last = guard.pair = null; }, true);
}

function toolkitConfirmGroupDoubleClick(surface, member) {
  const guard = toolkitGroupClickGuards.get(surface);
  if (!member || guard?.pair !== member) return false;
  guard.pair = guard.last = null;
  return true;
}

function toolkitRotateGroupLayer(object, frame, degrees) {
  const x = frame.x + frame.width / 2;
  const y = frame.y + frame.height / 2;
  const offsetX = object.x + object.width / 2 - x;
  const offsetY = object.y + object.height / 2 - y;
  const angle = degrees * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return {
    x: x + offsetX * cos - offsetY * sin - object.width / 2,
    y: y + offsetX * sin + offsetY * cos - object.height / 2,
    rotation: (((object.rotation || 0) + degrees) % 360 + 360) % 360,
  };
}
function toolkitIsolatedCanvasMember(editor, selection) {
  if (!editor) return null;
  const member = toolkitIsolatedCanvasMembers.get(editor);
  return member?.id === selection && member?.group ? member : null;
}
function HU(t,e){''',
        'if(t){let r=HU(Re.document.layers,Re.document.layers.find(i=>i.id===t)).map(i=>i.id);':
        '''const isolated = !e && toolkitIsolatedCanvasMember(Re, t);
    if (!isolated) toolkitIsolatedCanvasMembers.delete(Re);
    if(t){let r=isolated ? [t] : HU(Re.document.layers,Re.document.layers.find(i=>i.id===t)).map(i=>i.id);''',
        'function $st(t){for(let e of t)qst(e,t.length===1);t.length>1&&t.every(e=>!e.locked)&&qst({...tlt(t),id:t[0].id})}':
        '''function toolkitPaintDesignGroup(t){
  const isolated = toolkitIsolatedCanvasMember(Re, t[0]?.id);
  if (isolated) {
    const siblings = Re.document.layers.filter(layer => layer.visible && layer.group === isolated.group);
    const members = siblings.map(layer => layer.id === t[0].id ? t[0] : layer);
    if (members.length > 1) {
      const {x,y,width,height} = tlt(members);
      ti.append(yr("rect",{x,y,width,height,class:"design-selection toolkit-design-isolated-group","aria-hidden":"true"}));
    }
  }
}
function $st(t){
  toolkitPaintDesignGroup(t);
  if(t.length===1)qst(t[0]);
  else if(t.length>1)qst({...tlt(t),id:t[0].id,locked:t.some(layer=>layer.locked)});
}''',
        'let{layer:e,layers:n,anchor:r,origin:i,corner:o}=ss,a=rL(t),s={x:a.x-i.x,y:a.y-i.y};':
        'let{layer:e,layers:n,anchor:r,origin:i,corner:o}=ss;if(e.group&&q0().some(layer=>layer.group===e.group&&layer.locked))return;let a=rL(t),s={x:a.x-i.x,y:a.y-i.y};',
        'if(HT(ti,t,!0),gA.classList.toggle("design-transparent",t.transparent),t.grid&&Snn(t),tc?.session===Re){ti.querySelector(':
        'if(HT(ti,t,!0),gA.classList.toggle("design-transparent",t.transparent),t.grid&&Snn(t),tc?.session===Re){toolkitPaintDesignGroup(q0());ti.querySelector(',
        'e&&Re.selected.length===1&&{rotate:[0,-1]}': 'e&&{rotate:[0,-1]}',
        'values:n.length===1?c:o?EO(h,r,c):': 'values:n.length===1?c:o==="rotate"?toolkitRotateGroupLayer(h,r,c.rotation):o?EO(h,r,c):',
        'mA=i?null:n,i&&sY(t,Enn(t,e))': '''mA=i?null:n;
  if (!i) return;
  if (t.group) {
    toolkitIsolatedCanvasMembers.set(Re,{id:t.id,group:t.group});
    F1(t.id);
  }
  if (t.type === "text") sY(t,Enn(t,e));''',
        'n.type==="text"?Mnn(n,t):mA=null': 'n.type==="text"||n.group?Mnn(n,t):mA=null',
        'function Bf(){let t=new Set([Ue.selectedId,...Ue.extraSelected??[]]),e=qt().layers,': '''function Bf(){
    let t=new Set([Ue.selectedId,...Ue.extraSelected??[]]),e=qt().layers;
    if (toolkitIsolatedCanvasMember(Ue,Ue.selectedId)) return e.filter(layer=>layer.id===Ue.selectedId);
    let ''',
        'El();let r=Bf().map(a=>a.id),i=HU(qt().layers,t).map(a=>a.id),o=n?':
        '''El();
    const isolated = !n && toolkitIsolatedCanvasMember(Ue,t?.id);
    if (!isolated) toolkitIsolatedCanvasMembers.delete(Ue);
    let r=Bf().map(a=>a.id),i=isolated?[t.id]:HU(qt().layers,t).map(a=>a.id),o=n?''',
        'u.querySelector(\'[data-motion-corner="rotate"]\').hidden=i.length!==1,pm||!t.clientWidth':
        '''u.querySelector('[data-motion-corner="rotate"]').hidden=!i.length,
    toolkitPaintMotionGroup(u,o.layers,e,n),pm||!t.clientWidth''',
        'function zu(){': '''function toolkitPaintMotionGroup(selection, layers, width, height) {
    let frame = selection.parentElement.querySelector(".toolkit-motion-isolated-group");
    const isolated = toolkitIsolatedCanvasMember(Ue,Ue.selectedId);
    if (!isolated || pm) {
      if (frame) frame.hidden = true;
      return;
    }
    const group = layers.filter(layer=>!layer.hidden && layer.group===isolated.group);
    if (group.length < 2) {
      if (frame) frame.hidden = true;
      return;
    }
    if (!frame) {
      frame = document.createElement("div");
      frame.className = "toolkit-motion-isolated-group";
      frame.setAttribute("aria-hidden","true");
      selection.before(frame);
    }
    const box = MO(group.map(layer=>gY(layer,Za(layer,Ue.time))));
    Object.assign(frame.style,{left:box.x/width*100+"%",top:box.y/height*100+"%",
      width:box.width/width*100+"%",height:box.height/height*100+"%"});
    frame.hidden = false;
}
function zu(){''',
        'function lrn(){let t=Ye("canvas"),e=Ye("viewport");e.addEventListener("dblclick",i=>{':
        '''function lrn(){let t=Ye("canvas"),e=Ye("viewport");
    toolkitBindGroupClickGuard(e,event=>{
      if(!Ue || event.target.closest("button,[data-motion-corner]"))return;
      return QT(qt(),Ue.time,wA(event))?.id;
    });
    e.addEventListener("dblclick",i=>{''',
        '!Ue||i.target.closest("button, [data-motion-corner]")||mY(QT(qt(),Ue.time,wA(i)))': '''if (!Ue || i.target.closest("button, [data-motion-corner]")) return;
    const member = QT(qt(),Ue.time,wA(i));
    if (member?.group && HU(qt().layers,member).length > 1) {
      if (!toolkitConfirmGroupDoubleClick(e,member.id)) return;
      toolkitIsolatedCanvasMembers.set(Ue,{id:member.id,group:member.group});
      Qk(member);
    }
    mY(member);''',
        'l==="rotate"?b.angle=Lp(g,o,c,i.shiftKey):f&&': '''l==="rotate"?Object.assign(b,(()=>{
      const delta=Lp(s,o,c,i.shiftKey)-(s.rotation||0);
      const rotated=toolkitRotateGroupLayer(g,s,delta);
      return L2({...b,x:rotated.x+g.width/2,y:rotated.y+g.height/2,angle:rotated.rotation});
    })()):f&&''',
        'if(za&&i.key==="Escape"){i.preventDefault(),cL();return}let o=sa();':
        '''if(za&&i.key==="Escape"){i.preventDefault(),cL();return}
    if(i.key==="Escape"&&toolkitIsolatedCanvasMembers.delete(Ue)){i.preventDefault();Qk(sa());return}
    let o=sa();''',
    }
    for old, new in anchors.items():
        if bundle.count(old) != 1:
            raise ValueError(f"Layer groups patch expected one match: {old[:110]}")
        bundle = bundle.replace(old, new, 1)
    style = '''<style>
:root #design-artboard .toolkit-design-isolated-group { fill: none; stroke-dasharray: 2 4; stroke-linecap: round; pointer-events: none; }
.toolkit-motion-isolated-group { position: absolute; border: 2px dotted var(--toolkit-selection-accent, currentColor); pointer-events: none; }
</style>'''
    header = header.replace("</head>", style + "\n</head>", 1)
    return header, bundle
