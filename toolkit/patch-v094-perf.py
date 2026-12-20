"""Restrict the mounted board nodes to a padded viewport, including crossing edges."""
def apply(header,bundle):
    a=bundle.index('root.className="boards70"')
    b=bundle.index('toolkitHub70.register("boards",mount);',a)
    src=bundle[a:b]
    def edit(key,replacement):
        nonlocal src
        if src.count(key)!=1: raise ValueError(key)
        src=src.replace(key,replacement)
    edit('let row=0;\n        function visit(c,level){\n          const children=board.cards.filter(child=>child.parent===c.id);','''let row=0;
        const byParent=new Map();
        for(const c of board.cards){
          if(!byParent.has(c.parent))byParent.set(c.parent,[]);
          byParent.get(c.parent).push(c);
        }
        function visit(c,level){
          const children=byParent.get(c.id)||[];''')
    start=src.index('      for(const c of board.cards){\n        const {x,y}=map.get(c.id);')
    end=src.index('      if(!board.cards.length&&!board.ink.length)',start)
    card=src[src.index('        const node=document.createElement("button");',start):end].split('plane.append(node);')[0]
    edit(src[start:end],'''      const entries=board.cards.map(c=>{
        const {x,y}=map.get(c.id);
        width=Math.max(width,x+248);height=Math.max(height,y+172);
        return {c,x,y,parent:board.mode==="plan"?null:map.get(c.parent)};
      });
      plane.style.width=width+"px";plane.style.height=height+"px";
      const cards=new Map(),edges=new Map();
      const virtual=entries.length>80;
      function mountCard(c,x,y){
'''+card+'''
        plane.append(node);cards.set(c.id,node);
      }
      visible94=()=>{
        if(closed)return;
        // Both boxes share the interface scale. Plane width also reflects board zoom.
        const area=ui.scroll.getBoundingClientRect(),box=plane.getBoundingClientRect();
        const scale=box.width/plane.offsetWidth||1;
        const left=(area.left-box.left)/scale-288,top=(area.top-box.top)/scale-192;
        const right=(area.right-box.left)/scale+288,bottom=(area.bottom-box.top)/scale+192;
        for(const {c,x,y,parent:p} of entries){
          const node=cards.get(c.id);
          // Keep the keyboard target and pointer capture stable offscreen.
          if(!virtual||c.id===picked||x<=right&&x+210>=left&&y<=bottom&&y+132>=top){
            if(!node)mountCard(c,x,y);
          }else if(node&&node!==document.activeElement&&node!==gesture?.node){
            node.remove();cards.delete(c.id);
          }
          if(!p)continue;
          // The cubic is contained in the hull of its control points. An edge
          // can cross the viewport even when neither endpoint is mounted.
          const edge=edges.get(c.id);
          if(!virtual||Math.min(p.x+105,x-60)<=right&&Math.max(p.x+275,x+105)>=left&&
             Math.min(p.y,y)+64<=bottom&&Math.max(p.y,y)+64>=top){
            if(!edge){
              const path=svg("path",{d:"M"+(p.x+105)+" "+(p.y+64)+" C"+(p.x+275)+" "+(p.y+64)+" "+(x-60)+" "+(y+64)+" "+(x+105)+" "+(y+64)});
              layer.append(path);edges.set(c.id,path);
            }
          }else if(edge){edge.remove();edges.delete(c.id)}
        }
      };
      visible94();
''')
    edit('    function paint(){','''    let visible94,frame94;
    function schedule94(){
      if(!closed&&!frame94)frame94=requestAnimationFrame(()=>{frame94=0;visible94?.()});
    }
    const size94=new ResizeObserver(schedule94),zoom94=new MutationObserver(schedule94);
    size94.observe(ui.scroll);
    zoom94.observe(plane,{attributes:true,attributeFilter:["style"]});
    ui.scroll.addEventListener("scroll",schedule94,{passive:true});
    function paint(){''')
    edit('    function focusCard(){','''    function focusCard(){
      if(board.cards.length>80)visible94?.();''')
    edit('return ()=>{closed=true;};','''return ()=>{closed=true;size94.disconnect();zoom94.disconnect();
      ui.scroll.removeEventListener("scroll",schedule94);cancelAnimationFrame(frame94);visible94=null;};''')
    edit('c.x=clamp(c.x+dx*(e.shiftKey?48:12),20000);','c.x=clamp(c.x+dx*(e.shiftKey?48:12),Math.max(c.x,20000));')
    edit('c.y=clamp(c.y+dy*(e.shiftKey?48:12),20000);','c.y=clamp(c.y+dy*(e.shiftKey?48:12),Math.max(c.y,20000));')
    # Commit coordinates on release. Updating left/top twice per pointer event
    # forced layout between reads of the two board dimensions.
    edit('''g.node.style.left=clamp(layout86.snap("boards",g.x+dx,e),plane.offsetWidth-216)+"px";
        g.node.style.top=clamp(layout86.snap("boards",g.y+dy,e),plane.offsetHeight-136)+"px";''','''g.toX=clamp(layout86.snap("boards",g.x+dx,e),plane.offsetWidth-216);
        g.toY=clamp(layout86.snap("boards",g.y+dy,e),plane.offsetHeight-136);
        g.node.style.transform="translate3d("+(g.toX-g.x)+"px,"+(g.toY-g.y)+"px,0)";''')
    edit('Math.round((g.node.offsetLeft-20)/250)','Math.round((g.toX-20)/250)')
    edit('current().x=g.node.offsetLeft;current().y=g.node.offsetTop;', 'current().x=g.toX;current().y=g.toY;')
    return header,bundle[:a]+src+bundle[b:]
