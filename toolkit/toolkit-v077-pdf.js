let pdf77Observer, pdf77Comment, pdf77Outline, pdf77Scroll;
function pdf77Stop(){
  ++mL;
  pdf77Observer?.disconnect();
  pdf77Comment?.remove();
  pdf77Outline?.remove();
  rc.removeEventListener("scroll",pdf77Scroll);
}
function pdf77Activate(frame){
  const index=Number(frame.dataset.pdf77),layer=frame.querySelector(".pdf-mark-layer");
  if(!layer||!Be||!frame.isConnected||Dr===layer)return;
  yL();Uke();
  Be.page=index;Be.marked=null;Dr=layer;
  toolkitResetPdfPageSelection(index);
  CY();Bs();Yk();
}
async function pdf77Chapters(reader,entry,token){
  const {doc,outline}=await reader.chapters77();
  if(!outline?.length||token!==mL)return;
  const select=document.createElement("select");
  select.setAttribute("aria-label","Kapitel");
  select.add(new Option("Kapitel",""));
  const items=[];
  function append(nodes,depth){
    for(const node of nodes){
      select.add(new Option("  ".repeat(depth)+node.title,String(items.push(node)-1)));
      if(node.items?.length)append(node.items,depth+1);
    }
  }
  append(outline,0);
  select.onchange=async()=>{
    const item=items[select.value];select.value="";
    if(!item)return;
    try{
      const dest=typeof item.dest==="string"?await doc.getDestination(item.dest):item.dest;
      const source=Number.isInteger(dest?.[0])?dest[0]:await doc.getPageIndex(dest[0]);
      const page=entry.project.pages.findIndex(p=>p.source===source);
      if(token===mL&&page>=0)gv(page);
    }catch{if(token===mL)Bn("Kapitelziel nicht verfügbar.");}
  };
  select.id="pdf77-chapters";pdf77Outline=select;
  Pe("pdf-pages").querySelector("h2").append(select);
}
async function SA(){
  if(!Di()||Mh.hidden||!rc.clientWidth)return;
  const entry=Be,reader=wv,width=rc.clientWidth;
  const key=[entry.id,entry.zoom,width,NC.matches].join("/");
  if(Gk.firstElementChild?.dataset.key77===key)return;
  const old=Dr?.closest(".pdf-sheet-frame");
  const fraction=old?(rc.scrollTop-old.offsetTop)/old.offsetHeight:0;
  pdf77Stop();
  const token=mL;
  if(!await vL||token!==mL)return;
  const pages=entry.project.pages;
  const current=entry.page;
  const frames=[],near=new Set(),pending=new Set();
  let busy=false;
  function size(frame,page){
    const n=pf(entry.dimensions[page.source]||entry.dimensions[pages[current].source]);
    const ratio=page.rotation%180?n.width/n.height:1;
    const scale=Math.min(1.6,Math.max(1,width-(NC.matches?32:96))/n.width)*Number(entry.zoom)*ratio;
    frame.style.width=(page.rotation%180?n.height:n.width)*scale+"px";
    frame.style.height=(page.rotation%180?n.width:n.height)*scale+"px";
    frame.style.setProperty("--pdf-turn",page.rotation+"deg");
    return ratio;
  }
  function chapterAtCenter(){
    const center=rc.getBoundingClientRect().top+rc.clientHeight*.42;
    let closest,dist=Infinity;
    for(const f of near){
      if(!f.firstChild)continue;
      const rect=f.getBoundingClientRect();
      const d=Math.max(0,rect.top-center,center-rect.bottom);
      if(rect.bottom>rc.getBoundingClientRect().top&&rect.top<rc.getBoundingClientRect().bottom&&d<dist){dist=d;closest=f;}
    }
    if(closest&&!Zk&&!Jlt()&&document.getSelection()?.isCollapsed)pdf77Activate(closest);
  }
  async function pump(){
    if(busy)return;
    busy=true;
    while(token===mL&&pending.size){
      const f=pending.values().next().value;
      pending.delete(f);
      const index=+f.dataset.pdf77,page=pages[index];
      try{
        await npe(reader,entry,page);
        if(token!==mL)break;
        const holder=document.createElement("div");
        await reader.render(page.source+1,Number(entry.zoom)*size(f,page),holder,NC.matches?32:96,width);
        if(token!==mL)break;
        const sheet=holder.firstElementChild;
        if(!sheet||(!near.has(f)&&index!==entry.page))continue;
        f.replaceChildren(sheet);
        const previous=Dr,previousPage=entry.page;
        entry.page=index;
        try{
          const a=sheet;
          /*PDF77_LAYER*/
          if(page.marks.length||previousPage===index)qY();
          if(previousPage===index){Yk();if(OY){OY=false;Dr.focus({preventScroll:true});}}
        }finally{
          entry.page=previousPage;
          if(previousPage!==index)Dr=previous;
        }
      }catch(error){if(token===mL)Bn("Seite "+(index+1)+" konnte nicht angezeigt werden. "+error.message);}
    }
    busy=false;
    if(token===mL)chapterAtCenter();
  }
  try{
    await npe(reader,entry,pages[current]);
    if(token!==mL)return;
    pdf77Chapters(reader,entry,token).catch(()=>{});
    const fragment=document.createDocumentFragment();
    pages.forEach((page,index)=>{
      const f=document.createElement("div");
      f.className="pdf-sheet-frame";f.dataset.pdf77=index;f.dataset.key77=key;
      size(f,page);frames.push(f);fragment.append(f);
      for(const event of ["pointerdown","focusin"])f.addEventListener(event,()=>pdf77Activate(f),true);
    });
    Dr=null;
    Gk.replaceChildren(fragment);
    const target=frames[current];
    rc.scrollTop=old?target.offsetTop+fraction*target.offsetHeight:target.offsetTop-18;
    near.add(target);pending.add(target);
    pdf77Observer=new IntersectionObserver(entries=>{
      if(token!==mL)return;
      for(const {target:f,isIntersecting} of entries){
        if(isIntersecting){
          near.add(f);
          if(!f.firstChild)pending.add(f);
        }else{
          near.delete(f);pending.delete(f);
          if(!f.contains(Dr)&&!f.contains(document.getSelection()?.anchorNode))f.replaceChildren();
        }
      }
      pump();
    },{root:rc,rootMargin:"850px 0px"});
    frames.forEach(f=>pdf77Observer.observe(f));
    pdf77Scroll=()=>{pdf77Comment?.remove();chapterAtCenter()};
    rc.addEventListener("scroll",pdf77Scroll,{passive:true});
    await pump();
  }catch(error){if(token===mL)Bn("PDF konnte nicht angezeigt werden. "+error.message);}
}
document.addEventListener("selectionchange",()=>{
  pdf77Comment?.remove();
  const selection=document.getSelection();
  if(!selection?.rangeCount||selection.isCollapsed||!Be||Mh.hidden)return;
  const range=selection.getRangeAt(0);
  const layer=range.startContainer.parentElement?.closest("#pdf-sheet-slot .textLayer");
  if(!layer||!layer.contains(range.endContainer)||!selection.toString().trim())return;
  pdf77Activate(layer.closest(".pdf-sheet-frame"));
  const captured=toolkitCommentCapture("pdf",layer);
  if(!captured)return;
  const bounds=range.getBoundingClientRect();
  const button=pdf77Comment=document.createElement("button");
  button.type="button";button.id="pdf77-comment";button.textContent="Kommentieren";
  button.onpointerdown=e=>e.preventDefault();
  button.onclick=()=>{button.remove();toolkitOpenComments("pdf",captured);};
  document.body.append(button);
  button.style.left=Math.max(6,Math.min(innerWidth-button.offsetWidth-6,bounds.right-button.offsetWidth))+"px";
  button.style.top=(bounds.top>button.offsetHeight+12?bounds.top-button.offsetHeight-6:bounds.bottom+6)+"px";
});
