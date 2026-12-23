"""One fixed ruler pair per editing viewport, shared by all layout editors."""
from pathlib import Path


def apply(header, bundle):
    assets = Path(__file__).parent

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f'Unexpected ruler anchor {key[:80]}')
        bundle = bundle.replace(key, replacement)

    if header.count('</head>') != 1:
        raise ValueError('Missing ruler stylesheet insertion point')
    header = header.replace('</head>', '<style>\n'+(assets/'ruler-101.css').read_text()+'</style></head>')
    # Present already knows how to save, undo and snap to guides. Keep them out
    # of the slide itself, including thumbnails and the audience presentation.
    start=bundle.index('if(r.rulers)for(let[o,a]of[["x",e],["y",n]])')
    finish=bundle.index('t.append(i);queueMicrotask(()=>layout86.queue())',start)
    edit(bundle[start:finish],'')
    edit('function GEt(t,e,n){let r=ze.design;', 'function GEt(t,e,n){layout86.queue();let r=ze.design;')
    start=bundle.index('function zst(t,e,n){let r=Tt("design-ruler-"')
    edit(bundle[start:bundle.index('function cY(){',start)],'function zst(){layout86.queue()}')
    # Design guides live on the artboard, so duplicates, undo, save and reload
    # use the same path as the existing grid.
    edit('gridSize:Math.round(vc(t.gridSize,24,4,100)),layers:n',
         '''gridSize:Math.round(vc(t.gridSize,24,4,100)),layers:n,
       ...t.guides101&&{guides101:Object.fromEntries(["x","y"].map(key=>[key,
          [...new Set((Array.isArray(t.guides101[key])?t.guides101[key]:[]).slice(0,512)
            .filter(value=>Number.isFinite(value)&&value>=0&&value<=4096))]]))}''')
    edit('alignSnap:l,gridSize:c,layers:u}){return{artboardId:t,',
         'alignSnap:l,gridSize:c,layers:u,guides101}){return{...guides101&&{guides101},artboardId:t,')
    edit('n.height/2,n.height]},i)}let l={},c={};for(let u of["x","y"])',
         '''n.height/2,n.height]},i)}
      if(!r&&n.guides101) Object.assign(s,L6(hv(a),[],n.guides101,i));
      let l={},c={};for(let u of["x","y"])''')
    # Reuse the existing canvas cache, scroll and resize hooks. Hide the
    # Present pair independently from its guides when the user requests it.
    edit('const defs={\n   writer:["#writer-scroll"', '''const defs={
   slides:["#slides-viewport","#slides-stage"],
   design:["#design-viewport","#design-surface"],
   writer:["#writer-scroll"''')
    start = bundle.index('   if(area==="slides"&&!hub){\n     const surface=')
    edit(bundle[start:bundle.index('   if(!v||(!hub',start)],'')
    edit('const resize=new ResizeObserver(queue);\n function paint(){',
         'const resize=new ResizeObserver(queue);\n'+(assets/'ruler-101.js').read_text()+'\n function paint(){')
    edit('const hide=()=>{root.hidden=true;signature=null;};',
         'const hide=()=>{reset101();root.hidden=true;signature=null;};')
    edit('   if(!p)return hide();\n   if(view!==v||page!==p){',
         '''   if(!p||p.hidden||(area==="design"&&!Re)||(area==="slides"&&(!rh||!ze)))return hide();
   if(view!==v||page!==p){''')
    edit('   const outer=["data","boards"].includes(area)?14:0;',
         '''   const native=area==="slides"||area==="design";
   if(native)z=b.width/(area==="slides"?1200:Re.document.width);
   const zy=native?b.height/(area==="slides"?mr():Re.document.height):z;
   if(!z||!zy)return hide();
   const outer=["data","boards"].includes(area)?14:0;''')
    edit('   const color=getComputedStyle(v).color;\n   // Calculate grid offsets',
         '''   const adaptive101=outer===0&&(dx<14||dy<14)&&!matchMedia("(forced-colors:active)").matches;
   const color=adaptive101?"#fff":getComputedStyle(v).color;
   // Calculate grid offsets''')
    edit('   const sig=[area,clipPath,localX,localY,w,h,dx,dy,z,',
         '''   const model101=state101(area,p);
   const sig=[area,model101.key,model101.enabled,...model101.x,"/",...model101.y,scale,clipPath,localX,localY,w,h,dx,dy,z,zy,''')
    edit('   draw(x,w,dx,z,false,color,dx+b.width);draw(y,h,dy,z,true,color,dy+b.height);',
         '''   root.classList.toggle("adaptive101",adaptive101);
   position101(model101,left,top,w,h,dx,dy,z,zy,b,scale,native);
   if(model101.enabled){
     draw(x,w,dx,z,false,color,dx+b.width);
     draw(y,h,dy,zy,true,color,dy+b.height);
   }''')
    edit('const key=[w,offset,z,vertical,color,devicePixelRatio,end]',
         'const key=[area,w,offset,z,vertical,color,devicePixelRatio,end]')
    edit('   ctx.textAlign="center";\n   ctx.textBaseline="middle";',
         '''   const axis101=vertical?labelsY101:labelsX101;
   const marks101=document.createDocumentFragment();
   ctx.textAlign="center";
   ctx.textBaseline="middle";''')
    edit('if(at-half>=17&&at+half<w)ctx.fillText(label,at,h/2);',
         '''if(at-half>=17&&at+half<w){
          if(area==="slides"||area==="design"){
            const mark=document.createElement("span");
            mark.textContent=label;
            mark.style[vertical?"top":"left"]=at+"px";
            marks101.append(mark);
          }else ctx.fillText(label,at,h/2);
       }''')
    edit('   }\n }\n const queue=()=>{if(!frame)frame=requestAnimationFrame(paint)};',
         '''   }
   axis101.replaceChildren(marks101);
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(paint)};''')
    # Snap to edges or centre, ahead of the optional grid. Alt always bypasses.
    edit('return {snap,enabled,zoom,queue};', 'return {snap,enabled,zoom,queue,guideSnap101,manual101,bounds101};')
    edit('zoom:p,hold:u.target.closest("[data-grip]")?',
         'zoom:p,frame101:layout86.bounds101("writer",h),hold:u.target.closest("[data-grip]")?')
    edit('h=!c&&i.altKey,{w:f,h:p}=Aw(a.item)',
         'bounds101=o.closest("#data-sheet")?layout86.bounds101("data",u):null,h=!c&&i.altKey,{w:f,h:p}=Aw(a.item)')
    for app,x,y,event,width,height in [
        ('writer','h.x+d.x','h.y+d.y','u','h.width','h.height'),
        ('boards','g.x+dx','g.y+dy','e','g.node.offsetWidth','g.node.offsetHeight'),
        ('data','o.offsetLeft+O','o.offsetTop+T','j','f','p')]:
        for axis,value,size in [('x',x,width),('y',y,height)]:
            relative = {'writer':f',a.frame101,h.{axis}',
                        'data':',bounds101,'+('o.offsetLeft' if axis=='x' else 'o.offsetTop'),
                        'boards':''}[app]
            edit(f'layout86.snap("{app}",{value},{event})',
                 f'layout86.guideSnap101("{app}","{axis}",{value},{size},{event}{relative})')
    edit('if(!c&&layout86.enabled("data",j)){',
         'if(!c&&(layout86.enabled("data",j)||layout86.manual101("data"))){')
    edit('7/d):{};for(let g of["x","y"])u[g]+=m[g]?.delta??0;',
         '''7/d):{};
       const guides101=layout86.manual101("motion");
       if(guides101&&!i.altKey)Object.assign(m,L6(p,[],guides101,7/d));
       for(let g of["x","y"])u[g]+=m[g]?.delta??0;''')
    edit('const coord=(d,w)=>Math.max(0,Math.min(1,layout86.snap("pdf",d/z,t)*z/w));',
         'const coord=(d,w,axis)=>Math.max(0,Math.min(1,layout86.guideSnap101("pdf",axis,d/z,0,t)*z/w));')
    edit('return a7(coord(t.clientX-e.left,e.width),coord(t.clientY-e.top,e.height),Di().rotation)',
         'return a7(coord(t.clientX-e.left,e.width,"x"),coord(t.clientY-e.top,e.height,"y"),Di().rotation)')
    return header,bundle
