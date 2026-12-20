"""One PDF checklist for page notes and anchored review comments."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    button='<button id="review92" type="button" data-ui-icon="list-checks" data-pdf-needs-document disabled>Prüfliste</button>'
    anchor='<button type="button" data-pdf-mode="read"'
    assert header.count(anchor)==1
    header=header.replace(anchor,button+anchor)
    edit('function toolkitInstallCommentReview() {',HELPERS+'''
function toolkitInstallCommentReview() {
  const button92=Pe("review92");
  button92.addEventListener("click",()=>toolkitCommentReviewOpen(toolkitCommentScope("pdf"),button92));''')
    edit('    subtitle.textContent = scope.title;','''    dialog.toggleAttribute("data-pdf-review92",scope.area==="pdf");
    title.textContent=scope.area==="pdf"?"PDF-Prüfliste":toolkitCommentReviewTitle;
    subtitle.textContent = scope.title;''')
    edit('      render();\n    } catch { if (session === current && dialog.open) status.textContent = "Kommentare konnten nicht geladen werden."; }','''      if(current.scope.area==="pdf"&&toolkitCommentReviewCurrent(current.scope)){
        // Page notes use the PDF undo stack. Do not copy them into the review database.
        const items=[];
        for(const [page,p] of Be.project.pages.entries()){
          for(const mark of p.marks)if(mark.kind==="note"){
            items.push({id:"note92-"+p.id+"-"+mark.id,mark92:mark,resolved:mark.resolved92===true,
              text:mark.text||"Notiz",anchor:{kind:"pdf-mark",page,pageId:p.id,markId:mark.id,label:"Notiz"}});
          }
        }
        records=[...records,...items].map(row=>{
          const index=toolkitCommentPdfPage(row.anchor);
          return {...row,page92:index,anchor:{...row.anchor,label:"Seite "+(index+1)+" · "+
            (row.anchor.label||"Kommentar").replace(/^Seite [0-9]+ · /,"")}};
        }).sort((a,b)=>a.page92-b.page92);
      }
      render();
    } catch { if (session === current && dialog.open) status.textContent = "Kommentare konnten nicht geladen werden."; }''')
    edit('          await toolkitCommentToggleStatus(scope, {...record, resolved:!resolved}, control);','''          if(scope.area==="pdf"&&record.mark92){
            if(!toolkitCommentReviewCurrent(scope)||!Be.project.pages[record.page92]?.marks.includes(record.mark92))return false;
            ic(()=>{record.mark92.resolved92=resolved});
            await load();
          }else await toolkitCommentToggleStatus(scope, {...record, resolved:!resolved}, control);''')
    edit('t.kind==="note"&&t.author&&(a.author=String(t.author).slice(0,180))','t.kind==="note"&&t.resolved92===true&&(a.resolved92=true),t.kind==="note"&&t.author&&(a.author=String(t.author).slice(0,180))')
    edit('''    if (Be.page !== page) gv(page);
    for (let frame = 0; frame < 60 && Be?.page === page && toolkitCommentReviewCurrent(scope); frame++) {''','''    // Scroll the actual continuous page first. gv() can reuse the old frame.
    const host=Gk.querySelector('[data-pdf77="'+page+'"]');
    if(!host)return false;
    window.getSelection()?.removeAllRanges();
    const model=Be.project.pages[page],hit=anchor.pdfBoxes?.[0]||anchor.pdfPoint||
      model.marks.find(m=>m.id===anchor.markId)||{x:.5,y:.5};
    function center92(){
      const point=a7(hit.x+(hit.width||0)/2,hit.y+(hit.height||0)/2,Ty(360-model.rotation));
      const b=host.getBoundingClientRect(),v=rc.getBoundingClientRect();
      rc.scrollBy({top:b.top+point.y*b.height-v.top-v.height*.42,
        left:b.left+point.x*b.width-v.left-v.width*.5,behavior:"instant"});
    }
    center92();
    const end92=performance.now()+5000;
    while(performance.now()<end92&&toolkitCommentReviewCurrent(scope)&&host.isConnected){
      if(!host.querySelector(".pdf-mark-layer")){await toolkitCommentReviewFrame();continue}
      pdf77Activate(host);''')
    edit('''        const offset = toolkitCommentMatchText(target.element.textContent, anchor);''','''        if(anchor.pdfBoxes?.length){
          center92();
          pdf81ClearSelection();
          const flash=Po("div","","pdf81-selection");
          flash.setAttribute("aria-hidden","true");
          for(const rect of anchor.pdfBoxes){
            const r=rect92(rect,model.rotation),strip=Po("i");
            Object.assign(strip.style,{left:r.x*100+"%",top:r.y*100+"%",width:r.width*100+"%",height:r.height*100+"%"});
            flash.append(strip);
          }
          host.append(flash);pdf81Paint.push(flash);
          setTimeout(()=>flash.remove(),2800);
          Dr.focus({preventScroll:true});
          return true;
        }
        const offset = toolkitCommentMatchText(target.element.textContent, anchor);''')
    edit('''  let boxes;
  if (rangeIn) {''','''  let boxes;
  if(comment.anchor.kind==="pdf-text"&&comment.anchor.pdfBoxes?.length){
    const b=element.closest(".pdf-sheet-frame").getBoundingClientRect();
    boxes=comment.anchor.pdfBoxes.map(box=>{
      const r=rect92(box,Di().rotation);
      return new DOMRect(b.left+r.x*b.width,b.top+r.y*b.height,r.width*b.width,r.height*b.height);
    });
  }
  if (rangeIn&&!boxes) {''')
    # Some PDFs interleave text runs from the two columns in reading order.
    edit('  // DOM text range boxes include browser leading.', '''  const limits=column92(range,layer,vertical);
  const fragments=[];
  // DOM text range boxes include browser leading.''')
    edit('    const box=span.getBoundingClientRect();\n    for(const rect of run.getClientRects()){','''    const box=span.getBoundingClientRect();
    if(limits&&(!run.toString().trim()||limits.skip(box)))continue;
    if(limits)fragments.push(run.toString());
    for(const rect of run.getClientRects()){''')
    edit('  if(collect)return boxes;', '''  if(limits)columnQuotes92.set(boxes,fragments.join(" ").trim());
  if(collect)return boxes;''')
    edit('    return anchor ? {...anchor, pdfPoint:point, pdfBoxes:boxes,','''    if(anchor&&columnQuotes92.get(boxes)){
      anchor.quote=columnQuotes92.get(boxes).slice(0,512);
      anchor.label=anchor.quote.slice(0,100);
    }
    return anchor ? {...anchor, pdfPoint:point, pdfBoxes:boxes,''')
    header=header.replace("</head>", """<style>
