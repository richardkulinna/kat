// Only build new presets here. Loading an existing profile always goes through Xr.
function toolkitDesignPreset(basis) {
  const preset = Xr({basis,...oE[basis]});
  const [before,after] = {
    kulinna:[18,8], neutral:[14,6], warm:[16,7], mono:[12,5],
    editorial:[22,8], digital:[16,6], contrast:[20,10]
  }[basis];
  const brand = basis === "kulinna";
  if (brand) {
    Object.assign(preset,{bodyFont:"Inter",headingFont:"Kulinna Pair Preview",subtitleFont:"Montserrat",
      leading:1.2,gap:2/3,headingScale:2.618,subtitleScale:1.618});
    preset.writerFormats.p.before = 0;
  }
  for(let level=1;level<=6;level++) {
    const row=preset.writerFormats[level];
    row.before=Math.max(after+2,before-2*(level-1));
    row.after=Math.max(3,after-(level-1));
    if(brand)row.colorId=level===1?"color-1":level===2?"color-2":"color-7";
  }
  for(const app of Object.keys(toolkitTableApps)) {
    const theme=toolkitTableDefaultStyle(app,null);
    theme.header="custom";
    theme.headerColor=preset.colors[brand||basis==="mono"||basis==="contrast"?6:0];
    theme.first=null;
    theme.second=preset.colors[7];
    for(const side of toolkitTableSides)theme.borders[side]={
      color:preset.colors[6],width:basis==="contrast"?1.5:.75,
      style:side==="bottom"||basis==="contrast"?"solid":"none"
    };
    preset.tableThemes[app]=theme;
  }
  return preset;
}

function toolkitDesignTemplateRows(nodes,settings) {
  if (!settings.standard || settings.useDocumentStyle) return nodes;
  const theme=toolkitTableDefaultStyle("writer",settings.standard);
  return nodes.map(node=>{
    if(node.type!=="table")return node;
    const header=node.content[0]?.content.some(cell=>cell.type==="tableHeader");
    return {...node,content:node.content.map((row,index)=>({...row,content:row.content.map(cell=>({
      ...cell,attrs:{...cell.attrs,kulinnaCell:cell.attrs?.kulinnaCell??toolkitResolveTableCell(theme,"writer",index,header)}
    }))}))};
  });
}

function toolkitDesignPreviewCell(element,attrs) {
  const format=toolkitTableCellFormat(attrs.kulinnaCell);
  if(format)toolkitPaintTableCell(element,format,true);
  for(const key of ["colspan","rowspan"]){
    const span=Number(attrs[key]);
    if(Number.isInteger(span)&&span>1&&span<=1000)element.setAttribute(key,String(span));
  }
  if(["center","left","right","justify"].includes(attrs.align))element.style.textAlign=attrs.align;
}

// One live sample follows the selected app's table profile, including hidden
// (no fill) rows and each of the four independent border definitions.
function toolkitDesignLiveSample(dialog,profile) {
  const host=dialog.querySelector("#standard-live-sample");
  const tablePane=dialog.querySelector("#standards-tables-pane");
  const formats=dialog.querySelector("#standards-formats-pane");
  const choice=formats.querySelector("[data-writer-format-choice][aria-pressed=true]");
  const key=choice?.dataset.writerFormatChoice;
  const heading=!formats.hidden&&Number(key);
  host.hidden=tablePane.hidden&&!heading;
  dialog.querySelector(".standard-preview-desk").hidden=!host.hidden;
  dialog.querySelector(".standard-preview-modes").hidden=!host.hidden;
  host.replaceChildren();
  if(host.hidden)return;
  host.style.background=profile.colors[7];
  host.style.color=br(profile,profile.colors[7]);
  host.style.fontFamily=JSON.stringify(profile.bodyFont)+",sans-serif";
  host.style.lineHeight=profile.leading;
  if(heading) {
    const settings={standard:profile};
    const row=profile.writerFormats[key];
    const title=document.createElement("strong");
    title.textContent="Überschrift "+key;
    title.style.fontFamily=JSON.stringify(key==="1"?profile.headingFont:profile.subtitleFont)+",sans-serif";
    title.style.fontSize=(key==="1"?profile.headingScale:key==="2"?profile.subtitleScale:1.1)+"em";
    title.style.fontWeight=key==="1"?"800":"400";
    title.style.color=toolkitWriterFormatColor(settings,key,host.style.color);
    title.style.display="block";
    title.style.marginBlockStart=toolkitDesignGap(row.before,row.extraBefore,"1em");
    title.style.marginBlockEnd=toolkitDesignGap(toolkitWriterFormatAfter(settings,key),row.extraAfter,".3em");
    host.append("Der vorige Absatz endet hier.",title,"Hier beginnt der nächste Absatz.");
    return;
  }
  const app=tablePane.querySelector("[data-table-app-picker]").value;
  const style=toolkitTableDefaultStyle(app,profile);
  const table=document.createElement("table");
  table.createCaption().textContent="Tabelle in "+toolkitTableApps[app];
  [["Aufgabe","Termin"],["Entwurf","12. Mai"],["Prüfung","14. Mai"],["Abgabe","16. Mai"]].forEach((values,row)=>{
    const tr=table.insertRow();
    for(const value of values){
      const cell=document.createElement(row?"td":"th");
      cell.textContent=value;
      toolkitPaintTableCell(cell,toolkitResolveTableCell(style,app,row,true),true);
      tr.append(cell);
    }
  });
  host.append(table);
}

function toolkitDesignGap(base,extra,fallback) {
  const length=base==null?fallback:base+"pt";
  return extra?"calc("+length+" + "+extra+"pt)":length;
}

// Let the gallery find the same template by task, app name or file extension.
function toolkitDesignKeywords(text) {
  return text.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ß","ss");
}
function toolkitDesignTemplateKeywords(area) {
  return {
    writer:"schreiben dokument text kwrite",slides:"präsentieren präsentation folien kpresent",
    data:"tabelle kalkulation kdata",design:"grafik layout kdesign",motion:"animation kmotion",
    text:"quelltext programmieren",pdf:"pdf formular",references:"quellen literatur bibliografie kref",
    invoice:"rechnung angebot kinvoice"
  }[area]??"";
}
