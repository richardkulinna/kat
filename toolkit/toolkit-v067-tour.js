// The tour is an in-memory practice space, never a hidden tab or a library item.
// Only an explicit Keep opens the edited exercise in its normal workspace.
const toolkitTourKey = "kulinna-tour-v1";
document.addEventListener("DOMContentLoaded", () => {
  const root=document.documentElement;
  if (root.hasAttribute("data-toolkit-website-preview") || root.hasAttribute("data-toolkit-isolated") ||
      window.toolkitPortalCapture || window!==window.top) return;
  try { if(localStorage.getItem(toolkitTourKey)==="done")return; } catch { return; }
  function begin() {
    if(document.hidden)return;
    document.removeEventListener("visibilitychange",begin);
    const modal=document.querySelector("dialog:modal");
    if(modal){modal.addEventListener("close",begin,{once:true});return;}
    if(document.body.dataset.activeWorkspace==="home"&&!document.body.dataset.overview&&
        document.getElementById("toolkit-preferences").hidden)toolkitStartTour(false);
  }
  if(document.hidden)document.addEventListener("visibilitychange",begin);
  else requestAnimationFrame(begin);
},{once:true});

function toolkitStartTour(replay) {
  if(document.getElementById("kt-tour"))return;
  const byId=id=>document.getElementById(id);
  const nav=document.querySelector(".workspace-switch");
  const specs={
    writer:["Write","Text gestalten","Feldnotizen"],
    slides:["Present","Folien entwerfen","Raumzeichen"],
    data:["Data","Summen und Diagramme","60"],
    design:["Design","Plakat gestalten","JAZZ AM KAI"],
    motion:["Motion","Bewegung gestalten","Studio"],
    pdf:["PDF","Seite vergrößern","Freigabe erteilt"],
    text:["Code","HTML ausprobieren","Hallo Welt"],
    references:["References","Notizen zu einer Quelle","HTML Living Standard"],
    invoice:["Rechnungen","Rechnung bearbeiten","Konzeption"]
  };
  const names=nav.toolkitMenuLayout().filter(id=>Object.hasOwn(specs,id));
  const checked=new Set(nav.toolkitAppLayout());
  const dialog=document.createElement("dialog");
  dialog.id="kt-tour";
  dialog.setAttribute("aria-labelledby","kt-tour-title");
  dialog.innerHTML='<header><span>Kulinna Toolkit</span><button type="button" data-tour="exit">Alles überspringen</button></header>'+
    '<main><p class="kt-step"></p><h2 tabindex="-1" id="kt-tour-title"></h2><section></section></main>'+
    '<p role="status"></p><footer></footer>';
  document.body.append(dialog);
  const section=dialog.querySelector("section"),title=byId("kt-tour-title"),footer=dialog.querySelector("footer");
  const status=dialog.querySelector("[role=status]"), exit=dialog.querySelector("[data-tour=exit]");
  let queue=[], index=0, draft, pending, busy=false;
  function button(text,action,primary=false) {
    const b=document.createElement("button");
    b.type="button";b.textContent=text;b.onclick=action;
    if(primary)b.className="kt-primary";
    return b;
  }
  function icon(area) {
    const img=document.querySelector('#at-rail [data-at="'+area+'"] img')?.cloneNode();
    if(img){img.width=30;img.height=30;img.alt="";}
    return img||document.createTextNode("");
  }
  function stop(){clearTimeout(draft?.timer);draft?.port.close();delete dialog.dataset.practice;}
  function page(number,heading) {
    stop();draft=null;pending=null;
    section.replaceChildren();footer.replaceChildren();status.textContent="";
    dialog.querySelector(".kt-step").textContent=number;
    title.textContent=heading;title.focus({preventScroll:true});
    dialog.querySelector("main").scrollTop=0;
  }
  function finish(){
    stop();
    try{localStorage.setItem(toolkitTourKey,"done");}catch{}
    window.removeEventListener("beforeunload",guard);
    dialog.close();dialog.remove();
    if(document.body.dataset.activeWorkspace==="home")byId("home-title")?.focus({preventScroll:true});
  }
  function guard(event){
    if(draft?.changed){event.preventDefault();event.returnValue="";}
  }
  window.addEventListener("beforeunload",guard);
  function choose(){
    page("1 von 3 · Seitenleiste","Welche Apps brauchst du?");
    section.innerHTML='<p>Documents bleibt immer sichtbar. Die übrigen Apps findest du jederzeit unter „Alle Apps“.</p><div class="kt-grid"></div>';
    const grid=section.querySelector(".kt-grid");
    for(const area of names){
      const label=document.createElement("label"), box=document.createElement("input");
      box.type="checkbox";box.value=area;box.checked=checked.has(area);
      box.onchange=()=>box.checked?checked.add(area):checked.delete(area);
      label.append(icon(area),specs[area][0],box);grid.append(label);
    }
    footer.append(button("Auswahl überspringen",()=>{queue=nav.toolkitAppLayout().filter(id=>names.includes(id));account();}),
      button("Seitenleiste übernehmen",async()=>{
        if(busy)return;
        const previous=nav.toolkitAppLayout();
        const layout=nav.toolkitMenuLayout().slice(2).filter(id=>!names.includes(id)||checked.has(id));
        while(layout.length&&layout.at(-1).startsWith("separator:"))layout.pop();
        const ordered=layout.filter((id,i)=>!id.startsWith("separator:")||i>0&&!layout[i-1].startsWith("separator:"));
        busy=true;
        try{
          if(JSON.stringify(previous)!==JSON.stringify(ordered))await byId("toolkit-preferences").toolkitTourLayout(ordered);
          queue=ordered.filter(id=>names.includes(id));account();
        }catch{status.textContent="Die Auswahl konnte nicht gespeichert werden. Du kannst diesen Schritt überspringen.";}
        finally{busy=false;}
      },true));
  }
  function account(){
    page("2 von 3 · Konto",toolkitAccountAttached()?"Dein Konto ist verbunden":"Möchtest du dich anmelden?");
    section.innerHTML='<p>Mit einem Konto kannst du deine Einstellungen auf mehreren Geräten verwenden.</p>';
    const connected=toolkitAccountAttached();
    if(!connected)section.append(button("Anmelden",()=>{
      if(toolkitAccountAttached()){account();return;}
      byId("account-dialog").addEventListener("close",()=>{if(dialog.open)account();},{once:true});
      byId("account-open").click();
    }));
    else section.append(byId("account-state").textContent);
    footer.append(button("Zurück",choose),button(connected?"Weiter":"Ohne Anmeldung weiter",()=>{index=0;show();},true));
  }
  function advance(){index++;show();}
  function show(){
    if(index>=queue.length){
      page("3 von 3 · Einrichtung abgeschlossen","Alles bereit");
      section.textContent="Du findest den Rundgang jederzeit unter Einstellungen → Oberfläche.";
      exit.hidden=true;
      footer.append(button("Zum Toolkit",finish,true));return;
    }
    const area=queue[index], [name,heading,start]=specs[area];
    page("3 von 3 · "+name+" · "+(index+1)+" / "+queue.length,heading);
    dialog.dataset.practice=area;
    const frame=document.createElement("iframe");
    frame.title=name+" ausprobieren";
    frame.setAttribute("sandbox","allow-scripts");
    frame.setAttribute("referrerpolicy","no-referrer");
    frame.style.opacity=".01";frame.inert=true;
    status.textContent=name+" wird vorbereitet …";
    const channel=new MessageChannel(),port=channel.port1;
    const current=draft={area,port,frame,changed:false};
    port.onmessage=({data})=>{
      if(draft!==current)return;
      if(data.type==="tip"&&!current.changed){
        status.textContent=data.text;
      }else if(data.type==="ready"){
        frame.style.opacity="";frame.inert=false;
        status.textContent="Probier es selbst aus. Deine Änderungen kannst du beim Weitergehen behalten.";
      }else if(data.type==="touch"){
        status.textContent="Beim Weitergehen entscheidest du, ob du deine Änderungen behältst.";
        current.changed=true;
      }else if(data.type==="checked"&&current.next){
        clearTimeout(current.timer);busy=false;
        frame.inert=false;
        const next=current.next;current.next=null;
        if(!data.file){next();return;}
        current.file=data.file;
        confirmLeave(next);
      }else if(data.type==="failed"){
        if(current.next)unavailable(current);
        else status.textContent="Dieses Beispiel konnte nicht geöffnet werden. Du kannst es überspringen.";
      }
    };
    frame.onload=()=>{
      frame.onload=null;
      const reduce=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches||document.documentElement.dataset.motion==="reduce";
      frame.contentWindow.postMessage({type:"kt-start",value:start,reduce},"*",[channel.port2]);
    };
    try{
      frame.srcdoc=toolkitPracticeSource(area);
      section.append(frame);
    }catch(error){
      console.warn(error);
      status.textContent="Das Beispiel ist nicht verfügbar. Du kannst es überspringen.";
    }
    footer.append(button("Wiederholen",()=>leave(show)),button("App überspringen",()=>leave(advance)),button("Weiter",()=>leave(advance),true));
  }
  function leave(next){
    if(busy||pending)return;
    if(!draft?.changed){next();return;}
    busy=true;
    draft.frame.inert=true;draft.next=next;
    draft.timer=setTimeout(()=>unavailable(draft),12000);
    draft.port.postMessage("check");
  }
  function unavailable(current){
    if(draft!==current||!current.next)return;
    clearTimeout(current.timer);busy=false;current.frame.inert=false;
    const next=current.next;current.next=null;
    confirmLeave(next,true);
  }
  function confirmLeave(next,failed=false){
    pending=next;
    const prompt=document.createElement("dialog");prompt.className="kt-tour-confirm";
    prompt.setAttribute("aria-label","Eigene Änderungen behalten?");
    prompt.innerHTML="<h3>Eigene Änderungen behalten?</h3><p role='status'>Nur mit „Behalten“ öffnet sich dein Beispiel als eigenes Dokument.</p>";
    const back=button("Weiter bearbeiten",()=>prompt.close());
    const discard=button("Verwerfen",()=>{prompt.close();pending=null;next();});
    const keep=button("Behalten",async()=>{
      if(busy)return;
      busy=true;
      for(const b of [back,discard,keep])b.disabled=true;
      try{
        await toolkitKeepTourDraft(draft);
        draft.changed=false;prompt.close();pending=null;next();
      }catch{prompt.querySelector("p").textContent="Das Beispiel konnte nicht geöffnet werden. Deine Änderungen sind noch da.";}
      finally{busy=false;for(const b of [back,discard,keep])b.disabled=false;}
    },true);
    prompt.append(back,discard);
    if(failed)prompt.querySelector("p").textContent="Das Beispiel kann noch nicht übernommen werden. Prüfe deine Eingaben oder verwirf deine Änderungen.";
    else prompt.append(keep);
    prompt.oncancel=e=>{if(busy)e.preventDefault();};
    prompt.onclose=()=>{pending=null;prompt.remove();};
    document.body.append(prompt);prompt.showModal();
  }
  exit.onclick=()=>leave(finish);
  dialog.oncancel=e=>{e.preventDefault();leave(finish);};
  dialog.showModal();choose();
}

