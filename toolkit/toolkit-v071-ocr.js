(() => {
  const sources=/*dependencies*/;
  async function asset(name,signal) {
    const [url,digest]=sources[name];
    const response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal});
    if(!response.ok)throw Error();
    const data=await response.arrayBuffer();
    const check=await crypto.subtle.digest("SHA-256",data);
    if(Array.from(new Uint8Array(check),n=>n.toString(16).padStart(2,"0")).join("")!==digest)throw Error();
    return data;
  }
  // The worker has no network loader. All executable bytes are pinned above.
  async function engine({data:{image,model,lang}}) {
    try {
      const t=await TesseractCore({printErr:()=>{},print:()=>{}});
      const stream=new Blob([model]).stream().pipeThrough(new DecompressionStream("gzip"));
      t.FS.writeFile(lang+".traineddata",new Uint8Array(await new Response(stream).arrayBuffer()));
      const api=new t.TessBaseAPI();
      if(api.Init(null,lang,1)!==0)throw Error();
      t.FS.writeFile("/input",new Uint8Array(image));
      if(api.SetImageFile(1,0)===1)throw Error();
      api.SetPageSegMode(3);
      api.Recognize(null);
      const text=api.GetUTF8Text(), confidence=api.MeanTextConf();
      api.End();
      postMessage({text,confidence});
    } catch { postMessage({error:true}); }
  }
  function recognize(code,model,image,lang,signal) {
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(new Blob([code,"\nself.onmessage="+engine.toString()],{type:"text/javascript"}));
      let worker;
      const stop=()=>finish(null);
      function finish(result) {
        clearTimeout(timer);
        signal.removeEventListener("abort",stop);
        worker?.terminate();
        URL.revokeObjectURL(url);
        if(!result||result.error)reject(Error());else resolve(result);
      }
      const timer=setTimeout(stop,90000);
      try {
        signal.throwIfAborted();
        worker=new Worker(url);
        worker.onmessage=e=>finish(e.data);
        worker.onerror=stop;
        signal.addEventListener("abort",stop,{once:true});
        worker.postMessage({image,model,lang},[image,model]);
      }catch{stop();}
    });
  }
  registerToolkitAdvancedPanel("pdf",{key:"local-ocr",title:"Texterkennung (OCR)",mount(body){
    if(toolkitIsWebsitePreview()){body.append(Po("p","Öffne PDF in der Vollversion für lokale Texterkennung."));return;}
    const lang=Po("select"), run=Po("button","Laden und Seite erkennen"),cancel=Po("button","Abbrechen");
    lang.add(new Option("Deutsch · ca. 5 MB","deu"));lang.add(new Option("Englisch · ca. 7 MB","eng"));
    lang.setAttribute("aria-label","Sprache des Scans");
    const status=Po("p"),out=Po("textarea"),copy=Po("button","Text kopieren");
    out.setAttribute("aria-label","Erkannten Text prüfen");out.rows=9;out.style.width="100%";
    status.setAttribute("role","status");
    for(const button of [run,cancel,copy])button.type="button";
    body.append(Po("p","Für die aktuelle Seite. Erst beim Start lädt dein Gerät Tesseract und Sprachdaten von jsDelivr. Der Anbieter erhält dabei deine IP-Adresse. Das PDF bleibt auf deinem Gerät. Prüfe Zahlen und Namen vor der Übernahme."),lang,run,cancel,status,out,copy);
    cancel.hidden=out.hidden=copy.hidden=true;
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(out.value);status.textContent="Text kopiert."}catch{out.focus();out.select();status.textContent="Text markiert. Drücke Strg+C."}};
    run.onclick=async()=>{
      if(!Be){status.textContent="Öffne zuerst ein PDF.";return;}
      const page=Be.page+1,source=Be,revision=Be.revision;
      const controller=new AbortController(),signal=controller.signal;
      const changed=()=>source!==Be||page!==Be.page+1||revision!==Be.revision;
      const monitor=setInterval(()=>{if(!body.isConnected||!body.getClientRects().length||changed())controller.abort()},300);
      cancel.onclick=()=>controller.abort();
      run.disabled=lang.disabled=true;cancel.hidden=false;
      out.hidden=copy.hidden=true;out.value="";
      try {
        status.textContent="Erkennung und Sprachdaten laden …";
        const [code,model]=await Promise.all([asset("core",signal),asset(lang.value,signal)]);
        if(changed())return;
        status.textContent="Seite "+page+" wird auf deinem Gerät gelesen …";
        const reader=new Tc();
        let image;
        try{
          await reader.open(IY(await H3({...source,project:NY(source.project)},{appendSources:false})));
          const canvas=await reader.renderRegion(page,{x:0,y:0,w:1,h:1},2100);
          image=await (await new Promise(r=>canvas.toBlob(r,"image/png"))).arrayBuffer();
        }finally{reader.close()}
        const result=await recognize(code,model,image,lang.value,signal);
        if(changed()||signal.aborted)return;
        out.value=result.text.trim();
        status.textContent=out.value?"Seite "+page+" · Geschätzte Erkennungssicherheit "+result.confidence+" %. Bitte prüfen.":"Kein Text erkannt. Prüfe Sprache und Ausrichtung.";
        copy.hidden=out.hidden=!out.value;
      }catch{
        status.textContent=signal.aborted?"Abgebrochen.":"Erkennung fehlgeschlagen. Prüfe die Internetverbindung und die Sprache. Das PDF bleibt unverändert.";
      }finally{
        clearInterval(monitor);controller.abort();
        if(changed())status.textContent="Die Seite hat sich geändert. Starte die Erkennung erneut.";
        run.disabled=lang.disabled=false;cancel.hidden=true;
      }
    };
  }});
})();
