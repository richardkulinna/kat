"""Retain selection controls during drag. Keep export, hit tests and undo native."""


def apply(header, bundle):
    def replace(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise RuntimeError(f"0.103 canvas anchor missing or ambiguous: {old[:90]}")
        bundle = bundle.replace(old, new, 1)

    # All Motion import, creation, paste and restore paths share this limit.
    replace("wp=40,Cg=160,Mae=500", "wp=100,Cg=160,Mae=500")
    # Leave palettes, font lists and metadata mounted until commit or cancel.
    replace(",wY(),zu()}fY=yy(e,n)", """;
      const draft103=za.proposals.get(sa()?.id);
      if(draft103){
        for(const input of Ye("transform").querySelectorAll("input"))
          if(input!==document.activeElement)input.value=Math.round(draft103.pose[input.name]*100)/100;
        Ha("w",Math.round(draft103.w));Ha("h",Math.round(draft103.h))}
      zu()}fY=yy(e,n)""")
    # The second canvas only draws the overflow outside the artboard. Skip
    # interior solid shapes with known bounds, never shadows, media or strokes.
    replace("Hje(c,t,l,Ue.time,a),i.length", """Hje(c,t,l,Ue.time,a,d),i.length""")
    replace("function Hje(t,e,n,r,i){", "function Hje(t,e,n,r,i,bounds103){")
    replace("u.clearRect(0,0,l,c);let d=a.left-o.left,h=a.top-o.top;", """u.clearRect(0,0,l,c);
      const inset103=Math.ceil(2*e.width/a.width);
      if(bounds103 && bounds103.length===n.layers.length && !n.studio72 &&
          n.layers.every(layer=>!layer.studio72 && ["rectangle","ellipse"].includes(layer.type)
            && layer.style==="solid" && !layer.stroke && layer.effect==="none") &&
          bounds103.every(({x,y})=>x[0]>inset103 && y[0]>inset103 &&
            x[2]<e.width-inset103 && y[2]<e.height-inset103))return;
      let d=a.left-o.left,h=a.top-o.top;""")

    # Read zoom before DOM changes and keep the active artboard's scroll key.
    start = bundle.index("function Hst(t){")
    end = bundle.index("function Mnn(t,e)", start)
    old = bundle[start:end]
    new = old.replace("_k()", "zoom103").replace("let a=rL(t),s=", "let a=rL(t),zoom103=_k(),s=")
    new = new.replace('Tt("design-pasteboard"),Re.id,l.width', 'Tt("design-pasteboard"),Re.id+"/"+l.artboardId,l.width')
    assert "zoom103=_k()" in new and "l.artboardId" in new
    replace(old, new)
    # qst's geometry, in place. Groups use their normal group handles.
    fallback = '''}else{
           for(let h of ti.querySelectorAll(".design-selection, [data-design-corner]"))h.remove();'''
    replace(fallback, '''}else if(o && n.length===1 && !e.group && !e.locked && Re.selected.length===1 &&
              ti.querySelector(".design-selection") && ti.querySelector("[data-design-corner]")){
           const box=d.get(e.id), transform=zT(box), frame=ti.querySelector(".design-selection");
           for(const key of ["x","y","width","height"])frame.setAttribute(key,box[key]);
           frame.setAttribute("transform",transform);
           for(const handle of ti.querySelectorAll("[data-design-corner]")){
             const key=handle.dataset.designCorner, [sx,sy]=key==="rotate"?[0,-1]:XP[key];
             const x=box.x+(sx+1)*box.width/2, y=box.y+(sy+1)*box.height/2-(key==="rotate"?18/zoom103:0);
             handle.setAttribute("transform",transform);
             for(const mark of handle.children){mark.setAttribute("cx",x);mark.setAttribute("cy",y)}
           }
         ''' + fallback)
    # Detached SVG rendering preserves all original geometry, clipping, masks
    # and styles. Replacing connected children triggers broad :has() restyles.
    # Reuse nodes only if structure and text still match the native renderer.
    replace("function Hst(t){", """function syncSvg103(target,next){
      if(target.nodeType!==next.nodeType||target.nodeName!==next.nodeName ||
         target.childNodes.length!==next.childNodes.length)return false;
      if(next.nodeType!==1)return target.nodeValue===next.nodeValue;
      for(let j=0;j<next.childNodes.length;j++)
        if(!syncSvg103(target.childNodes[j],next.childNodes[j]))return false;
      for(const attr of [...target.attributes])
        if(!next.hasAttributeNS(attr.namespaceURI,attr.localName))
          target.removeAttributeNS(attr.namespaceURI,attr.localName);
      for(const attr of next.attributes)
        if(target.getAttributeNS(attr.namespaceURI,attr.localName)!==attr.value)
          target.setAttributeNS(attr.namespaceURI,attr.name,attr.value);
      return true;
    }
    function guides103(root,box,snaps,width,height,style){
      const old=root.querySelector(":scope > .alignment-overlay");
      if(!snaps?.x&&!snaps?.y){
        if(old)old.setAttribute("visibility","hidden");
        return;
      }
      const holder=document.createElementNS(_Te,"g");
      Sg(holder,box,{x:snaps.x||{at:0},y:snaps.y||{at:0}},width,height,style);
      const overlay=holder.firstElementChild;
      for(const line of overlay.children){
        const axis=line.dataset.axis||line.nextElementSibling.dataset.axis;
        if(!snaps[axis])line.setAttribute("display","none");
      }
      if(!old)root.append(overlay);
      else if(!syncSvg103(old,overlay))old.replaceWith(overlay);
    }
    function Hst(t){""")
    replace('if(o)node.replaceWith($z(d.get(base.id),!0));',
            'if(o){const next=$z(d.get(base.id),!0);if(!syncSvg103(node,next))node.replaceWith(next)}')
    replace('Sg(ti,hv({...r,...c}),u,l.width,l.height,"design-smart-guide")',
            'guides103(ti,hv({...r,...c}),u,l.width,l.height,"design-smart-guide")')
    replace('Sg(Ye("preview-canvas"),p,m,t.width,t.height)',
            'guides103(Ye("preview-canvas"),p,m,t.width,t.height)')
    return header, bundle