html:root body #toolkit-comment-review[data-pdf-review92] button.toolkit-comment-review-jump > :is(svg,span:has(svg)){grid-area:icon!important}
@media screen and (forced-colors:none){
html:root body #toolkit-comment-review[data-pdf-review92] :is(button,.toolkit-comment-review-filters,.toolkit-comment-review-search,.toolkit-comment-review-list>li,.toolkit-comment-review-filters label){
 background:transparent!important;box-shadow:none!important;border-color:transparent!important
}
html:root body #toolkit-comment-review[data-pdf-review92] :is(button:hover,.toolkit-comment-review-filters label:has(input:checked)){
 outline:1px solid var(--studio-action)!important;outline-offset:-1px
}
html:root body #toolkit-comment-review[data-pdf-review92] .toolkit-comment-review-search{
 border-bottom:1px solid currentColor!important;border-radius:0!important
}
html:root body #toolkit-comment-review[data-pdf-review92] .toolkit-comment-review-list>li{
 border-inline-start:3px solid var(--comment-marker)!important
}
}
</style></head>""")
    return header,bundle

HELPERS=r"""
function rect92(rect,rotation){
  const turn=Ty(360-rotation);
  const a=a7(rect.x,rect.y,turn),b=a7(rect.x+rect.width,rect.y+rect.height,turn);
  return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)};
}
const columnQuotes92=new WeakMap();
function column92(range,layer,vertical){
  const before=range.startContainer.parentElement?.closest("span[role=presentation]"),
        after=range.endContainer.parentElement?.closest("span[role=presentation]");
  if(!before||!after||before===after||!layer.contains(before)||!layer.contains(after))return;
  const start=vertical?"top":"left",end=vertical?"bottom":"right",size=vertical?"height":"width";
  const a=before.getBoundingClientRect(),b=after.getBoundingClientRect();
  const width=layer.getBoundingClientRect()[size];
  if(!width||Math.abs(a[start]-b[start])>.09*width||Math.max(a[size],b[size])>.49*width)return;
  // Only ignore runs across a large gutter if the endpoints agree on the column.
  const lo=Math.min(a[start],b[start]),hi=Math.max(a[end],b[end]);
  if(hi-lo<.15*width)return;
  return {skip:r=>r[start]>hi+.09*width||r[end]<lo-.09*width};
}
document.addEventListener("copy",event=>{
  if(event.defaultPrevented||!event.clipboardData||!Be||Mh.hidden||pdf81Paint.length!==1)return;
  const overlay=pdf81Paint[0],quote=columnQuotes92.get(overlay.pdf82Boxes);
  const selection=window.getSelection();
  if(!quote||!overlay.isConnected||!selection.rangeCount)return;
  const range=selection.getRangeAt(0);
  if(range.compareBoundaryPoints(Range.START_TO_START,overlay.pdf82Range)||
    range.compareBoundaryPoints(Range.END_TO_END,overlay.pdf82Range))return;
  event.preventDefault();
  event.clipboardData.setData("text/plain",quote);
});
"""
