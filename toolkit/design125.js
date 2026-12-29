// Apply the same transform to all compatible shapes. Keep the SVG tree
// intact, including nonselected siblings, pointer capture and paint order.
function transform125(gesture,root,corner,anchor,change){
  if(gesture.duplicate||corner==="rotate"||gesture.layers.length<8)return false;
  if(gesture.nodes125===undefined){
    const layers=gesture.layers;
    gesture.nodes125=null;
    if(!layers.every(l=>!l.rotation&&(!corner||(!l.radius&&!l.mesh&&l.shapeStyle==="solid"&&
      (l.type==="rectangle"||l.type==="ellipse")))))return false;
    const ids=new Set(layers.map(l=>l.id)),nodes=[...root.children].filter(n=>ids.has(n.dataset.layer));
    if(nodes.length!==layers.length)return false;
    gesture.nodes125=nodes;
  }
  const nodes=gesture.nodes125;
  if(!nodes||nodes[0].parentNode!==root)return false;
  const transform=corner?"translate("+change.x+" "+change.y+") scale("+
    change.width/anchor.width+" "+change.height/anchor.height+") translate("+(-anchor.x)+" "+(-anchor.y)+")":
    "translate("+(change.x-anchor.x)+" "+(change.y-anchor.y)+")";
  for(const node of nodes)node.setAttribute("transform",transform);
  return true;
}

// The same text spans and rotation as export. Avoid a second layout for
// selection changes, and never install stale results after switching boards.
let pending125=0;
const measurements125=new WeakMap();
function inspect125(){
  cancelAnimationFrame(pending125);
  const board=Re?.document;
  if(!board?.layers.some(l=>l.type==="text"))return;
  pending125=requestAnimationFrame(async()=>{
    if(Re?.document!==board)return;
    try{
      if(!measurements125.has(board))measurements125.set(board,clipped113(board));
      const ids=new Set((await measurements125.get(board)).map(l=>l.id));
      if(Re?.document!==board)return;
      for(const row of Tt("design-layer-list").querySelectorAll('[data-layer-action="select"]')){
        if(!ids.has(row.dataset.layerId)||row.hasAttribute("data-clip125"))continue;
        row.dataset.clip125="";
        const label="Text abgeschnitten";
        row.title=label+" · "+row.title;
        row.setAttribute("aria-label",row.getAttribute("aria-label")+" · "+label);
        const mark=document.createElement("small");
        mark.textContent=label;
        row.querySelector(".design-layer-name")?.append(mark);
      }
    }catch{measurements125.delete(board)}
  });
}

// Encode large rasters in a disposable worker. Cancellation during image
// decode, transfer and PNG encoding drops the result and releases the worker.
async function raster125(board,options={}){
  const signal=options.signal;
  const source=B2(board,options),url=URL.createObjectURL(new Blob([source],{type:"image/svg+xml;charset=utf-8"}));
  const image=new Image();
  let worker,bitmap,canvas,abort;
  const stopped=new Promise((_,reject)=>{abort=()=>reject(new DOMException("Abgebrochen","AbortError"))});
  try{
    if(signal?.aborted)throw new DOMException("Abgebrochen","AbortError");
    signal?.addEventListener("abort",abort,{once:true});
    image.src=url;
    await Promise.race([image.decode(),stopped]);
    if(signal&&board.width*board.height>=2000000&&typeof OffscreenCanvas!=="undefined"&&typeof Worker!=="undefined"){
      try{
        const code='onmessage=async({data:image})=>{try{const canvas=new OffscreenCanvas(image.width,image.height);canvas.getContext("bitmaprenderer").transferFromImageBitmap(image);postMessage(await canvas.convertToBlob({type:"image/png"}))}catch{postMessage(null)}}';
        const script=URL.createObjectURL(new Blob([code],{type:"text/javascript"}));
        try{worker=new Worker(script)}finally{URL.revokeObjectURL(script)}
        const raster=new OffscreenCanvas(board.width,board.height);
        raster.getContext("2d").drawImage(image,0,0);
        bitmap=raster.transferToImageBitmap();
        const encoded=new Promise(resolve=>{
          worker.onmessage=e=>resolve(e.data);
          worker.onerror=e=>{e.preventDefault();resolve(null)};
          worker.postMessage(bitmap,[bitmap]);
        });
        const result=await Promise.race([encoded,stopped]);
        if(result?.size)return result;
      }catch(error){if(signal.aborted)throw error}
    }
    canvas=document.createElement("canvas");
    canvas.width=board.width;canvas.height=board.height;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Die Rasterausgabe ist in diesem Browser nicht verfügbar.");
    ctx.drawImage(image,0,0);
    const result=await Promise.race([new Promise(resolve=>canvas.toBlob(resolve,"image/png")),stopped]);
    if(!result)throw new Error("Das PNG konnte nicht erzeugt werden.");
    return result;
  }finally{
    signal?.removeEventListener("abort",abort);
    worker?.terminate();bitmap?.close();
    if(canvas)canvas.width=0;
    image.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
