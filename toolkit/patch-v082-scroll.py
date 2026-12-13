"""Bound PDF page reuse, prioritize the viewport and skip sidebar churn on scroll."""
def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Unexpected PDF scroll anchor {old[:100]}')
        bundle=bundle.replace(old,new,1)

    start=bundle.index('  function chapterAtCenter(){',bundle.index('async function SA(){'))
    end=bundle.index('  async function pump(){',start)
    bundle=bundle[:start]+'''  // Preserve up to 8 recently rendered sheets, capped at 12M canvas pixels.
  // A focused editor or live text selection must survive beyond the cache limit.
  const cold=new Map();
  let pixels=0,rendering;
  function trim(){
    for(const [f,cost] of cold){
      if(cold.size<=8&&pixels<=12e6)break;
      const selection=document.getSelection();
      if(f.contains(Dr)||f.contains(document.activeElement)||
         (selection?.rangeCount&&!selection.isCollapsed&&selection.getRangeAt(0).intersectsNode(f)))continue;
      cold.delete(f);pixels-=cost;
      f.replaceChildren();
    }
  }
  let settle;
  function chapterAtCenter(){
    clearTimeout(settle);
    settle=setTimeout(()=>{
      if(token!==mL||Mh.hidden||Zk||Jlt()||!document.getSelection()?.isCollapsed)return;
      const viewport=rc.getBoundingClientRect(),center=viewport.top+rc.clientHeight*.42;
      let closest,dist=Infinity;
      for(const f of near){
        if(!f.firstChild)continue;
        const rect=f.getBoundingClientRect(),d=Math.max(0,rect.top-center,center-rect.bottom);
        if(rect.bottom>viewport.top&&rect.top<viewport.bottom&&d<dist){dist=d;closest=f;}
      }
      if(closest)pdf77Activate(closest);
      trim();
    },85);
  }
  function nextPage(){
    if(pending.size===1)return pending.values().next().value;
    const center=rc.scrollTop+rc.clientHeight*.42-Gk.offsetTop;
    let frame,min=Infinity;
    for(const f of pending){
      const y=f.offsetTop;
      const distance=Math.max(0,y-center,center-y-f.offsetHeight);
      if(distance<min){frame=f;min=distance;}
    }
    return frame;
  }
'''+bundle[end:]
    edit('      const f=pending.values().next().value;', '      const f=rendering=nextPage();')
    edit('''        if(token!==mL)break;
        const holder=document.createElement("div");''','''        if(token!==mL)break;
        if(!near.has(f))continue;
        const holder=document.createElement("div");''')
    edit('if(!sheet||(!near.has(f)&&index!==entry.page))continue;', 'if(!sheet||!near.has(f))continue;')
    edit('''      }catch(error){if(token===mL)Bn("Seite "+(index+1)+" konnte nicht angezeigt werden. "+error.message);}''',
         '''      }catch(error){if(token===mL)Bn("Seite "+(index+1)+" konnte nicht angezeigt werden. "+error.message);}
      finally{rendering=null;}''')
    edit('''          if(!f.firstChild)pending.add(f);
        }else{
          near.delete(f);pending.delete(f);
          if(!f.contains(Dr)&&!f.contains(document.getSelection()?.anchorNode))f.replaceChildren();''',
         '''          if(cold.has(f)){pixels-=cold.get(f);cold.delete(f);}
          if(!f.firstChild&&f!==rendering)pending.add(f);
        }else{
          near.delete(f);pending.delete(f);
          if(f.firstChild&&!cold.has(f)){
            const canvas=f.querySelector("canvas");
            const cost=canvas?canvas.width*canvas.height:0;
            cold.set(f,cost);pixels+=cost;
          }''')
    edit('''      pump();
    },{root:rc,rootMargin:"850px 0px"});''','''      trim();
      if(pending.size)pump();
    },{root:rc,rootMargin:Math.min(1400,Math.max(850,rc.clientHeight*1.5))+"px 0px"});''')
    edit('''    pdf77Scroll=()=>{pdf77Comment?.remove();chapterAtCenter()};''','''    pdf77Scroll=()=>{
      if(pdf77Comment?.isConnected)pdf77Comment.remove();
      chapterAtCenter();
    };''')
    # Long documents used to reset all sidebar controls, including the title,
    # citation settings, references and zoom, on each page boundary.
    edit('''  toolkitResetPdfPageSelection(index);
  CY();Bs();Yk();''','''  toolkitResetPdfPageSelection(index);
  // No layout reads between writes: scrolling does not change the page-list window.
  const list=Pe("pdf-page-list");
  list.querySelector('[aria-current="page"]')?.removeAttribute("aria-current");
  list.querySelector('button[data-index="'+index+'"]')?.setAttribute("aria-current","page");
  for(const node of list.querySelectorAll('button[aria-pressed="true"]'))node.setAttribute("aria-pressed","false");
  const position=Pe("pdf-jump-page"),count=z1();
  if(document.activeElement!==position){
    position.value=String(index+1);
    position.removeAttribute("aria-invalid");position.setCustomValidity("");
  }
  Pe("pdf-position").textContent="Seite "+(index+1)+" von "+count;
  Pe("pdf-prev").disabled=index===0;
  Pe("pdf-next").disabled=index===count-1;
  toolkitPdfPageActions();Yk();''')
    edit("for(const layer of Gk.querySelectorAll('.pdf-mark-layer'))layer.dataset.mode=t;", "for(const layer of Gk.querySelectorAll('.pdf-mark-layer')){layer.dataset.mode=t;layer.tabIndex=t==='read'?-1:0;}")
    edit('document.addEventListener("scroll",m,{capture:!0,passive:!0})',
         'document.addEventListener("scroll",event=>{if(event.target?.id!=="pdf-viewer"||!n.hidden||!r.hidden)m()},{capture:!0,passive:!0})')
    edit('f.className="pdf-sheet-frame";f.dataset.pdf77=index;', 'f.className="pdf-sheet-frame";f.style.contain="layout style";f.dataset.pdf77=index;')
    edit('for(const event of ["pointerdown","focusin"])f.addEventListener(event,()=>pdf77Activate(f),true);',
         'for(const event of ["pointerdown","focusin"])f.addEventListener(event,()=>{clearTimeout(settle);pdf77Activate(f)},true);')
    return header,bundle