async function toolkitTourFile({area,value}) {
  const title="Mein Beispiel · "+new Date().toLocaleTimeString("de-DE").replaceAll(":",".");
  let file;
  if(area==="text"){
    const heading=document.createElement("h1");heading.textContent=value;
    file=new File(['<!doctype html><meta charset="utf-8">'+heading.outerHTML],title+".html",{type:"text/html"});
  } else if(area==="pdf"){
    const {PDFDocument,rgb}=await Promise.resolve().then(()=>(eP(),oBe));
    const pdf=await PDFDocument.create();
    const sheet=pdf.addPage([595,842]);
    sheet.drawText("Abnahmeprotokoll",{x:54,y:750,size:22});
    sheet.drawRectangle({x:52,y:703,width:490,height:25,color:rgb(1,.9,.42)});
    try {
      sheet.drawText(value,{x:54,y:710,size:12,maxWidth:480});
    } catch (error) {
      // The standard PDF font only encodes WinAnsi. Rasterize the single
      // highlighted line with system font fallback and keep its Unicode metadata.
      if(!/WinAnsi|cannot encode/i.test(error.message))throw error;
      const canvas=document.createElement("canvas");
      canvas.width=480*3;canvas.height=24*3;
      const ctx=canvas.getContext("2d");
      ctx.scale(3,3);
      ctx.font='12px Inter, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillStyle="#0f1728";
      ctx.fillText(value,0,17,480);
      const image=await pdf.embedPng(canvas.toDataURL("image/png"));
      sheet.drawImage(image,{x:54,y:703,width:480,height:24});
      pdf.setSubject(value);
    }
    file=new File([await pdf.save()],title+".pdf",{type:"application/pdf"});
  } else {
    const template=DV[area].find(item=>item.id===toolkitWebsiteSamples[area]?.template)??DV[area][0];
    const sample=await template.create(null);
    const model=JSON.parse(await sample.text());
    if(area==="writer"){
      model.title=title;
      const line=(text,size)=>innerWidth<580
        ?Mi({...Jc(text),marks:[{type:"textStyle",attrs:{fontSize:size+"pt"}}]})
        :Mi(text);
      model.content.content=[line(value,26),line("Am Feldrand blüht der erste Mohn.",21)];
    }else if(area==="slides"){
      model.deck.title=title;
      model.deck.slides=model.deck.slides.slice(0,2);
      for(const [index,slide] of model.deck.slides.entries()){
        const label=slide.objects.find(item=>item.type==="text");
        label.text=index?"Licht und Tiefe":value;
      }
    }else if(area==="data"){
      model.title=title;
      model.cells=[["A1","Position"],["B1","Betrag"],["A2","A"],["B2","40"],["A3","B"],["B3",value],["A4","Summe"],["B4","=SUMME(B2:B3)"]];
      model.chart={title:"Beträge",range:"A1:B3",type:"bar",header:true,categories:true};
    }else if(area==="motion"){
      model.project.title=title;
      model.project.layers.find(item=>item.type==="text").text=value;
    }else if(area==="design"){
      model.document.title=title;
      model.document.layers.find(item=>item.type==="text").text=value;
      model.document.background="#372159";
    }else if(area==="references"){
      model.length=1;
      model[0].id=crypto.randomUUID();
      model[0].title=value;
    }else if(area==="invoice"){
      model.form.service=value;
      model.form.items=[{...model.form.items[0],description:value}];
    }
    file=new File([JSON.stringify(model)],title+"."+sample.name.split(".").pop(),{type:sample.type});
  }
  return file;
}

