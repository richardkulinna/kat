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
