"""Preserve PDF text rendering and serialize text-anchored review notes."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Unexpected PDF anchor {old[:80]}')
        bundle=bundle.replace(old,new)
    # The PDF canvas supplies the glyphs. Contrast recoloring on a CSS highlight
    # would expose a second, horizontally stretched copy when selection clears.
    edit("        const replacement = choose(text.parentElement);",'''        if (text.parentElement.closest("#pdf-sheet-slot .textLayer")) return;
        const replacement = choose(text.parentElement);''')
    edit('document.addEventListener("selectionchange",()=>{\n  pdf77Comment?.remove();','''
let pdf81Paint=[];
function pdf81ClearSelection(){
  for(const node of pdf81Paint)node.remove();
  pdf81Paint=[];
}
function pdf81Selection(range,layer){
  const frame=layer.closest(".pdf-sheet-frame"),page=frame.getBoundingClientRect();
  if(!page.width || !page.height)return;
  const overlay=document.createElement("div");
  overlay.className="pdf81-selection";
  overlay.setAttribute("aria-hidden","true");
  const single=range.startContainer===range.endContainer && range.startContainer.parentElement?.closest("span[role=presentation]");
  const spans=single?[single]:layer.querySelectorAll("span[role=presentation]");
  const vertical=Number(Be.project.pages[Number(frame.dataset.pdf77)]?.rotation)%180!==0;
  // DOM text range boxes include browser leading. Clamp them to PDF.js's
  // positioned single-em text boxes, preserving the selected horizontal range.
  for(const span of spans){
    const text=span.firstChild;
    if(!text||text.nodeType!==3||!range.intersectsNode(text))continue;
    const run=document.createRange();
    run.setStart(text,text===range.startContainer?range.startOffset:0);
    run.setEnd(text,text===range.endContainer?range.endOffset:text.length);
    if(run.collapsed)continue;
    const box=span.getBoundingClientRect();
    for(const rect of run.getClientRects()){
      const x=vertical?box.left:rect.left,y=vertical?rect.top:box.top;
      const w=vertical?box.width:rect.width,h=vertical?rect.height:box.height;
      if(w<=0||h<=0)continue;
      const strip=document.createElement("i");
      Object.assign(strip.style,{left:100*(x-page.left)/page.width+"%",top:100*(y-page.top)/page.height+"%",
        width:100*w/page.width+"%",height:100*h/page.height+"%"});
      overlay.append(strip);
    }
  }
  if(overlay.childElementCount){
    frame.append(overlay);
    pdf81Paint.push(overlay);
  }
}
let pdf84Pointer=null, pdf84Frame=0;
function pdf84Schedule(){
  if(!pdf84Frame)pdf84Frame=requestAnimationFrame(pdf84Paint);
}
document.addEventListener("pointerdown",event=>{
  if(event.button!==0||!event.target.closest?.("#pdf-sheet-slot .textLayer"))return;
  pdf84Pointer=event.pointerId;
  pdf77Comment?.remove();
},true);
function pdf84End(event){
  if(pdf84Pointer===null || (event.type!=="blur" && event.pointerId!==pdf84Pointer))return;
  pdf84Pointer=null;pdf84Schedule();
}
for(const name of ["pointerup","pointercancel","blur"])window.addEventListener(name,pdf84End,true);
document.addEventListener("selectionchange",()=>{
  if(pdf81Paint.length||pdf77Comment?.isConnected||(Be&&!Mh.hidden))pdf84Schedule();
});
const pdf84Paint=(()=>{
  pdf84Frame=0;
  pdf81ClearSelection();
  pdf77Comment?.remove();''')
    edit('  if(!layer||!layer.contains(range.endContainer)||!selection.toString().trim())return;', '''  if(!layer||(!pdf84Pointer&&!selection.toString().trim()))return;
  if(!layer.contains(range.endContainer)){
    for(const part of Gk.querySelectorAll(".textLayer"))if(range.intersectsNode(part))pdf81Selection(range,part);
    return;
  }
  pdf81Selection(range,layer);
  if(pdf84Pointer!==null)return;''')
    edit('    return anchor ? {...anchor, page: Be.page, pageId: Di()?.id, label:', '''    const box=layer.getBoundingClientRect(),hit=selection.range.getClientRects()[0];
    const point=hit&&box.width&&box.height?a7((hit.left-box.left)/box.width,(hit.top-box.top)/box.height,Di().rotation):null;
    return anchor ? {...anchor, pdfPoint:point, pdfSource:Di()?.source, page: Be.page, pageId: Di()?.id, label:''')
    edit('pageId: Di()?.id, markId: mark.dataset.markId', 'pageId: Di()?.id, pdfSource: Di()?.source, markId: mark.dataset.markId')
    edit('  if (!anchor.pageId) return anchor.page;', """  if (!anchor.pageId) {
    if (Number.isInteger(anchor.pdfSource) && pages[anchor.page]?.source !== anchor.pdfSource)
      return pages.findIndex(page=>page.source===anchor.pdfSource);
    return anchor.page;
  }""")
    edit('  const bytes = await H3(entry, options);','''
  // Work on a snapshot. Never add duplicate annotations to the editable model.
  const key="document-comments:v1:"+(toolkitIsolationPrefix()||"shared")+":pdf:"+encodeURIComponent(entry.id);
  const rows=entry.id?await Br("decks",key):null;
  const notes=new Map();
  for(const row of Array.isArray(rows)?rows:[]){
    const a=row.anchor;
    if(row.anchorRemoved||!a||!["pdf-text","pdf-mark"].includes(a.kind)||!row.text?.trim())continue;
    let index=a.pageId?entry.project.pages.findIndex(page=>page.id===a.pageId):a.page;
    if(!a.pageId && Number.isInteger(a.pdfSource) && entry.project.pages[index]?.source!==a.pdfSource)
      index=entry.project.pages.findIndex(page=>page.source===a.pdfSource);
    const page=entry.project.pages[index];
    if(!page)continue;
    const mark=a.kind==="pdf-mark"?page.marks.find(m=>m.id===a.markId):a.pdfPoint;
    if(a.kind==="pdf-mark"&&!mark)continue;
    const id="kt-"+String(row.id).replace(/[^a-z0-9-]/gi,"").slice(0,116);
    if(page.marks.some(m=>m.id===id))continue;
    if(!notes.has(index))notes.set(index,[]);
    const list=notes.get(index);
    list.push({id,kind:"note",text:row.text,color:"#0c7ffb",
      x:Number.isFinite(mark?.x)?Math.max(0,Math.min(.96,mark.x)):.94,
      y:Number.isFinite(mark?.y)?Math.max(0,Math.min(.96,mark.y)):.04+(list.length%20)*.044});
  }
  const bytes = await H3(entry, {...options,reviewNotes:notes});''')
    edit('async function H3({project:t,file:e},{collectNotes:n=!1,','async function H3({project:t,file:e},{reviewNotes,collectNotes:n=!1,')
    edit('g.length&&f.pushOperators(No())}l.count&&','''g.length&&f.pushOperators(No());
      for(const note of reviewNotes?.get(h)??[])if(!g.some(mark=>mark.id===note.id))bTt(s,f,note,w);
    }l.count&&''')
    header=header.replace("</head>",'''<style>
html:root body #pdf-sheet-slot .textLayer :is(span,br){
  transition:none!important;animation:none!important;user-select:text!important;-webkit-user-select:text!important;cursor:text;
  color:transparent!important;-webkit-text-fill-color:transparent!important;
}
html:root body #pdf-sheet-slot .textLayer ::selection,
html:root body #pdf-sheet-slot .textLayer::selection{
  background:transparent!important;color:transparent!important;-webkit-text-fill-color:transparent!important;
}
.pdf81-selection{position:absolute;inset:0;pointer-events:none;user-select:none;z-index:2;overflow:hidden;mix-blend-mode:multiply}
.pdf81-selection i{position:absolute;pointer-events:none;background:var(--toolkit-selection-overlay,rgb(12 127 251/.25))}
@media print{.pdf81-selection{display:none}}
</style></head>''')
    return header,bundle
