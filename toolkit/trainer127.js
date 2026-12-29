  const directions={
    documents:["Wähle eine Beispieldatei aus.","Öffne ihre Vorschau und prüfe den Inhalt."],
    writer:["Markiere „Feldnotizen“.","Wähle „Fett“ oder drücke Strg + B.","Nimm die Fettschrift mit Strg + Z zurück."],
    slides:["Öffne die zweite Folie.","Ändere auf Folie 2 den Titel „Licht und Tiefe“."],
    data:["Wähle die Zelle B3 mit dem Wert 60.","Gib in B3 den Wert 85 ein und drücke die Eingabetaste.","Prüfe, ob die Summe in B4 jetzt 125 beträgt."],
    design:["Wähle „JAZZ AM KAI“ auf dem Plakat aus.","Ziehe „JAZZ AM KAI“ an eine andere Stelle."],
    motion:["Starte die Vorschau.","Halte die Vorschau an einer passenden Stelle an."],
    pdf:["Vergrößere die Seite.","Markiere „Freigabe erteilt“ unter der Überschrift."],
    text:["Suche „Hallo Welt“ im HTML.","Ändere die Überschrift und prüfe die Live-Vorschau."],
    references:["Öffne „HTML Living Standard“.","Ergänze bei dieser Quelle eine Notiz."],
    invoice:["Suche „Konzeption“ in den Positionen.","Ändere die Menge und prüfe die neue Rechnungssumme."],
    boards:["Suche „Licht testen“ im Board.","Ziehe „Licht testen“ in die nächste Spalte."],
    notes:["Öffne „Aufbau am Samstag“.","Ergänze in der Liste einen Termin für 12 Uhr."],
    flow:["Suche die doppelten Einträge in der Materialliste.","Gib die Vorschau für die Liste frei und prüfe, ob alle Einträge nur einmal vorkommen."]
  };
  const dialog=document.createElement("dialog");
  dialog.id="practice117";
  dialog.setAttribute("aria-labelledby","practice117-title");
  dialog.innerHTML=`
    <header>
      <h2 id="practice117-title">Übungsmodus</h2>
      <select aria-label="Beispiel wählen"></select>
      <button type="button" data-reset title="Beispiel neu laden und beim ersten Schritt beginnen">Neu starten</button>
      <label><input type="checkbox"> Geübt</label>
      <button type="button" data-only127 aria-pressed="false" title="Nur den nächsten Arbeitsschritt anzeigen">Einzelschritt</button>
      <button type="button" data-exit>Beenden</button>
    </header>
    <div class="guide127">
      <button type="button" data-back127 aria-label="Vorheriger Schritt" title="Vorheriger Schritt"></button>
      <p role="status" aria-atomic="true"></p>
      <button type="button" data-next127>Weiter</button>
    </div>
    <section></section>
    <div class="foot127"><small></small><button type="button" data-erase127>Fortschritt löschen</button></div>`;
  const find=s=>dialog.querySelector(s),list=find("select"), reset=find("[data-reset]"),
    done=find("input"),exit=find("[data-exit]"),only=find("[data-only127]"),
    canvas=find("section"),status=find("[role=status]"),prev=find("[data-back127]"),
    next=find("[data-next127]"),erase=find("[data-erase127]");
  for(const [button,icon] of [[reset,"refresh-cw"],[exit,"x"],[prev,"chevron-left"]])
    button.prepend(document.createRange().createContextualFragment(_t(icon)));
  const key="kulinna.practice117."+toolkitDocumentVersionScope();
  const practiceAreas=Object.keys(tasks);
  function read127(){
    let prefs;
    try{prefs=JSON.parse(localStorage.getItem(key))}catch{}
    const done=practiceAreas.filter(area=>Array.isArray(prefs?.done)&&prefs.done.includes(area));
    const steps=Object.fromEntries(practiceAreas.map(area=>{
      const n=prefs?.steps127?.[area];
      return [area,Number.isInteger(n)&&n>=0&&n<directions[area].length?n:0];
    }));
    return {last:prefs?.last,done,steps,one:prefs?.one127===true};
  }
  const prefs=read127(),steps=prefs.steps,completed=new Set(prefs.done);
  let single=prefs.one;
  for(const area of practiceAreas)list.add(new Option(tasks[area][0],area));
  list.value=[requested,prefs.last,document.body.dataset.overview,_u,"writer"].find(area=>practiceAreas.includes(area));
  function progress(){
    const area=list.value;
    for(const option of list.options)option.textContent=tasks[option.value][0]+(completed.has(option.value)?" · geübt":"");
    done.checked=completed.has(area);
    only.setAttribute("aria-pressed",String(single));
    const note=find("small");
    try {
      localStorage.setItem(key,JSON.stringify({last:area,done:[...completed],steps127:steps,one127:single}));
      note.textContent="Mit F6 zur Übung und zurück. Nur Fortschritt und Ansicht bleiben lokal gespeichert.";
    }catch{
      note.textContent="Mit F6 zur Übung und zurück. Beim Schließen geht der Fortschritt verloren.";
    }
  }
  function busy127(){done.disabled=prev.disabled=next.disabled=true}
  function show127(){
    progress();
    if(!active?.ready)return;
    const area=list.value,at=steps[area],hints=directions[area],last=at===hints.length-1;
    done.disabled=false;prev.disabled=!at;next.disabled=last&&done.checked;
    next.textContent=last?(done.checked?"Geübt":"Fertig"):"Weiter";
    status.replaceChildren();
    const count=document.createElement("strong");
    count.textContent="Schritt "+(at+1)+" von "+hints.length;
    status.append(count);
    hints.forEach((text,i)=>{
      if(single&&i!==at)return;
      const hint=document.createElement("span");
      if(i===at)hint.setAttribute("aria-current","step");
      hint.textContent=text;status.append(" ",hint);
    });
  }
  done.onchange=()=>{
    if(done.checked)completed.add(list.value);else completed.delete(list.value);
    show127();
  };
  only.onclick=()=>{single=!single;show127()};
  prev.onclick=()=>{
    if(steps[list.value]>0)steps[list.value]--;
    show127();if(prev.disabled)next.focus();
  };
  next.onclick=()=>{
    if(steps[list.value]+1<directions[list.value].length)steps[list.value]++;
    else completed.add(list.value);
    show127();if(next.disabled)done.focus();
  };
  erase.onclick=()=>{
    if(!confirm("Den Übungsfortschritt für alle Apps in diesem Profil löschen und das aktuelle Beispiel neu starten?"))return;
    completed.clear();
    for(const area of practiceAreas)steps[area]=0;
    load();
  };