async function toolkitKeepTourDraft(draft,dirty=true) {
  const {area}=draft;
  await UY[area];
  const file=draft.file;
  if(area==="references")await lA([file]);
  else if(await Ls[area].openFile(file,{recoveredDirty:dirty})===false)throw new Error("Öffnen fehlgeschlagen");
  us(area,{focus:false});
}

// Run a separate copy of the real editors. Only compiled assets are shared.
// The sandbox has an opaque origin, no native bridge and no persistent store.
function toolkitPracticeSource(area) {
  Nm();
  const packed=document.getElementById("kt-pristine").textContent;
  const pristine=new TextDecoder().decode(ire(Uint8Array.from(atob(packed),c=>c.charCodeAt(0))));
  const styles=Array.from(document.querySelectorAll("head style[data-kt-base]"),el=>el.outerHTML).join("");
  const assets=["toolkitSpellPack-payload","toolkitSpellWorkerSource-payload","toolkitSpeechWorkerSource-payload","toolkitSpeechAssets-payload","toolkit-pdf-worker"];
  const visual=document.getElementById("kt-screen");
  // A blob module import is forbidden in an opaque sandbox. PDF.js also
  // supports its pinned worker as an inline, main-thread module.
  const worker=area==="pdf" ? '<script type="module">'+
    new TextDecoder().decode(ire(toolkitPdfWorkerBytes())).replaceAll(/<\/script/gi,"<\\/script")+"<\/script>" : "";
  return '<!doctype html><html lang="de" data-theme="dark" data-toolkit-booting data-toolkit-theme="glass" data-toolkit-boot-area="home" data-kt-practice="'+area+'"><head>'+
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; worker-src blob:; media-src blob: data:; font-src blob: data:; img-src blob: data:; base-uri 'none'; form-action 'none'">`+
    document.querySelector("meta[name=kulinna-version]").outerHTML+styles+"<script>("+toolkitPracticeStorage.toString()+")()<\/script>"+pristine+
    assets.map(id=>document.getElementById(id)?.outerHTML||"").join("")+worker+toolkitTourRuntime.outerHTML+
    (visual?.outerHTML||"")+(visual?.nextElementSibling?.tagName==="SCRIPT"?visual.nextElementSibling.outerHTML:"")+"</body></html>";
}
function toolkitPracticeStorage(){
  const fetchLocal=window.fetch.bind(window);
  window.fetch=(url,options)=>/^(blob|data):/.test(url?.url||url)?fetchLocal(url,options):Promise.reject(new TypeError("Übung ist offline"));
  for(const key of ["localStorage","sessionStorage"]){
    const map=new Map();
    Object.defineProperty(window,key,{value:{
      getItem:k=>map.get(String(k))??null,setItem:(k,v)=>map.set(String(k),String(v)),
      removeItem:k=>map.delete(String(k)),clear:()=>map.clear(),key:i=>Array.from(map.keys())[i]??null,
      get length(){return map.size;}
    }});
  }
  for(const key of ["showOpenFilePicker","showSaveFilePicker","showDirectoryPicker","BroadcastChannel","open"])
    Object.defineProperty(window,key,{value:undefined});
  Object.defineProperty(navigator,"locks",{value:undefined});
  if(window.chrome?.webview)Object.defineProperty(window.chrome,"webview",{value:undefined});
  function block(e){e.stopImmediatePropagation();e.preventDefault();}
  for(const type of ["drop","dragover"])window.addEventListener(type,e=>{if(e.dataTransfer?.types.includes("Files"))block(e);},true);
  window.addEventListener("beforeunload",e=>e.stopImmediatePropagation(),true);
  window.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&/^[nsowp]$/i.test(e.key))block(e);
  },true);
  window.addEventListener("click",e=>{
    if(e.target.closest("a[href],input[type=file],.workspace-switch,#at-rail,#global-document-tabs,[id$='-open'],[id$='-home'],[id$='-new'],[id$='-tab-file'],[id$='-save']"))block(e);
  },true);
}

