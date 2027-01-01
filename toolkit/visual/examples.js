window.atExample=async area=>{
  const navigation=toolkitNewNavigation77();
  await UY[area];
  const file=await toolkitWebsiteTemplateFile(area,toolkitWebsiteSamples[area]);
  if(navigation!==toolkitNavigation77)return false;
  if(area==="references")await lA([file]);else await Ls[area].openFile(file);
  if(navigation!==toolkitNavigation77)return false;
  us(area,{focus:false});
  document.getElementById(toolkitWebsiteSamples[area].start)?.click()
};
window.ktSamplePeek=(button,area)=>{
  const filename=button.querySelector('span').textContent;
  const record={workspace:area,title:filename,filename};
  button.addEventListener('pointerenter',e=>{
    if(e.pointerType==='touch')return;
    toolkitShowDocumentPeek(button,record,async()=>{
      await UY[area];
      return toolkitWebsiteTemplateFile(area,toolkitWebsiteSamples[area]);
    },340);
  });
  for(const name of ['pointerleave','click','blur'])button.addEventListener(name,()=>toolkitStopDocumentPeek(button));
};
