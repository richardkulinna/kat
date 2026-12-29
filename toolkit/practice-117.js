// The same editors as the suite run inside an opaque, offline frame.
// Neither an exercise file nor a snapshot crosses back into the real project.
function openPractice117(requested) {
  if(window!==top || toolkitIsWebsitePreview() || document.getElementById("practice117"))return;
  const tasks={
    documents:["Documents","Öffne eine der vier Dateien und schau dir die Dokumentvorschau an."],
    writer:["Write","Markiere „Feldnotizen“ und wähle Fett. Mache die Änderung mit Strg + Z rückgängig.","Feldnotizen"],
    slides:["Present","Wähle die zweite Folie aus und ändere ihren Titel.","Raumzeichen"],
    data:["Data","Setze B3 auf 85. In B4 sollte die Summe 125 stehen.","60"],
    design:["Design","Wähle die Überschrift im Plakat und verschiebe sie.","JAZZ AM KAI"],
    motion:["Motion","Starte die Vorschau und halte sie an der gewünschten Stelle an.","Studio"],
    pdf:["PDF","Vergrößere die Seite und markiere „Freigabe erteilt“.","Freigabe erteilt"],
    text:["Code","Ändere die Überschrift im HTML und prüfe das Ergebnis in der Live-Vorschau.","Hallo Welt"],
    references:["References","Öffne die Quelle und ergänze eine Notiz.","HTML Living Standard"],
    invoice:["Rechnungen","Öffne die Positionen, ändere die Menge und prüfe die Rechnungssumme.","Konzeption"],
    boards:["Boards","Verschiebe „Licht testen“ in die nächste Spalte."],
    notes:["Notes","Ergänze die Liste für den Aufbau am Samstag um einen weiteren Termin."],
    flow:["Flow","Entferne die doppelten Einträge aus der Materialliste."]
  };
  const dialog=document.createElement("dialog");
  dialog.id="practice117";
  dialog.setAttribute("aria-labelledby","practice117-title");
  dialog.innerHTML='<header><h2 id="practice117-title">Übungsmodus</h2><button type="button" data-exit>Beenden</button><select aria-label="Beispiel wählen"></select><button type="button" data-reset>Zurücksetzen</button><label><input type="checkbox"> Geübt</label></header><p role="status" aria-atomic="true"></p><section></section><small>Nur die Auswahl und „Geübt“ bleiben auf diesem Gerät. Beim Wechseln oder Beenden verfällt das Beispiel. F6 bringt dich zur Auswahl.</small>';
  const list=dialog.querySelector("select"), reset=dialog.querySelector("[data-reset]"),
    done=dialog.querySelector("input"), exit=dialog.querySelector("[data-exit]"),
    canvas=dialog.querySelector("section"), status=dialog.querySelector("[role=status]");
  reset.prepend(document.createRange().createContextualFragment(_t("refresh-cw")));
  exit.prepend(document.createRange().createContextualFragment(_t("x")));
  const key="kulinna.practice117."+toolkitDocumentVersionScope();
  let prefs;
  try {prefs=JSON.parse(localStorage.getItem(key));}catch{}
  const practiceAreas=Object.keys(tasks);
  const completed=new Set(practiceAreas.filter(area=>Array.isArray(prefs?.done)&&prefs.done.includes(area)));
  for(const area of practiceAreas)list.add(new Option(tasks[area][0],area));
  list.value=[requested,prefs?.last,document.body.dataset.overview,_u,"writer"].find(area=>practiceAreas.includes(area));
  function progress(){
    for(const option of list.options)option.textContent=tasks[option.value][0]+(completed.has(option.value)?" · geübt":"");
    done.checked=completed.has(list.value);
    try {localStorage.setItem(key,JSON.stringify({last:list.value,done:[...completed]}));}
    catch {dialog.querySelector("small").textContent="Die Auswahl gilt nur hier. Beim Wechseln oder Beenden verfällt das Beispiel. Mit F6 kommst du zur Auswahl.";}
  }
  done.onchange=()=>{
    if(done.checked)completed.add(list.value);else completed.delete(list.value);
    progress();
  };
  let active;
  function clear(){
    if(!active)return;
    clearTimeout(active.timer);
    active.channel.port1.close();
    active.frame.onload=null;
    active.frame.remove();
    active=null;
  }
  function load(){
    clear();
    progress();
    const area=list.value,[name,hint,value]=tasks[area];
    const channel=new MessageChannel(), frame=document.createElement("iframe");
    const run=active={channel,frame};
    frame.title=name+" · Übungsdokument";
    frame.setAttribute("sandbox","allow-scripts");
    frame.referrerPolicy="no-referrer";
    frame.inert=true;
    done.disabled=true;
    status.textContent=name+" wird vorbereitet …";
    function fail(){
      if(active!==run)return;
      clear();
      status.textContent="Das Beispiel konnte nicht geöffnet werden. Versuche es mit „Zurücksetzen“ erneut.";
    }
    channel.port1.onmessage=({data})=>{
      if(active!==run)return;
      if(data?.type==="failed")return fail();
      if(data?.type==="controls")return list.focus();
      if(data?.type==="ready"){
        clearTimeout(run.timer);
        frame.inert=false;
        done.disabled=false;
        status.textContent=hint;
      }
    };
    frame.onload=()=>{
      frame.onload=null;
      if(active===run)frame.contentWindow.postMessage({type:"kt-start",value,reduce:true},"*",[channel.port2]);
    };
    run.timer=setTimeout(fail,45000);
    try {
      frame.srcdoc=toolkitPracticeSource(area,true);
      canvas.append(frame);
    }catch{fail();}
  }
  exit.onclick=()=>dialog.close();
  reset.onclick=load;
  list.onchange=load;
  dialog.addEventListener("keydown",event=>{
    if(event.key==="F6"){
      event.preventDefault();
      if(active && !active.frame.inert)active.frame.focus();else list.focus();
    }
  });
  const leave=()=>dialog.close();
  dialog.onclose=()=>{
    clear();
    document.removeEventListener("kulinna:account-change",leave);
    dialog.remove();
  };
  document.addEventListener("kulinna:account-change",leave);
  document.body.append(dialog);
  dialog.showModal();
  list.focus();
  load();
}

if(window===top && !toolkitIsWebsitePreview()){
  const entry=document.createElement("button");
  entry.type="button";
  entry.id="open-practice117";
  entry.dataset.uiIcon="graduation-cap";
  entry.textContent="Übungsmodus starten";
  entry.setAttribute("aria-haspopup","dialog");
  entry.onclick=()=>openPractice117();
  document.getElementById("toolkit-preferences-tour")?.after(entry);
  for(const id of ["overview-features-title","invoice-overview-features-title"]){
    const header=document.getElementById(id);
    if(!header)continue;
    const start=entry.cloneNode(true);
    start.removeAttribute("id");
    start.className="practice-entry117";
    start.textContent="Ausprobieren";
    start.onclick=()=>openPractice117(id.startsWith("invoice")?"invoice":document.body.dataset.overview);
    const row=document.createElement("div");
    row.className="practice-row117";
    header.before(row);
    row.append(header,start);
  }
}
