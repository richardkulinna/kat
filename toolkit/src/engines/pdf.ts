// Each open PDF owns its own cache. Never retain sheet nodes across files.
export function sheetCache(view:HTMLElement, stack:HTMLElement, active:()=>Node|null) {
  const cold=new Map<HTMLElement,number>();
  let pixels=0;
  function trim(){
    for(const [frame,cost] of cold){
      if(cold.size<=8&&pixels<=12_000_000)break;
      const selection=document.getSelection();
      if(frame.contains(active())||frame.contains(document.activeElement)||
         (selection?.rangeCount&&!selection.isCollapsed&&selection.getRangeAt(0).intersectsNode(frame)))continue;
      cold.delete(frame);
      pixels-=cost;
      frame.replaceChildren();
    }
  }
  function keep(frame:HTMLElement){
    if(cold.has(frame)) {
      pixels-=cold.get(frame)!;
      cold.delete(frame);
    }
  }
  function park(frame:HTMLElement){
    if(!frame.firstChild||cold.has(frame))return;
    const canvas=frame.querySelector("canvas");
    const cost=canvas ? canvas.width*canvas.height : 0;
    cold.set(frame,cost);
    pixels+=cost;
  }
  function nextPage(pending:Set<HTMLElement>){
    if(pending.size===1)return pending.values().next().value;
    const center=view.scrollTop+view.clientHeight*.42-stack.offsetTop;
    let frame,min=Infinity;
    for(const f of pending){
      const y=f.offsetTop;
      const distance=Math.max(0,y-center,center-y-f.offsetHeight);
      if(distance<min){frame=f;min=distance;}
    }
    return frame;
  }
  return {trim,keep,park,nextPage};
}
