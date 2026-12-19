// Use live editor models. A peek must not serialize every page to get the first page.
// Only immutable ProseMirror and CodeMirror snapshots qualify. Avoid retaining
// a document through a window ID, and never cache a live editor or PDF canvas.
const firstChunks91 = new WeakMap();
function firstPreview91(doc,make) {
  const cached=firstChunks91.get(doc);
  if(cached)return cached.cloneNode(true);
  const chunk=make();
  if(!chunk.querySelector?.("img,video,audio,iframe,canvas,object,embed,svg"))firstChunks91.set(doc,chunk.cloneNode(true));
  return chunk;
}
function toolkitLazyPeek86(record, content, signal) {
  if (!record) return false;
  const {workspace:area,id}=record;
  let count, estimate, render;
  if(area==="writer"){
    const doc=Ui.find(d=>d.documentId===id)?.editor.state.doc;
    if(!doc || !doc.content.size)return false;
    count=Math.ceil(doc.content.size/1200);
    estimate=540;
    render=(i,slot)=>{
      const make=()=>fet(doc.cut(i*1200,Math.min(doc.content.size,(i+1)*1200)).toJSON(),true);
      slot.append(i===0?firstPreview91(doc,make):make());
    };
  }else if(area==="slides"){
    const deck=Pc.get(id)?.deck;
    if(!deck?.slides.length)return false;
    count=deck.slides.length;estimate=215;
    render=(i,slot)=>{
      const slide=Po("div");
      wqe(deck,slide,i,true);
      slot.append(slide,Po("p","Folie "+(i+1)+" von "+count));
    };
  }else if(area==="text"){
    const doc=wi.find(d=>d.id===id)?.state.doc;
    if(!doc?.length)return false;
    count=Math.ceil(doc.length/1000);estimate=500;
    render=(i,slot)=>slot.append(i===0?firstPreview91(doc,()=>Po("pre",doc.sliceString(0,Math.min(doc.length,1000)))):Po("pre",doc.sliceString(i*1000,Math.min(doc.length,(i+1)*1000))));
  }else if(area==="data"){
    const sheet=ei.find(d=>d.id===id);
    if(!sheet?.cells.size)return false;
    let first=1000,last=0,left=80,right=0;
    for(const key of sheet.cells.keys()){
      const row=Math.floor(key/80),col=key%80;
      first=Math.min(first,row);last=Math.max(last,row);left=Math.min(left,col);right=Math.max(right,col);
    }
    const value=eb(sheet.cells), pending=vst(sheet);
    count=Math.ceil((last-first+1)/15);estimate=355;
    render=(i,slot)=>{
      const table=Oo("table"),head=table.insertRow();
      head.append(Oo("th"));
      for(let c=left;c<=Math.min(right,left+7);c++)head.append(Oo("th",Rm(c)));
      for(let r=first+i*15;r<=Math.min(last,first+i*15+14);r++){
        const row=table.insertRow();row.append(Oo("th",String(r+1)));
        for(let c=left;c<=Math.min(right,left+7);c++){
          const fmt=sheet.formats?.get(tr(r,c));
          let text;
          try{const x=value(r,c);text=V8(x,fmt,sheet.date1904)??_a(x)}catch{text=sheet.cells.get(tr(r,c))||""}
          if(pending?.row===r&&pending.column===c)text=pending.raw;
          const cell=Oo("td",text);HF(cell,fmt);toolkitPaintTableCell(cell,toolkitDataTableCell(sheet,r,c));row.append(cell);
        }
      }
      slot.append(table);
    };
  }else if(area==="pdf"){
    const file=gm.find(d=>d.id===id);
    if(!file?.project.pages.length || file.project.pages.some(p=>p.rotation||p.marks.length))return false;
    let reader;
    count=file.project.pages.length;estimate=440;
    render=async(i,slot)=>{
      reader??=o7(file.file,signal).then(f=>{
        if(signal.aborted) f.openedReader.close();
        else signal.addEventListener("abort",()=>f.openedReader.close(),{once:true});
        return f.openedReader;
      });
      const opened=await reader;
      if(slot.isConnected&&!signal.aborted)await opened.render(file.project.pages[i].source+1,1,slot,0,300);
    };
  }else return false;

  content.dataset.area=area;
  content.dataset.lazy86="";
  // Two spacers keep a finite scrollbar even for very large documents.
  const before=Po("div"),after=Po("div"),slots=new Map(),heights=new Map();
  content.append(before,after);
  const viewport=content.parentElement;
  let frame=0, busy=false;
  function paint(){
    frame=0;
    if(signal.aborted||busy||!content.isConnected)return;
    const top=viewport.scrollTop;
    let start=Math.min(count-1,Math.floor(top/estimate));
    function offset(n){
      let sum=n*estimate;
      for(const [index,height] of heights)if(index<n)sum+=height-estimate;
      return sum;
    }
    let low=0, high=count-1;
    while(low<high){
      const mid=Math.ceil((low+high)/2);
      if(offset(mid)<=top)low=mid;else high=mid-1;
    }
    start=low;
    const from=Math.max(0,start-1),to=Math.min(count,start+4);
    for(const [idx,slot] of slots)if(idx<from||idx>=to){slot.remove();slots.delete(idx)}
    before.style.height=offset(from)+"px";
    after.style.height=(offset(count)-offset(to))+"px";
    let next=after;
    for(let i=to-1;i>=from;i--){
      if(!slots.has(i)){
        const slot=Po("section");
        slot.style.minHeight=estimate+"px";
        slot.dataset.chunk86=i;
        next.before(slot);slots.set(i,slot);
      }
      next=slots.get(i);
    }
    for(const i of [start,start+1,start+2,start+3,start-1]){
      const slot=slots.get(i);
      if(!slot||slot.dataset.ready)continue;
      slot.dataset.ready="true";
      busy=true;
      (async()=>{
        try{await render(i,slot)}
        catch{if(!signal.aborted)slot.textContent="Ausschnitt nicht verfügbar."}
        if(signal.aborted)return;
        slot.style.minHeight="0";
        heights.set(i,Math.max(1,slot.offsetHeight));
        busy=false; queue();
      })();
      break;
    }
  }
  function queue(){if(!frame&&!signal.aborted)frame=requestAnimationFrame(paint)}
  viewport.addEventListener("scroll",queue,{passive:true,signal});
  signal.addEventListener("abort",()=>cancelAnimationFrame(frame),{once:true});
  queue();
  return true;
}
