// Derive preview metrics from the same settings as the live page. No resize of the original.
function writerPaper118(content,settings){
  if(!settings)return;
  const [width]=wf(settings),margin=h1(settings);
  const unit=mm=>mm*100/width+"cqi";
  content.classList.add("toolkit-writer-template-paper");
  for(const [key,value] of Object.entries(z7(settings)))content.style.setProperty(key,value);
  content.style.setProperty("--writer-preview-point",unit(25.4/72));
  content.style.setProperty("--writer-preview-size",unit(ig(settings).size*25.4/72));
  content.style.padding=[margin.top,margin.right,margin.bottom,margin.left].map(unit).join(" ");
}

window.ktLiveRail118=(area,signal)=>{
  if(!["writer","slides","data","text","pdf"].includes(area) || signal.aborted)return;
  const documents=Ls[area]?.documents();
  const local=documents?.find(r=>r.active)??documents?.[0];
  if(!local)return;
  const viewport=Po("section","","toolkit-document-peek-content");
  viewport.dataset.rail118=area;
  viewport.inert=true;
  const content=Po("div","","toolkit-document-peek-scroll");
  viewport.append(content);
  try{
    if(!toolkitLazyPeek86({...local,workspace:area},content,signal,true))return;
    return viewport;
  }catch{return}
};
