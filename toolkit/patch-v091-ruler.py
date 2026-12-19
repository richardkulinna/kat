"""Word-like visual hierarchy. The document's coordinate system stays intact."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError('Ruler 091: '+old[:60])
        bundle=bundle.replace(old,new)
    start=bundle.index('function interval88(zoom,extent)')
    edit(bundle[start:bundle.index(' const layout86=(()=>{',start)],'''function interval88(zoom,extent){
   const digits=String(Math.ceil(extent)).length;
   const target=Math.max(40,6*digits+16)/Math.max(.001,zoom||1);
   const factor=10**Math.floor(Math.log10(target));
   return Math.max(1,Math.ceil(factor*([1,2,2.5,4,5,8,10].find(n=>n*factor>=target)||10)));
 }
 ''')
    edit('function draw(canvas,w,offset,z,vertical,color){','function draw(canvas,w,offset,z,vertical,color,end){')
    edit('const key=[w,offset,z,vertical,color,devicePixelRatio]', 'const key=[w,offset,z,vertical,color,devicePixelRatio,end]')
    edit('draw(x,w,dx,z,false,color);draw(y,h,dy,z,true,color);',
         'draw(x,w,dx,z,false,color,dx+b.width);draw(y,h,dy,z,true,color,dy+b.height);')
    start=bundle.index('   const unit=interval88(z,')
    edit(bundle[start:bundle.index('\n }\n const queue=',start)],'''   const unit=interval88(z,(end-offset)/z);
   canvas.dataset.interval=String(unit);
   const parts=unit*z>=48?4:2;
   const gap=unit*z/parts;
   ctx.textAlign="center";
   ctx.textBaseline="middle";
   for(let i=Math.max(0,Math.ceil(-offset/gap));offset+i*gap<Math.min(end,w);i++){
     const at=Math.round(offset+i*gap);
     if(at<17)continue;
     if(i%parts===0){
       const label=String(i/parts*unit),half=ctx.measureText(label).width/2;
       if(at-half>=17&&at+half<w)ctx.fillText(label,at,h/2);
     }else{
       const len=i%parts===parts/2?5:2;
       ctx.fillRect(at,vertical?0:h-len,1,len);
     }
   }''')
    edit('i*n/5+"px"', 'i*n/(i*n>=48?4:2)+"px"')
    edit('html:root body .slide-ruler-y span{writing-mode:vertical-rl;right:2px}', '''html:root body .slide-ruler-y span{writing-mode:vertical-rl;right:2px;border:none;transform:translateY(-50%)}
html:root body .slide-ruler-x span{border:none;transform:translateX(-50%)}
html:root body :is(.slide-ruler,.design-ruler){overflow:hidden}''')
    return header,bundle
