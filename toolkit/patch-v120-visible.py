"""Schedule Documents thumbnails only while the matching row is in view."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('function toolkitRepaintThumbnail(main,holder,record,filename,readBlob) {','''function toolkitRepaintThumbnail(main,holder,record,filename,readBlob) {
  pauseThumbnail120(main);
  const thumbnailJob85=async(signal)=>{''')
    edit('  const thumbnailJob85=async()=>{\n    const paper=', '    const paper=')
    edit('    if (!available && !await toolkitFillDocumentPeek(record,filename,paper,AbortSignal.timeout(6000),readBlob,source)) return;','''    signal.throwIfAborted();
    if (!available && !await toolkitFillDocumentPeek(record,filename,paper,AbortSignal.any([signal,AbortSignal.timeout(6000)]),readBlob,source)) return;
    signal.throwIfAborted();''')
    edit('''  if(stable)thumbnailJob85.prefetch=()=>{
    source.stored85??=toolkitLookup80("decks",toolkitArchivePreviewKey(record)).catch(()=>null);
  };''','')
    edit('        toolkitThumbnailQueue.delete(main);\n        // Keep the deferred job', '''        pauseThumbnail120(main);
        // Keep the deferred job''')
    a=bundle.index('const toolkitThumbnailObserver = new IntersectionObserver(entries=>{')
    b=bundle.index('function toolkitExplorerThumbnail(',a)
    bundle=bundle[:a]+'''const running120=new Map();
const inView120=new Set();
function pauseThumbnail120(main) {
  inView120.delete(main);
  toolkitThumbnailQueue.delete(main);
  running120.get(main)?.abort();
}
const toolkitThumbnailObserver=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting,intersectionRatio} of entries) {
    const job=toolkitThumbnailSources.get(target);
    if(!job)continue;
    if(!isIntersecting||!intersectionRatio||!target.isConnected||!toolkitLargeExplorer()){
      pauseThumbnail120(target);
    }else{
      inView120.add(target);
      if(!running120.has(target))toolkitThumbnailQueue.set(target,job);
    }
  }
  toolkitRunThumbnailQueue();
},{threshold:[0,0.001]});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){
    for(const ctrl of running120.values())ctrl.abort();
    return;
  }
  toolkitRunThumbnailQueue();
});

function toolkitRunThumbnailQueue(){
  if(document.hidden)return;
  while(toolkitThumbnailWorkers<2 && toolkitThumbnailQueue.size){
    const [main,job]=toolkitThumbnailQueue.entries().next().value;
    toolkitThumbnailQueue.delete(main);
    if(!main.isConnected || !toolkitLargeExplorer()){pauseThumbnail120(main);continue;}
    const ctrl=new AbortController();
    running120.set(main,ctrl);
    toolkitThumbnailWorkers++;
    job(ctrl.signal).catch(()=>{}).finally(()=>{
      running120.delete(main);
      toolkitThumbnailWorkers--;
      const current=toolkitThumbnailSources.get(main);
      if(!main.isConnected)pauseThumbnail120(main);
      else if(ctrl.signal.aborted || current!==job){
        if(current&&inView120.has(main))toolkitThumbnailQueue.set(main,current);
      }else{
        toolkitThumbnailObserver.unobserve(main);
        toolkitThumbnailSources.delete(main);
        inView120.delete(main);
      }
      toolkitRunThumbnailQueue();
    });
  }
}

'''+bundle[b:]
    return header,bundle
