"""Use actual, bounded PDF rasters in flight. Restore editable sheets at rest."""


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f'Unexpected PDF scroll anchor {key[:95]}')
        bundle = bundle.replace(key, replacement)

    # Reuse the reader's generation and cancel handle. Never expose a canvas
    # until PDF.js has painted it, or carry a thumbnail into a different file.
    edit('  cancel92(){', '''  async raster100(num,rotation){
    const source=this.#t;
    if(!source)return;
    const generation=++this.#a;
    const page=await source.getPage(num);
    if(generation!==this.#a)return;
    const turn=(page.rotate+rotation+360)%360;
    const natural=page.getViewport({scale:1,rotation:turn});
    const scale=Math.min(1024/Math.max(natural.width,natural.height),
      Math.sqrt(420000/(natural.width*natural.height)));
    const viewport=page.getViewport({scale,rotation:turn});
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.ceil(viewport.width));
    canvas.height=Math.max(1,Math.ceil(viewport.height));
    const task=this.#n=page.render({canvas,canvasContext:canvas.getContext("2d"),viewport});
    try{
      await task.promise;
      if(generation===this.#a)return canvas;
    }catch(error){
      if(generation===this.#a)throw error;
    }finally{
      if(task===this.#n)this.#n=null;
      page.cleanup();
    }
  }
  cancel92(){''')
    edit('  stop92=()=>{if(rendering)reader.cancel92()};', '''  // Reserve only zero-pixel surfaces. Creating and removing the entire
  // text layer on every page boundary forces document-wide style updates.
  const flight100=pages.length>4;
  const cold100=new Set();
  let fast100=false,idle100,preparing100=false;
  function reserve100(f){
    if(!flight100||f.firstChild)return;
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=0;
    canvas.setAttribute("aria-hidden","true");
    canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    f.append(canvas);
  }
  const sheet100=f=>f.firstElementChild?.classList.contains("refs-pdf-sheet");
  function queue100(f){
    if(f!==rendering&&!sheet100(f)&&(!fast100||!f.firstChild?.width))pending.add(f);
  }
  function trim100(){
    // Annotated pages and pointer tools still use full sheets during a fling.
    // Enforce the cold pixel limit even if the scroll never settles.
    trim();
    for(const f of cold100){
      if(sheet100(f))continue;
      cold100.delete(f);
      reserve100(f);
    }
  }
  function retire100(f){
    if(sheet100(f)){
      cold100.add(f);
      park(f);
    }else if(f.firstChild?.width){
      f.firstChild.width=f.firstChild.height=0;
    }
  }
  function glide100(){
    clearTimeout(idle100);
    fast100=true;
    idle100=setTimeout(()=>{
      if(token!==mL)return;
      fast100=false;
      for(const f of near)queue100(f);
      trim100();
      if(pending.size)pump();
    },90);
  }
  stop92=()=>{
    clearTimeout(idle100);
    clearTimeout(settle);
    if(rendering)reader.cancel92();
  };''')
    edit('      if(closest)pdf77Activate(closest);\n      trim();',
         '      if(closest)pdf77Activate(closest);\n      trim100();')
    edit('''      for(const f of near){
        if(!f.firstChild)continue;''', '''      for(const f of near){
        if(!sheet100(f))continue;''')
    edit('''        if(discard92||!near.has(f))continue;
        const holder=document.createElement("div");''','''        if(discard92||!near.has(f))continue;
        // Keep authored marks, the active editor and pointer tools live.
        if(fast100&&U0==="read"&&index!==entry.page&&!page.marks.length){
          if(!f.firstChild?.width){
            size(f,page);
            preparing100=true;
            const raster=await reader.raster100(page.source+1,page.rotation);
            if(token!==mL)break;
            if(discard92||!near.has(f)||!raster)continue;
            const canvas=f.firstChild;
            canvas.width=raster.width;
            canvas.height=raster.height;
            canvas.getContext("2d").drawImage(raster,0,0);
          }
          if(!fast100)pending.add(f);
          continue;
        }
        const holder=document.createElement("div");''')
    edit('finally{if(discard92&&near.has(f)&&!f.firstChild)pending.add(f);rendering=null;}',
         '''finally{
        rendering=null;
        if(discard92&&near.has(f))queue100(f);
        preparing100=false;
      }''')
    edit('      size(f,page);frames.push(f);fragment.append(f);',
         '      size(f,page);reserve100(f);frames.push(f);fragment.append(f);')
    edit('const ahead=Math.min(2100,Math.max(850,rc.clientHeight*2));',
         'const ahead=Math.min(3200,Math.max(1100,rc.clientHeight*3.5));')
    edit('const behind=Math.min(700,Math.round(ahead*.55));',
         'const behind=Math.min(1500,Math.round(ahead*.55));')
    edit('''          keep(f);
          if(!f.firstChild&&f!==rendering)pending.add(f);''','''          cold100.delete(f);
          keep(f);
          queue100(f);''')
    edit('''          park(f);
        }
      }
      trim();
      if(pending.size)pump();''','''          retire100(f);
        }
      }
      trim100();
      if(pending.size)pump();''')
    edit('''      if(y!==last92)direction92=y>last92?1:-1;''','''      if(flight100&&(fast100||Math.abs(y-last92)>35)){
        glide100();
        if(rendering&&!discard92){
          const box=rendering.getBoundingClientRect(),view=rc.getBoundingClientRect();
          const margin=preparing100?3200:0;
          if(box.bottom<view.top-margin||box.top>view.bottom+margin){
            discard92=true;
            reader.cancel92();
          }
        }
      }
      if(y!==last92)direction92=y>last92?1:-1;''')
    return header, bundle
