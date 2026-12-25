"""0.108 · reuse active editor sessions and retire superseded previews."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'0.108 switch anchor: {old[:80]}')
        bundle=bundle.replace(old,new,1)
    # Read the live session, including while its persistence snapshot is in flight.
    # Avoid serializing the document list and filenames twice per switch.
    edit('function a7e(t,e){','''function currentEditor108(area,id){
  return area==="writer" ? !!De&&!De.placeholder&&De.documentId===id :
    area==="text" && !!nt && nt.id===id;
}
function a7e(t,e){''')
    edit('e[t.workspace]?.documents().some(d=>d.active&&d.id===t.id))return;',
         'currentEditor108(t.workspace,t.id))return;')
    edit('''if(event.detail===1 && !w.record.nativeWindow && ["writer","text"].includes(area) &&
         document.body.dataset.activeWorkspace===area && !document.body.dataset.overview &&
         !document.querySelector("dialog:modal") && t[area]?.documents().some(d=>d.active&&d.id===w.record.id))
        t[area]?.focus?.();''','''if(event.detail<=1 && !w.record.nativeWindow && currentEditor108(area,w.record.id)){
        const id=w.record.id, before=document.activeElement;
        queueMicrotask(()=>{
          if(currentEditor108(area,id) && document.body.dataset.activeWorkspace===area &&
             !document.body.dataset.overview && va("toolkit-preferences").hidden &&
             (document.activeElement===before || document.activeElement===document.body) &&
             !document.querySelector("dialog:modal")) t[area]?.focus?.();
        });
      }''')
    edit('let toolkitCodePreviewJob;', '''let toolkitCodePreviewJob;
document.addEventListener("kulinna:workspace-changed",()=>{
  if (!toolkitCodePreviewJob || !gk.hidden) return;
  clearTimeout(nnt);
  toolkitCodePreviewJob.abort();
  toolkitCodePreviewJob=undefined;
  firstPaint99 ??= new Map();
  firstPaint99.set("text","pending");
});''')
    edit('if (deferView99("text",gk)) return;', '''if (gk.hidden) {
    firstPaint99 ??= new Map();
    firstPaint99.set("text","pending");
    return;
  }''')
    edit('if (job.signal.aborted || session !== nt || doc !== zn.state.doc || gve.hidden) return;',
         '''if (job.signal.aborted || job!==toolkitCodePreviewJob) return;
    toolkitCodePreviewJob=undefined;
    if (session !== nt || doc !== zn.state.doc || gve.hidden || gk.hidden) return;''')
    # Warm only a previously used lazy editor. Skip launch in isolated hosts.
    edit('UY=toolkitEditors82.ready;Gat(','''UY=toolkitEditors82.ready;
(function(){
  if (toolkitIsolationArea() || !window.requestIdleCallback) return;
  let previous;
  try { previous=localStorage.getItem("toolkit.lastLazyEditor108"); } catch {}
  document.addEventListener("kulinna:workspace-changed",()=>{
    if (_u==="pdf"||_u==="design") try{localStorage.setItem("toolkit.lastLazyEditor108",_u)}catch{}
  });
  if (previous==="pdf"||previous==="design") requestIdleCallback(()=>{
    if (document.visibilityState==="visible" && !navigator.connection?.saveData &&
        !document.querySelector("dialog:modal")) toolkitEditors82.preload(previous);
  });
})();
Gat(''')
    return header,bundle
