"""Prioritize PDF sheets ahead of the visible pages and reuse unscaled text."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key[:90])
        bundle=bundle.replace(key,replacement)
    # Share immutable text runs across zoom and rotation. Archive only completed
    # streams, so cancellation still propagates to the PDF worker.
    edit('async render(e,n,r,i=18,o=r.clientWidth){let a=this.#t;', '''#runs92=new Map();
  source92(page,num,source){
    const hits=this.#runs92;
    if(hits.has(num)){
      const text=hits.get(num);
      hits.delete(num);hits.set(num,text);
      return text;
    }
    const stream=page.streamTextContent();
    if(!globalThis.TransformStream)return stream;
    let text={items:[],styles:Object.create(null),lang:null},length=0;
    return stream.pipeThrough(new TransformStream({
      transform(chunk,sink){
        if(text){
          for(const run of chunk.items)length+=run.str?.length||0;
          if(text.items.length+chunk.items.length>3000||length>32000)text=null;
          else{
            text.items.push(...chunk.items);
            Object.assign(text.styles,chunk.styles);
            text.lang??=chunk.lang;
          }
        }
        sink.enqueue(chunk);
      },
      flush:()=>{
        if(!text||this.#t!==source)return;
        if(hits.size>=24)hits.delete(hits.keys().next().value);
        hits.set(num,text);
      }
    }));
  }
  cancel92(){
    ++this.#a;
    this.#n?.cancel();this.#r?.cancel();
  }
  async render(e,n,r,i=18,o=r.clientWidth,cache92=false){let a=this.#t;''')
    edit('textContentSource:l.streamTextContent(),container:m,viewport:d','textContentSource:cache92?this.source92(l,e,a):l.streamTextContent(),container:m,viewport:d')
    edit('close(){this.#o++,this.#a++,this.#s.clear()', 'close(){this.#runs92.clear();this.#o++,this.#a++,this.#s.clear()')
    edit('function pdf77Stop(){\n  ++mL;', '''let stop92;
function pdf77Stop(){
  stop92?.();stop92=null;
  ++mL;''')
    edit('  let rendering;\n  let settle;', '''  let rendering,discard92=false;
  stop92=()=>{if(rendering)reader.cancel92()};
  let direction92=1,last92=rc.scrollTop;
  function choose92(){
    if(pending.size<=1)return nextPage(pending);
    const viewport=rc.getBoundingClientRect();
    let first=null,cost=Infinity;
    for(const frame of pending){
      const {top,bottom}=frame.getBoundingClientRect();
      // Visible pages always win, then pages ahead of the current direction.
      const distance=top>=viewport.bottom?top-viewport.bottom+(direction92<0?5000:0):
        bottom<=viewport.top?viewport.top-bottom+(direction92>0?5000:0):-1;
      if(distance<cost){first=frame;cost=distance}
    }
    return first;
  }
  let settle;''')
    edit('const f=rendering=nextPage(pending);','const f=rendering=choose92();discard92=false;')
    edit('''        if(!near.has(f))continue;
        const holder=document.createElement("div");''','''        if(discard92||!near.has(f))continue;
        const holder=document.createElement("div");''')
    edit('size(f,page),holder,NC.matches?32:96,width);','size(f,page),holder,NC.matches?32:96,width,true);')
    edit('if(!sheet||!near.has(f))continue;','if(discard92||!sheet||!near.has(f))continue;')
    edit('          near.delete(f);pending.delete(f);\n          park(f);','''          near.delete(f);pending.delete(f);
          if(f===rendering){discard92=true;reader.cancel92()}
          park(f);''')
    edit('finally{rendering=null;}','finally{if(discard92&&near.has(f)&&!f.firstChild)pending.add(f);rendering=null;}')
    edit('    pdf77Observer=new IntersectionObserver(entries=>{','''    let observed92=1;
    function observe92(direction){
      pdf77Observer?.disconnect();
      observed92=direction;
      const ahead=Math.min(2100,Math.max(850,rc.clientHeight*2));
      const behind=Math.min(700,Math.round(ahead*.55));
      const margins=direction>0?[behind,ahead]:[ahead,behind];
      pdf77Observer=new IntersectionObserver((entries,observer)=>{
      if(observer!==pdf77Observer)return;''')
    edit('''    },{root:rc,rootMargin:Math.min(1400,Math.max(850,rc.clientHeight*1.5))+"px 0px"});
    frames.forEach(f=>pdf77Observer.observe(f));
    pdf77Scroll=()=>{''','''      },{root:rc,rootMargin:margins[0]+"px 0px "+margins[1]+"px 0px"});
      frames.forEach(f=>pdf77Observer.observe(f));
    }
    observe92(1);
    let pivot92=last92=rc.scrollTop;
    pdf77Scroll=()=>{
      const y=rc.scrollTop;
      if(y!==last92)direction92=y>last92?1:-1;
      last92=y;
      // Ignore small trackpad reversals before changing the preload direction.
      if(direction92===observed92)pivot92=y;
      else if(Math.abs(y-pivot92)>80){pivot92=y;observe92(direction92)}''')
    return header,bundle
