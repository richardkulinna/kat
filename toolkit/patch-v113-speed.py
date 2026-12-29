"""Preserve SVG nodes for selected geometry. Read fitted zoom before modifying handles."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    edit('let i=10/_k(),o=4/_k();','const scale113=_k();let i=10/scale113,o=4/scale113;')
    edit('a==="rotate"?18/_k():0','a==="rotate"?18/scale113:0')
    edit('const node=ti.querySelector(`[data-layer="${base.id}"]`);','''
      if(!ss.renderNodes113&&!ss.duplicate)ss.renderNodes113=new Map(
        [...ti.querySelectorAll(':scope > [data-layer]')].map(el=>[el.dataset.layer,el]));
      let node=ss.renderNodes113?.get(base.id);
      if(!node||node.parentNode!==ti)node=ti.querySelector(`[data-layer="${CSS.escape(base.id)}"]`);
    ''')
    edit('if(o){const next=$z(d.get(base.id),!0);if(!syncSvg103(node,next))node.replaceWith(next)}','''
      if(o){
        const box=d.get(base.id), shape=node.firstElementChild;
        if(node.childElementCount===1&&((box.type==="rectangle"&&shape.localName==="rect")||
          (box.type==="ellipse"&&shape.localName==="ellipse"))){
          const {x,y,width,height}=box;
          const values=box.type==="rectangle"?{x,y,width,height,rx:Math.min(box.radius,width/2,height/2)}:
             {cx:x+width/2,cy:y+height/2,rx:width/2,ry:height/2};
          for(const [key,value] of Object.entries(values))shape.setAttribute(key,value);
          node.setAttribute("transform",zT(box));
        }else{
          const next=$z(box,!0);
          if(!syncSvg103(node,next))node.replaceWith(next)
        }
      }''')
    edit('else if(o && n.length===1 && !e.group && !e.locked && Re.selected.length===1 &&',
         '''else if(((o && n.length===1 && !e.group && !e.locked && Re.selected.length===1) ||
              (n.length>1&&n.length===Re.selected.length&&n.every(h=>h.visible&&!h.locked)&&
               ti.querySelectorAll(".design-selection").length===1)) &&''')
    edit('const box=d.get(e.id), transform=zT(box), frame=ti.querySelector(".design-selection");',
         'const box=n.length===1?d.get(e.id):tlt([...d.values()]), transform=zT(box), frame=ti.querySelector(".design-selection");')
    edit("const skip='#slides-present-root,", "const skip='#design-root,#design-editor,#slides-timeline,#slides-present-root,")
    return header,bundle
