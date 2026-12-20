"""Use the existing export check and its guarded, keyboard-accessible issue links."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    anchor='function toolkitWriterPreflight({documentId, format}) {'
    edit(anchor,JS+'\nasync '+anchor)
    edit('  const pictures = [];\n  let heading = 0;', '''  const pictures = [], assets96 = [];
  let heading = 0;''')
    edit('if (node.type.name === "image") pictures.push({node, at});','''if (node.type.name === "image") pictures.push({node, at});
    if (node.isText) {
      const font = node.marks.find(m=>m.attrs.fontFamily)?.attrs.fontFamily;
      if (font) assets96.push({font,at,location:toolkitPreflightShort(doc.resolve(at).parent.textContent)});
    }''')
    edit('  for (const {node, at} of pictures) {','''  await assetCheck96(assets96.map(item=>({...item,jump:jump(item.at)})), result);
  for (const {node, at} of pictures) {''')
    edit('function toolkitPresentPreflight({documentId, format}) {','async function toolkitPresentPreflight({documentId, format}) {')
    start=bundle.index('  if (format === "pptx" && deck.slides.some(')
    edit(bundle[start:bundle.index('  return result;',start)],'''  const resources=[];
  for(const [index,slide] of deck.slides.entries()){
    let warned=false;
    for(const obj of slide.objects){
      if(obj.opacity===0)continue;
      const jump=select(slide.id,obj.id);
      const location="Folie "+(index+1)+" · "+(toolkitPreflightShort(obj.name||obj.text||obj.alt)||"Objekt");
      if(!warned&&format==="pptx"&&obj.entrance?.preset&&obj.entrance.preset!=="none"){
        warned=true;
        result.push(toolkitExportIssue("present-pptx-entrance","Objektanimationen fehlen in PowerPoint",
          "Das Present-Format erhält die Bewegung dieser Folie.",location,jump));
      }
      resources.push({location,jump,font:L3(obj)?obj.font:null,src:media96(obj)});
      if(format==="pptx"&&obj.type==="html")static96(result,location,jump);
      bounds96(result,location,jump,width,height,Wh(obj.x+obj.w/2,obj.y+obj.h/2,obj.w,obj.h,obj.rotation));
    }
  }
  await assetCheck96(resources,result);
''')
    edit('toolkitRegisterExportPreflight("data", toolkitDataPreflight);','''toolkitRegisterExportPreflight("data", toolkitDataPreflight);
toolkitRegisterExportPreflight("design", q=>canvasCheck96(q,false));
toolkitRegisterExportPreflight("motion", q=>canvasCheck96(q,true));''')
    edit(': "Hinweise für diesen Export",',': report.issues.length===1?"Ein Hinweis vor dem Export":report.issues.length+" Hinweise vor dem Export",')
    return header.replace("</head>",CSS+"</head>"),bundle

CSS="""<style>
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check {
  background:transparent!important; border:0!important; padding:0!important;
}
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check > summary {
  background:transparent!important; border-color:transparent!important; padding-inline:0!important;
}
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check-status {
  margin-block:.45rem!important;
}
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check-results {
  max-height:clamp(120px,36vh,340px); padding:0;
}
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check-results li {
  grid-template-columns:1.35rem minmax(0,1fr) auto; gap:.75rem!important; padding:.75rem 0;
}
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check-results li > :first-child {
  width:1.1rem!important; height:1.1rem!important; margin:0!important;
}
html:root body dialog.toolkit-export-dialog[open] .toolkit-export-check-results li > button {
  min-height:36px; min-width:36px;
}
</style>"""

JS=r"""
// Probe only embedded media. External URLs are never fetched during checking.
function media96(obj){
  if(obj.placeholder)return;
  if(obj.type==="html")return obj.htmlItem?.poster||obj.source||obj.src||"";
  if(obj.type==="image")return obj.src||obj.source||"";
}
function static96(result,location,jump){
  result.push(toolkitExportIssue("static96","Interaktion entfällt",
    "Dieses HTML-Element erscheint nur als Vorschaubild.",location,jump));
}
function bounds96(result,location,jump,w,h,box){
  if(box.x[0]<-1||box.x[2]>w+1||box.y[0]<-1||box.y[2]>h+1){
    result.push(toolkitExportIssue("cropped96","Objekt ragt über den Rand",
      "Außerhalb der Fläche liegende Teile sind in der Ausgabe nicht sichtbar.",location,jump));
  }
}
async function assetCheck96(entries,result){
  const fonts=new Set(["serif","sans-serif","monospace","system-ui","cursive","fantasy"]);
  for(const face of document.fonts)if(face.status!=="error")fonts.add(face.family.replace(/["']/g,"").toLowerCase());
  const seen=new Set(),probes=[];
  for(const {font,src,location,jump} of entries){
    const family=font?.split(",")[0].replace(/["']/g,"").trim();
    if(family&&!fonts.has(family.toLowerCase())){
      fonts.add(family.toLowerCase());
      probes.push(async()=>{
        try{
          await new FontFace("localCheck96","local("+JSON.stringify(family)+")").load();
        }catch{
          return toolkitExportIssue("font96","Schrift nicht verfügbar",
            "Für „"+toolkitPreflightShort(family)+"“ kann eine Ersatzschrift den Umbruch verändern.",location,jump);
        }
      });
    }
    if(src===undefined||seen.has(src))continue;
    seen.add(src);
    probes.push(async()=>{
      if(/^data:image\//i.test(src)||/^blob:/i.test(src)){
        const image=new Image();
        try{
          image.src=src;
          await image.decode();
          if(image.naturalWidth&&image.naturalHeight)return;
        }catch{}
      }
      return toolkitExportIssue("media96","Bild nicht lesbar",
        "Prüfe die Bildquelle oder füge die Datei erneut ein.",location,jump);
    });
  }
  // Limit peak memory even for documents with many distinct photographs.
  for(let i=0;i<probes.length;i+=3){
    const batch=await Promise.all(probes.slice(i,i+3).map(run=>run()));
    for(const issue of batch)if(issue)result.push(issue);
  }
}
async function canvasCheck96({documentId,format},motion){
  const owner=motion?Ue:Re;
  if(!owner||documentId&&documentId!==owner.id)return null;
  const doc=motion?owner.project:owner.document;
  const [width,height]=motion?Cs[doc.format]:[doc.width,doc.height];
  const result=[],resources=[],native=format===(motion?"kmotion":"kdesign");
  const frame=motion?owner.time:0;
  let still=false;
  for(const [index,obj] of doc.layers.entries()){
    if(obj.hidden||obj.visible===false||obj.opacity===0)continue;
    const jump=()=>{
      if(motion){
        if(Ue!==owner||owner.project!==doc||!doc.layers.includes(obj))return false;
        Qk(obj,frame);
        return toolkitPreflightFocus([...Ye("tracks").children].find(el=>el.dataset.layer===obj.id)?.querySelector(".motion-layer-choice")||Ye("canvas"));
      }
      if(Re!==owner||owner.document!==doc||!doc.layers.includes(obj))return false;
      Re.layerFilter="";Re.selected=[obj.id];z0();
      ti.querySelector('[data-layer="'+CSS.escape(obj.id)+'"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
      return toolkitPreflightFocus(Tt("design-viewport"));
    };
    const location="Ebene "+(index+1)+" · "+(toolkitPreflightShort(obj.title||obj.name||obj.text)||"Objekt");
    resources.push({font:obj.type==="text"?obj.font:null,src:media96(obj),location,jump});
    if(native)continue;
    if(obj.type==="html")static96(result,location,jump);
    if(motion&&format==="png"&&!still&&(obj.keyframes?.length||obj.effect&&obj.effect!=="none")){
      still=true;
      result.push(toolkitExportIssue("still96","Bewegung wird zum Einzelbild",
        "PNG zeigt nur den aktuellen Zeitpunkt. Für Bewegung wähle Video oder GIF.",location,jump));
    }
    // Off-canvas starts and exits are intentional during playback.
    if(!motion||format==="png"){
      const pose=motion?toolkitMotion72.pose(doc,obj,frame):null;
      if(pose?.opacity!==0)bounds96(result,location,jump,width,height,motion?bY(obj,pose):hv(obj));
    }
  }
  await assetCheck96(resources,result);
  return result;
}
"""
