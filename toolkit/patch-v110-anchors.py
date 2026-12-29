"""One editable comment, an independent set of text quadrilaterals per PDF page."""
from pathlib import Path

def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        assert bundle.count(key)==1, (key[:80],bundle.count(key))
        bundle=bundle.replace(key,replacement)
    js=Path(__file__).with_name("anchors110.js").read_text()
    edit('function pdf81ClearSelection(){',js+'\nfunction pdf81ClearSelection(){')
    edit('''  if(!layer.contains(range.endContainer)){
    for(const part of Gk.querySelectorAll(".textLayer"))if(range.intersectsNode(part))pdf81Selection(range,part);
    return;
  }
  pdf81Selection(range,layer);
  if(pdf84Pointer!==null)return;
  pdf77Activate(layer.closest(".pdf-sheet-frame"));
  const captured=toolkitCommentCapture("pdf",layer);
  if(!captured)return;
  const frame100=layer.closest(".pdf-sheet-frame");''','''  const multi=!layer.contains(range.endContainer);
  if(multi){
    for(const part of Gk.querySelectorAll(".textLayer"))if(range.intersectsNode(part))pdf81Selection(range,part);
  }else pdf81Selection(range,layer);
  if(pdf84Pointer!==null)return;
  const clicked=multi?selection.focusNode?.parentElement?.closest(".textLayer")??layer:layer;
  const frame100=clicked.closest(".pdf-sheet-frame");
  if(!frame100)return;
  pdf77Activate(frame100);
  const captured=toolkitCommentCapture("pdf",clicked);
  if(!captured)return;''')
    edit('''    const selection = target && toolkitSpeechSelection(target);
    const layer = selection?.element?.closest(".textLayer");''','''    const sel110=getSelection();
    if(sel110?.rangeCount && !sel110.isCollapsed){
      const cross=pdfRange110(sel110.getRangeAt(0));
      if(cross!==undefined)return cross;
    }
    const selection = target && toolkitSpeechSelection(target);
    const layer = selection?.element?.closest(".textLayer");''')
    edit('''    const a=row.anchor;
    if(row.anchorRemoved''','''    for(const a of row.anchor?.pdfParts110?.length ? row.anchor.pdfParts110 : [row.anchor]){
    if(row.anchorRemoved''')
    edit('''  const bytes = await H3(entry, {...options,reviewNotes:notes});''','''  }
  const bytes = await H3(entry, {...options,reviewNotes:notes});''')
    edit('''    const id="kt-"+String(row.id).replace(/[^a-z0-9-]/gi,"").slice(0,116);''','''    const id="kt-"+String(row.id).replace(/[^a-z0-9-]/gi,"").slice(0,116)+(row.anchor.pdfParts110?"-"+index:"");''')
    edit('''          if(Number.isFinite(a.pdfPoint?.x)&&Number.isFinite(a.pdfPoint.y))''','''          const parts=pdfImport110(a.pdfParts110,r.project.pages);
          if(parts.length)Object.assign(anchor,parts[0],{pdfParts110:parts});
          if(Number.isFinite(a.pdfPoint?.x)&&Number.isFinite(a.pdfPoint.y))''')
    edit('''function toolkitCommentInlineProjection(scope, comment, workspace, context, portal, row) {
  const target''','''function toolkitCommentInlineProjection(scope, comment, workspace, context, portal, row) {
  const active110=comment.anchor?.pdfParts110?.find(part=>toolkitCommentPdfPage(part)===Be?.page);
  const display110=active110?{...comment.anchor,...active110}:comment.anchor;
  const target''')
    edit('toolkitCommentInlineTarget(scope, comment.anchor, workspace, context);','toolkitCommentInlineTarget(scope, display110, workspace, context);')
    edit('boxes=comment.anchor.pdfBoxes.map(box=>{','boxes=display110.pdfBoxes.map(box=>{')
    edit('''    const left = Math.max(8, Math.min(innerWidth - bounds.width - 8, anchor.right + 6));''','''    if(document.body.dataset.activeWorkspace==="pdf"){
      const gap=10;
      const left=anchor.right+gap+bounds.width<=innerWidth-gap ? anchor.right+gap :
        anchor.left-bounds.width-2*gap>=0 ? anchor.left-bounds.width-gap : null;
      if(left!==null){
        place(node,{left,top:Math.max(gap,Math.min(innerHeight-bounds.height-gap,anchor.top-gap))});
        return;
      }
    }
    const left = Math.max(8, Math.min(innerWidth - bounds.width - 8, anchor.right + 6));''')
    # Reuse completed previews on direction changes. Never cache the full editable sheet here.
    edit('  const cold100=new Set();','  const cold100=new Set(),recent110=new Map();')
    edit('''      f.firstChild.width=f.firstChild.height=0;''','''      const canvas=f.firstChild;
      recent110.set(f,canvas);
      f.replaceChildren();reserve100(f);
      if(recent110.size>10){
        const [old,surface]=recent110.entries().next().value;
        recent110.delete(old);surface.width=surface.height=0;
      }''')
    edit('''          cold100.delete(f);
          keep(f);''','''          cold100.delete(f);
          if(recent110.has(f)){
            const canvas=recent110.get(f);recent110.delete(f);
            if(!f.firstChild?.width&&!sheet100(f))f.replaceChildren(canvas);
          }
          keep(f);''')
    edit('''            const canvas=f.firstChild;
            canvas.width=raster.width;
            canvas.height=raster.height;
            canvas.getContext("2d").drawImage(raster,0,0);''','''            raster.style.cssText=f.firstChild.style.cssText;
            raster.setAttribute("aria-hidden","true");
            f.replaceChildren(raster);''')
    return header,bundle
