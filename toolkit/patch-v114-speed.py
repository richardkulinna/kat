"""Look up visible sections of large boards, keep crossing curves and follow a drag."""
def apply(header,bundle):
    a=bundle.index('root.className="boards70"')
    b=bundle.index('toolkitHub70.register("boards",mount);',a)
    src=bundle[a:b]
    def edit(key,replacement):
        nonlocal src
        if src.count(key)!=1: raise ValueError(key)
        src=src.replace(key,replacement)
    edit('let visible94,frame94;', 'let visible94,frame94,dragEdges114;')
    edit('      function mountCard(c,x,y){','''
      // Include cubic control points. Very long links stay in a compact overflow list.
      const buckets114=new Map(),long114=[],byId114=new Map(),incident114=new Map();
      const bin114=v=>Math.floor(v/768);
      const curve114=(p,x,y)=>"M"+(p.x+105)+" "+(p.y+64)+" C"+(p.x+275)+" "+(p.y+64)+" "+(x-60)+" "+(y+64)+" "+(x+105)+" "+(y+64);
      const connect114=(id,item)=>{
        let list=incident114.get(id);
        if(!list)incident114.set(id,list=[]);
        list.push(item);
      };
      for(const item of entries){
        const {c,x,y,parent:p}=item;
        byId114.set(c.id,item);
        if(p){connect114(c.id,item);connect114(c.parent,item)}
        if(!virtual)continue;
        const x0=bin114(p?Math.min(x-60,p.x+105):x),x1=bin114(p?Math.max(x+210,p.x+275):x+210);
        const y0=bin114(p?Math.min(y,p.y+64):y),y1=bin114(p?Math.max(y+132,p.y+64):y+132);
        if(!Number.isSafeInteger(x1)||!Number.isSafeInteger(y1)||!Number.isSafeInteger(x0)||!Number.isSafeInteger(y0)||(x1-x0+1)*(y1-y0+1)>24){long114.push(item);continue}
        for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
          const key=i+":"+j;
          let list=buckets114.get(key);
          if(!list)buckets114.set(key,list=[]);
          list.push(item);
        }
      }
      function nearby114(left,right,top,bottom){
        if(!virtual||(right-left)*(bottom-top)>500000000)return entries;
        const result=new Set(long114);
        const add=id=>{const entry=byId114.get(id);if(entry)result.add(entry)};
        add(picked);cards.forEach((v,id)=>add(id));edges.forEach((v,id)=>add(id));
        for(let i=bin114(left);i<=bin114(right);i++)for(let j=bin114(top);j<=bin114(bottom);j++){
          const group=buckets114.get(i+":"+j);
          if(group)for(const item of group)result.add(item);
        }
        return result;
      }
      dragEdges114=g=>{
        const id=g.node.dataset.card;
        const to={x:g.toX,y:g.toY};
        for(const {c,x,y,parent:p} of incident114.get(id)||[]){
          let edge=edges.get(c.id);
          if(!edge){edge=svg("path",{});layer.append(edge);edges.set(c.id,edge)}
          edge.setAttribute("d",c.id===id?curve114(p,to.x,to.y):curve114(to,x,y));
        }
      };
      function mountCard(c,x,y){''')
    edit('for(const {c,x,y,parent:p} of entries){','for(const {c,x,y,parent:p} of nearby114(left,right,top,bottom)){')
    edit('const path=svg("path",{d:"M"+(p.x+105)+" "+(p.y+64)+" C"+(p.x+275)+" "+(p.y+64)+" "+(x-60)+" "+(y+64)+" "+(x+105)+" "+(y+64)});','const path=svg("path",{d:curve114(p,x,y)});')
    edit('if(!prune&&(idleCards||idleEdges))','if(gesture?.node&&gesture.moved)dragEdges114(gesture);\n        if(!prune&&(idleCards||idleEdges))')
    edit('g.node.style.transform="translate3d("','dragEdges114(g);g.node.style.transform="translate3d("')
    edit('visible94=null;', 'visible94=dragEdges114=null;')
    edit('for(const node of plane.querySelectorAll("[data-card]"))node.setAttribute("aria-pressed",String(node.dataset.card===id));',
         '''for(const node of plane.querySelectorAll("[data-card]")){
        const pressed=String(node.dataset.card===id);
        if(node.getAttribute("aria-pressed")!==pressed)node.setAttribute("aria-pressed",pressed);
      }''')
    header=header.replace("</head>", """<style data-kt-base>
    @media screen {
      html body dialog#kt-hub70[open] .b70-scroll{isolation:isolate;will-change:scroll-position}
      html body dialog#kt-hub70[open] .b105-surface>svg{will-change:transform}
      html body dialog#kt-hub70[open] .b70-plane .b70-card:active{transition:none!important}
    }
    </style></head>""",1)
    return header,bundle[:a]+src+bundle[b:]
