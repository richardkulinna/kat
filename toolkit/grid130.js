{
  // Resolve by position even when a touch pointer is captured by the first cell.
  let drag=null;
  const hit=event=>{
    const button=document.elementFromPoint(event.clientX,event.clientY)?.closest(".table-size-cell");
    return button && n.contains(button) ? button : null;
  };
  n.addEventListener("pointerdown",event=>{
    if(event.button!==0||!event.isPrimary)return;
    const start=hit(event);
    if(!start)return;
    drag=event.pointerId;
    n.setPointerCapture(drag);
    start.focus({preventScroll:true});
  });
  n.addEventListener("pointermove",event=>{
    if(event.pointerId!==drag)return;
    const button=hit(event);
    if(button)c((Number(button.dataset.rows)-1)*RO+Number(button.dataset.columns)-1);
  });
  n.addEventListener("pointerup",event=>{
    if(event.pointerId!==drag)return;
    drag=null;
    const button=hit(event);
    if(button)button.click();
    else c(s);
  });
  n.addEventListener("lostpointercapture",()=>{drag=null;c(s)});
}
