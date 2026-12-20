"""Frame-bound previews in the two editors. Full-resolution export stays independent."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)

    # Keep the SVG subtree, masks and decoded images while translating.
    # A resize or rotation still takes the full shape renderer.
    edit('for(let h of d.values())ti.querySelector(`[data-layer="${h.id}"]`)?.replaceWith($z(h,!0));','''for(const {layer:base,values:target} of ss.next){
      const node=ti.querySelector(`[data-layer="${base.id}"]`);
      if(!node)continue;
      if(o)node.replaceWith($z(d.get(base.id),!0));
      else node.setAttribute("transform","translate("+(target.x-base.x)+" "+(target.y-base.y)+") "+zT(base));
    }''')
    edit('tolerance:i=0,moving:o=[t]}={})','tolerance:i=0,moving:o=[t],gesture95}={})')
    edit('d=n.layers.filter(({id:h,visible:f,opacity:p})=>!u.has(h)&&f&&p!==0).map(hv);s=L6',
         '''d=gesture95?.peers95||n.layers.filter(({id:h,visible:f,opacity:p})=>!u.has(h)&&f&&p!==0).map(hv);
         if(gesture95)gesture95.peers95=d;s=L6''')
    edit('tolerance:7/_k(),moving:n','tolerance:7/_k(),moving:n,gesture95:ss')
    edit('let c=yr("image",{x:e,y:n,width:r,height:i,href:l,preserveAspectRatio:',
         'let c=yr("image",{x:e,y:n,width:r,height:i,href:l,decoding:"async",preserveAspectRatio:')
    # Motion may have more than 48 distinct sources. Avoid evicting layers
    # before the end of one render and coalesce async decoder invalidations.
    edit('var $6=new Map,H3t=48;', '''var $6=new Map,H3t=128;
    let pendingMotion95;
    function invalidateMotion95(){
      if(pendingMotion95)return;
      pendingMotion95=requestAnimationFrame(()=>{
        pendingMotion95=0;
        if(Ue&&!pm&&!Ye("canvas").closest("[hidden]"))zu();
      });
    }
    function stageMotion95(event,drag,move){
      drag.event95=event;
      if(drag.frame95)return;
      drag.frame95=requestAnimationFrame(()=>{
        drag.frame95=0;
        if(za!==drag)return;
        const latest=drag.event95;
        drag.event95=null;
        move(latest);
        if(za?.proposals)fY.track(latest);
      });
    }
    ''')
    edit('let r=new Image;r.src=t.type==="icon"?','let r=new Image;r.decoding="async";r.src=t.type==="icon"?')
    edit('a={invalidate:zu},s=qu?.entry===Ue','a={invalidate:invalidateMotion95},s=qu?.entry===Ue')
    edit('n(i),za?.proposals&&fY.track(i)','if(za&&i.pointerId===za.pointer)stageMotion95(i,za,n)')
    edit('fY.stop();let{proposals:o,duplicate:a}=za;', '''if(za.frame95){
        cancelAnimationFrame(za.frame95);
        n(za.event95);
      }
      fY.stop();let{proposals:o,duplicate:a}=za;''')
    # Do not recreate nine handles and force style recalculation after each
    # append. Translation preserves all original geometry, including rotation.
    edit('for(let h of ti.querySelectorAll(".design-selection, .design-smart-guide, [data-design-corner]"))h.remove();if(Sg(ti,hv({...r,...c}),u,l.width,l.height,"design-smart-guide"),$st(q0().filter(({visible:h})=>h).map(h=>d.get(h.id)??h)),Re.selected.length===1)',
         '''Sg(ti,hv({...r,...c}),u,l.width,l.height,"design-smart-guide");
         if(!o&&n.length===1&&!e.group&&Re.selected.length===1&&ti.querySelector(".design-selection")){
           const delta="translate("+(c.x-e.x)+" "+(c.y-e.y)+") "+zT(e);
           for(const handle of ti.querySelectorAll(".design-selection,[data-design-corner]"))handle.setAttribute("transform",delta);
         }else{
           for(let h of ti.querySelectorAll(".design-selection, [data-design-corner]"))h.remove();
           $st(q0().filter(({visible:h})=>h).map(h=>d.get(h.id)??h));
         }
         if(Re.selected.length===1)''')
    return header,bundle
