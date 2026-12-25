// The .kproject digest is SHA-256 over an ordered list of 4 MiB piece
// digests, including SHA-256(empty) for a zero-byte file. Do not change the wire format.
async function exportDigests106(parts, report, signal){
  const sums=new Array(parts.length);
  let next=0, bytes=0, count=0, stamp=0;
  const total=parts.reduce((n,b)=>n+b.size,0);
  async function lane(){
    while(next<parts.length){
      signal?.throwIfAborted();
      const index=next++, blob=parts[index], stage=[];
      for(let i=0;i<blob.size;i+=4194304){
        signal?.throwIfAborted();
        const slice=blob.slice(i,i+4194304);
        stage.push(await crypto.subtle.digest("SHA-256",await slice.arrayBuffer()));
        bytes+=slice.size;
        if(performance.now()-stamp>=90){
          stamp=performance.now();
          report?.({bytes,total,count});
        }
      }
      const list=new Uint8Array(stage.length*32);
      for(let i=0;i<stage.length;i++)list.set(new Uint8Array(stage[i]),32*i);
      const digest=await crypto.subtle.digest("SHA-256",list);
      sums[index]=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
      count++;
    }
  }
  await Promise.all([lane(),lane()]);
  return sums;
}
async function sums97(parts, interactive=false){
  if(parts.length<8&&parts.reduce((n,b)=>n+b.size,0)<4*1024*1024)return exportDigests106(parts);
  let worker,url,ui,cancel,notice,progress;
  const ctrl=new AbortController(), {signal}=ctrl;
  const report=({bytes,total,count})=>{
    if(!ui||signal.aborted)return;
    const percent=Math.min(99,Math.floor(100*(total?bytes/total:count/parts.length)));
    progress.value=percent;
    notice.textContent=percent+" % · "+count.toLocaleString("de-DE")+" von "+parts.length.toLocaleString("de-DE")+" Dateien";
  };
  if(interactive){
    ui=document.createElement("aside");
    ui.className="export106";
    ui.setAttribute("aria-label","Projektpaket exportieren");
    const text=document.createElement("div");
    const title=document.createElement("strong");
    title.textContent="Projektpaket erstellen";
    notice=document.createElement("span");
    progress=document.createElement("progress");
    progress.max=100;
    progress.setAttribute("aria-label","Fortschritt des Projektpakets");
    cancel=document.createElement("button");
    cancel.type="button";cancel.innerHTML=_t("x")+"Abbrechen";
    cancel.onclick=()=>{
      cancel.disabled=true;
      notice.textContent="Export abgebrochen";
      ctrl.abort();
    };
    text.append(title,notice,progress);
    ui.append(text,cancel);
    document.body.append(ui);
    report({bytes:0,total:1,count:0});
  }
  try{
    // Blob structured clones are read-only references. No array of all bytes on the UI thread.
    try{
      url=URL.createObjectURL(new Blob([exportDigests106.toString(),
        '\nonmessage=({data})=>exportDigests106(data,event=>postMessage(event)).then(sums=>postMessage({sums}),()=>postMessage({error:true}));'
      ],{type:"text/javascript"}));
      worker=new Worker(url,{name:"project106-digests"});
    }catch{ return await exportDigests106(parts,report,signal) }
    return await new Promise((resolve,reject)=>{
      signal.addEventListener("abort",()=>reject(signal.reason),{once:true});
      worker.onmessage=({data})=>{
        if(data.sums)resolve(data.sums);
        else if(data.error)reject(new Error("Eine Datei konnte nicht gelesen werden. Prüfe, ob die Projektdateien noch verfügbar sind."));
        else report(data);
      };
      worker.onerror=e=>{
        e.preventDefault();
        worker.terminate();
        exportDigests106(parts,report,signal).then(resolve,reject);
      };
      worker.postMessage(parts);
    });
  }catch(error){
    if(signal.aborted){
      vhe("Export abgebrochen. Es wurde kein Projektpaket gespeichert.");
      return null;
    }
    throw error;
  }finally{
    worker?.terminate();
    if(url)URL.revokeObjectURL(url);
    if(cancel&&document.activeElement===cancel)document.getElementById("pack97-export")?.focus({preventScroll:true});
    ui?.remove();
  }
}
