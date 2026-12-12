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
    writer:["Write","Text gestalten","Feldnotizen","Markieren","Fett"],
    slides:["Present","Folien entwerfen","Raumzeichen","Folie erstellen","Vorführen"],
    data:["Data","Summen und Diagramme","60","Summe","Diagramm"],
    design:["Design","Plakat gestalten","JAZZ AM KAI","Plakat erstellen","Akzentfarbe"],
    motion:["Motion","Bewegung gestalten","Studio","Startpunkt","Abspielen"],
    pdf:["PDF","Text hervorheben","Freigabe erteilt","Markieren","Hervorheben"],
    text:["Code","HTML ausprobieren","Hallo Welt","Überschrift","Live-Vorschau"],
    references:["References","Eine Quelle zitieren","HTML Living Standard","Quelle auswählen","Zitieren"],
    invoice:["Rechnungen","Position berechnen","Konzeption","Position anlegen","Gesamtbetrag"]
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
  let queue=[], index=0, draft, pending, busy=false, animations=[], timers=[], artwork;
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
  function stop(){
    for(const timer of timers)clearTimeout(timer);
    for(const animation of animations)animation.cancel();
    timers=[];animations=[];
  }
  function page(number,heading) {
    stop();artwork?.abort();draft=null;pending=null;
    section.replaceChildren();footer.replaceChildren();status.textContent="";
    dialog.querySelector(".kt-step").textContent=number;
    title.textContent=heading;title.focus({preventScroll:true});
    dialog.querySelector("main").scrollTop=0;
  }
  function finish(){
    stop();artwork?.abort();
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
    const area=queue[index], [name,heading,start,first,last]=specs[area];
    page("3 von 3 · "+name+" · "+(index+1)+" / "+queue.length,heading);
    draft={area,value:start,changed:false};
    const current=draft;
    section.innerHTML='<div class="kt-lab"><div class="kt-strip"></div><div class="kt-stage"><div class="kt-actions"></div><div class="kt-paper"></div></div><i class="kt-pointer" aria-hidden="true"></i></div><p>Probier es selbst aus. Nur eigene Änderungen kannst du am Ende übernehmen.</p>';
    const select=q=>section.querySelector(q);
    const lab=select(".kt-lab"), paper=select(".kt-paper"), pointer=select(".kt-pointer");
    const strip=select(".kt-strip");
    for(const item of queue){
      const b=button("",()=>leave(()=>{index=queue.indexOf(item);show();}));
      b.append(icon(item));b.setAttribute("aria-label",specs[item][0]);b.setAttribute("aria-current",String(item===area));
      strip.append(b);
    }
    const activeIcon=strip.querySelector('[aria-current=true]');
    strip.scrollTop=Math.max(0,activeIcon.offsetTop-70);
    strip.scrollLeft=Math.max(0,activeIcon.offsetLeft-70);
    const input=document.createElement("input");
    input.value=start;input.maxLength=area==="data"?6:60;
    input.setAttribute("aria-label",area==="data"?"Zweiter Betrag in Euro":area==="invoice"?"Leistung":"Text in "+name);
    if(area==="data"){input.type="number";input.min="0";input.max="999999";input.step="1";input.required=true;}
    const field=document.createElement("label");
    const caption=document.createElement("span");caption.textContent=input.getAttribute("aria-label");
    field.append(input,caption);
    const output=document.createElement("div");output.className="kt-result";
    paper.dataset.app=area;
    paper.append(field,output);
    let phase=0;
    function paint(next){
      phase=next;paper.dataset.phase=String(phase);
      const value=input.value;
      artwork?.abort();
      output.replaceChildren();
      if(!phase)return;
      if(area==="data"){
        const amount=Number(value)||0;
        output.textContent="40 € + "+amount+" € = "+(40+amount)+" €";
        if(phase===2)for(const v of [40,amount]){
          const bar=document.createElement("i");bar.style.width=100*v/Math.max(40,amount)+"%";output.append(bar);
        }
      }else if(area==="invoice")output.textContent=value+" · 2 × 85,00 €"+(phase===2?" = 170,00 € netto":"");
      else if(area==="references")output.textContent=phase===2?"WHATWG. "+value+". https://html.spec.whatwg.org/multipage/":"WHATWG · Webquelle";
      else if(area==="text")output.textContent=phase===1?"<h1>"+value+"</h1>":value;
      else if(area==="slides")output.textContent=phase===1?"01 / 02 · Titelfolie":"02 / 02 · Licht und Tiefe";
      else if(area==="design")output.textContent="17. Juli · Maschinenhalle";
      else if(area==="motion")output.textContent=value;
      else if(area==="writer")output.textContent="Am Feldrand blüht der erste Mohn.";
      else output.textContent="Abnahmeprotokoll · Seite 1";
      if(area==="writer"||area==="pdf"){
        const sample=document.createElement(phase===1?"mark":area==="writer"?"strong":"mark");
        sample.textContent=value;
        if(phase===1)sample.style.background="#bddcff";
        output.prepend(sample,document.createElement("br"));
      }
      if(area==="slides"||area==="design"||area==="motion"&&phase===2){
        artwork=new AbortController();
        const signal=artwork.signal;
        const frame=document.createElement("div");
        frame.className="kt-real-art";
        const step=phase;
        const delay=setTimeout(async()=>{
          try{
            const file=await toolkitTourFile({area,value});
            if(signal.aborted)return;
            const source=await file.text();
            if(signal.aborted)return;
            if(area==="slides"){
              const deck=Sb(JSON.parse(source).deck);
              frame.classList.add("toolkit-preview-slide");
              wqe(deck,frame,Math.min(step-1,deck.slides.length-1),false);
            }else if(area==="design"){
              const svg=yr("svg",{role:"img","aria-label":value});
              HT(svg,Jz(source));frame.append(svg);
            }else{
              await toolkitMountTemplatePreview(frame,"motion",{id:"practice",project:()=>aH(source)},signal);
            }
            if(!signal.aborted)output.replaceChildren(frame);
          }catch{ /* Keep the editable practice card if an optional renderer is unavailable. */ }
        },100);
        signal.addEventListener("abort",()=>clearTimeout(delay),{once:true});
      }
    }
    function interact(){
      stop();pointer.hidden=true;
      lab.querySelectorAll(".kt-lit").forEach(el=>el.classList.remove("kt-lit"));
    }
    input.onfocus=()=>{interact();paint(2);};
    input.oninput=()=>{current.value=input.value;current.changed=input.value!==start;paint(2);};
    function tool(label,at){
      const b=button(label,()=>{interact();paint(at);});
      select(".kt-actions").append(b);return b;
    }
    const one=tool(first,1),two=tool(last,2);
    function play(){
      interact();paint(0);
      if(matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches||document.documentElement.dataset.motion==="reduce"){paint(2);return;}
      pointer.hidden=false;
      const steps=[activeIcon,input,one,two];
      let previous={transform:"translate(12px,12px)"};
      steps.forEach((element,i)=>{
        timers.push(setTimeout(()=>{
          if(draft!==current)return;
          const a=lab.getBoundingClientRect(),r=element.getBoundingClientRect();
          const point={transform:"translate("+(r.left-a.left+r.width*.56)+"px,"+(r.top-a.top+r.height*.54)+"px)"};
          animations.push(pointer.animate([previous,point],{duration:420,easing:"cubic-bezier(.2,.8,.2,1)",fill:"forwards"}));previous=point;
          timers.push(setTimeout(()=>{
            steps.forEach(el=>el.classList.toggle("kt-lit",el===element));
            if(i>=2)paint(i-1);
          },430));
        },i*940));
      });
      timers.push(setTimeout(interact,3900));
    }
    function forward(){
      if(current.changed&&!input.reportValidity())return;
      leave(advance);
    }
    footer.append(button("Wiederholen",play),button("App überspringen",()=>leave(advance)),button("Weiter",forward,true));
    play();
  }
  function leave(next){
    if(busy||pending)return;
    if(!draft?.changed){next();return;}
    stop();pending=next;
    const prompt=document.createElement("dialog");prompt.className="kt-tour-confirm";
    prompt.setAttribute("aria-label","Eigene Änderungen behalten?");
    prompt.innerHTML="<h3>Eigene Änderungen behalten?</h3><p role='status'>Nur mit „Behalten“ öffnet sich dein Beispiel als eigenes Dokument.</p>";
    const back=button("Weiter bearbeiten",()=>prompt.close());
    const discard=button("Verwerfen",()=>{prompt.close();pending=null;next();});
    const keep=button("Behalten",async()=>{
      if(busy)return;
      const field=section.querySelector("input");
      if(!field.checkValidity()){prompt.close();field.reportValidity();return;}
      busy=true;
      for(const b of [back,discard,keep])b.disabled=true;
      try{
        await toolkitKeepTourDraft(draft);
        draft.changed=false;prompt.close();pending=null;next();
      }catch{prompt.querySelector("p").textContent="Das Beispiel konnte nicht geöffnet werden. Deine Änderungen sind noch da.";}
      finally{busy=false;for(const b of [back,discard,keep])b.disabled=false;}
    },true);
    prompt.append(back,discard,keep);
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
      model.content.content=[Mi(Jc(value,"bold")),Mi("Am Feldrand blüht der erste Mohn.")];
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

async function toolkitKeepTourDraft(draft) {
  const {area}=draft;
  await UY[area];
  const file=await toolkitTourFile(draft);
  if(area==="references")await lA([file]);
  else if(await Ls[area].openFile(file,{recoveredDirty:true})===false)throw new Error("Öffnen fehlgeschlagen");
  us(area,{focus:false});
}