if(document.documentElement.hasAttribute("data-kt-practice")&&window!==window.top){
  window.addEventListener("message",async function receive(event){
    const area=document.documentElement.dataset.ktPractice;
    if(event.source!==parent||event.data?.type!=="kt-start"||!event.ports[0])return;
    window.removeEventListener("message",receive);
    const port=event.ports[0];
    const send=(type,data={})=>port.postMessage({type,...data});
    try{
      const file=await toolkitTourFile({area,value:event.data.value});
      await toolkitKeepTourDraft({area,file},false);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      if(area==="writer"&&De.paper.getBoundingClientRect().width>fC.clientWidth){
        // Use Write's own Fit to Width command inside the exercise only.
        oat();
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        fC.scrollTo({left:0,top:0,behavior:"instant"});
      }
      const id=area==="references"?Ah()?.id:(Ls[area].documents().find(item=>item.active)??Ls[area].documents().at(-1))?.id;
      if(!id)throw Error("Kein Übungsdokument");
      const capture=()=>toolkitDocumentVersionCapture(area,id);
      const fingerprint=async snapshot=>(await toolkitDocumentVersionFingerprint(snapshot)).fingerprint;
      let baseline=await fingerprint(await capture());
      let stopped=false, touched=false;
      const cursor=document.createElement("i");
      cursor.className="kt-pointer";cursor.setAttribute("aria-hidden","true");document.body.append(cursor);
      const stop=()=>{stopped=true;cursor.remove();document.querySelector(".kt-lit")?.classList.remove("kt-lit");};
      const interact=e=>{
        if(!e.isTrusted)return;
        stop();
        if(!touched){touched=true;send("touch");}
      };
      for(const type of ["pointerdown","keydown","input","paste"])window.addEventListener(type,interact,true);
      port.onmessage=async({data})=>{
        if(data==="stop"){stop();return;}
        if(data!=="check")return;
        try{
          const snapshot=await capture();
          if(!snapshot)throw Error("Übungsdokument fehlt");
          const changed=baseline!==await fingerprint(snapshot);
          const file=changed?await toolkitDocumentVersionFile(snapshot):null;
          if(changed&&!(file instanceof File))throw Error("Übungsdatei fehlt");
          send("checked",{file});
        }catch(error){console.warn(error);send("failed");}
      };
      send("ready");
      const click=el=>el.click();
      const steps={
        writer:[
          [".ProseMirror","Markiere den Titel im Dokument.",()=>De.editor.commands.setTextSelection({from:1,to:1+event.data.value.length})],
          ["button[data-cmd=bold]","Mit „Fett“ hebst du deine Auswahl hervor.",()=>De.editor.chain().setTextSelection({from:1,to:1+event.data.value.length}).setBold().run()]
        ],
        slides:[
          ["#slides-thumbnails","Links siehst du die Reihenfolge deiner Folien."],
          ["#slides-thumbnails .slide-thumb[title='Licht und Tiefe']","Klicke auf eine Folie, um sie zu bearbeiten.",click]
        ],
        data:[
          ["#data-tab-charts","Unter „Diagramme“ kannst du deine Tabelle grafisch darstellen.",click],
          ["#data-chart-toggle","Mit diesem Schalter blendest du das Diagramm ein.",el=>{if(el.getAttribute("aria-expanded")!=="true")el.click();}]
        ],
        design:[
          ["#design-layer-list","Jedes Objekt auf dem Plakat hat eine eigene Ebene."],
          ["#design-layer-list [role=option],#design-layer-list [data-layer-id],#design-layer-list> :first-child","Wähle die Ebene aus, die du bearbeiten möchtest.",click]
        ],
        motion:[
          ["#motion-play","Starte die Vorschau über der Zeitleiste.",click],
          ["#motion-play","Mit der gleichen Taste hältst du die Vorschau an.",click]
        ],
        pdf:[
          ["#toolkit-pdf-footer-zoom","Unten siehst du die aktuelle Vergrößerung."],
          ["#toolkit-pdf-footer-zoom + button","Mit Plus zoomst du in das Dokument.",click]
        ],
        text:[
          [".cm-content","Hier kannst du das HTML direkt ändern."],
          ["#code-preview-toggle","Die Vorschau zeigt dir das Ergebnis.",el=>{if(!document.querySelector("#code-preview-close")?.getClientRects().length)el.click();}]
        ],
        references:[
          ["#refs-tab-notes","Unter „Notizen“ sammelst du Gedanken zur Quelle.",click],
          ["#refs-tab-details","In den Details ergänzt du die bibliografischen Angaben.",click]
        ],
        invoice:[
          ["#invoice-editor button[title=Positionen]","Öffne die Positionen der Rechnung.",click],
          ["#invoice-editor input[type=text]","Ändere die Leistung, die Menge oder den Preis.",el=>el.focus()]
        ]
      };
      if(event.data.reduce){stop();return;}
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      try{
        for(const [selector,tip,action] of steps[area]){
          await wait(680);
          if(stopped)return;
          const el=Array.from(document.querySelectorAll(selector)).find(n=>n.getClientRects().length);
          if(!el)continue;
          send("tip",{text:tip});
          if(selector!==".ProseMirror")el.scrollIntoView({block:"nearest",inline:"nearest"});
          const r=el.getBoundingClientRect();
          cursor.style.transform="translate("+Math.min(innerWidth-20,r.left+r.width*.5)+"px,"+Math.min(innerHeight-24,r.top+Math.min(32,r.height*.5))+"px)";
          await wait(440);
          if(stopped)return;
          el.classList.add("kt-lit");
          action?.(el);
          const snapshot=await capture();
          baseline=await fingerprint(snapshot);
          await wait(560);
          el.classList.remove("kt-lit");
        }
        if(!stopped)send("tip",{text:"Probier es selbst aus. Eigene Änderungen kannst du beim Weitergehen behalten."});
      }catch(error){console.warn(error);}
      finally{stop();}
    }catch(error){console.warn(error);send("failed");}
  });
}
