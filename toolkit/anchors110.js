// PDF.js uses a separate text layer per rendered page. Do not silently drop a
// page whose text layer is still loading or belong to an unrelated selection.
function pdfRange110(range) {
  const start=range.startContainer.parentElement?.closest("#pdf-sheet-slot .textLayer");
  const end=range.endContainer.parentElement?.closest("#pdf-sheet-slot .textLayer");
  if(!start||!end||start===end)return;
  const first=+start.closest(".pdf-sheet-frame").dataset.pdf77;
  const last=+end.closest(".pdf-sheet-frame").dataset.pdf77;
  const parts=[];
  for(let page=first;page<=last;page++){
    const layer=Gk.children[page]?.querySelector(".textLayer"), model=Be.project.pages[page];
    if(!layer||!model)return null;
    const sub=document.createRange();
    sub.selectNodeContents(layer);
    if(page===first)sub.setStart(range.startContainer,range.startOffset);
    if(page===last)sub.setEnd(range.endContainer,range.endOffset);
    const pdfBoxes=pdf81Selection(sub,layer,true);
    if(!pdfBoxes?.length)continue;
    parts.push({kind:"pdf-text",page,pageId:model.id,pdfSource:model.source,pdfBoxes,quote:sub.toString().trim()});
  }
  if(!parts.length)return null;
  const quote=parts.map(p=>p.quote).join("\n");
  const before=range.cloneRange();before.selectNodeContents(start);
  before.setEnd(range.startContainer,range.startOffset);
  return {...parts[0],kind:"pdf-text",offset:before.toString().length,quote,
    pdfParts110:parts,label:"Seiten "+(first+1)+"–"+(last+1)+" · "+quote.slice(0,100)};
}
function pdfImport110(parts,pages) {
  if(!Array.isArray(parts))return [];
  const result=[];
  for(const item of parts){
    if(!Number.isInteger(item?.pdfSource)||!Array.isArray(item.pdfBoxes))continue;
    const page=pages.findIndex(p=>p.source===item.pdfSource);
    if(page<0)continue;
    const pdfBoxes=item.pdfBoxes.filter(b=>b&&[b.x,b.y,b.width,b.height].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    if(pdfBoxes.length)result.push({kind:"pdf-text",page,pageId:pages[page].id,pdfSource:item.pdfSource,pdfBoxes});
  }
  return result;
}
