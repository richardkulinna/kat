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

// The folder map is already available in memory. Do not fetch document blobs on hover.
window.ktFolderPreview77 = () => {
  const panel=document.createElement("section");
  panel.className="kt-folder-preview";
  const folders=toolkitDocumentsExplorer?.folders;
  const entries=folders ? toolkitDocumentsFolderOrder(folders) : [];
  for(const {folder,depth} of entries.slice(0,7)) {
    const row=document.createElement("div");
    row.style.paddingInlineStart=Math.min(depth,5)*12+"px";
    const label=document.createElement("span");
    label.textContent=folder.name;
    row.append(kv(folder.project?"folder-kanban":"folder"),label);
    panel.append(row);
  }
  if(!entries.length||entries.length>7){
    const info=document.createElement("small");
    info.textContent=entries.length ? "+"+(entries.length-7)+" weitere Ordner" : "Noch keine Ordner";
    panel.append(info);
  }
  return panel;
};
