// Keep the original Design file separate. A local print image travels with the invoice.
function invoicePng101(data) {
  if(typeof data!=="string"||data.length>3200000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/u.test(data))return "";
  const bytes=atob(data.slice(22,54));
  const size=i=>[0,1,2,3].reduce((n,j)=>256*n+bytes.charCodeAt(i+j),0);
  return bytes.startsWith("\x89PNG\r\n\x1a\n")&&bytes.slice(12,16)==="IHDR"&&
    size(16)>0&&size(20)>0&&size(16)*size(20)<=3500000?data:"";
}
function invoiceLayers101(value) {
  const src=invoicePng101(value?.src);
  return src?{src,opacity:toolkitInvoiceBound(value.opacity,0,100,24),
    name: String(value.name||"Briefpapier").slice(0,120)}:null;
}
function invoiceArtwork101(ops,layout,index){
  const bg=layout.layers101;
  const items=[];
  if(bg?.src) items.push({kind:"art",src:bg.src,x:0,y:0,width:toolkitInvoicePage.width,
    height:toolkitInvoicePage.height,opacity:bg.opacity/100});
  if(!index)for(const d of layout.editorial?.decorations||[]){
    const {x,y,width,height}=d;
    const transform=toolkitInvoicePivot(d);
    if(d.type==="picture"&&d.src)items.push({kind:"art",src:d.src,x,y,width,height,transform,opacity:d.opacity/100});
    if(d.type==="shape")items.push({kind:"cell-fill",x,y,width,height,transform,color:d.color||layout.accent});
  }
  // Draw behind all values, including the table and payment information.
  const first=ops[0];
  const base=first?.kind==="cell-fill"&&first.x===0&&first.y===0&&first.width>=595;
  ops.splice(base?1:0,0,...items);
}
async function invoicePrepareArt101(pdf,plan) {
  const embedded=new Map();
  for(const sheet of plan.pages)for(const op of sheet)if(op.kind==="art"){
    if(!embedded.has(op.src))embedded.set(op.src,await pdf.embedPng(op.src));
    op.image=embedded.get(op.src);
  }
}
async function invoiceReadArt101(file,background) {
  if(!file||file.size>32*1024*1024)throw Error("Die Datei darf höchstens 32 MB groß sein.");
  const design=/\.(kdesign|kulinnadesign)$/i.test(file.name);
  let source=file;
  if(design){
    const board=Jz(await file.text());
    if(board.width*board.height>40000000)throw Error("Verkleinere die Zeichenfläche zuerst in Design.");
    source=new Blob([B2(board,{watermark:false})],{type:"image/svg+xml;charset=utf-8"});
  } else if(!/^image\/(png|jpeg|webp)$/iu.test(file.type))throw Error("Wähle eine Design-Datei oder ein Bild als PNG, JPEG oder WebP.");
  const url=URL.createObjectURL(source);
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    if(!img.naturalWidth||!img.naturalHeight)throw Error("Das Bild hat keine lesbare Größe.");
    const ratio=img.naturalWidth/img.naturalHeight;
    const canvas=Po("canvas"),ctx=canvas.getContext("2d");
    for(let max=background?2000:1440;max>=360;max=Math.floor(max*.78)){
      const w=background?595.28/841.89:ratio;
      canvas.width=Math.max(1,Math.round(max*Math.min(1,w)));
      canvas.height=Math.max(1,Math.round(max*Math.min(1,1/w)));
      const scale=Math.min(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight);
      const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
      ctx.drawImage(img,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
      const src=canvas.toDataURL("image/png");
      if(src.length<= (background?3100000:1200000))return {src,ratio,name:file.name};
    }
    throw Error("Das Bild ist zu groß. Bitte verkleinere es vor dem Einfügen.");
  }finally{URL.revokeObjectURL(url)}
}
