    // Keep visual shortcut groups together. The input already describes the keys.
    hint117.setAttribute("aria-hidden","true");
    hint117.replaceChildren();
    for(const [keys,action] of [["↑ ↓","Auswählen"],["Enter","Öffnen"],["Alt+1–9","Zum Treffer"],["Alt+←","Zurück"]]){
      const group=document.createElement("span"),key=document.createElement("kbd");
      key.textContent=keys;
      group.append(key," "+action);
      hint117.append(group);
    }
    help117.textContent="Pfeiltasten oder Alt und Ziffer wählen einen Treffer. Eingabe öffnet ihn. Bild auf und Bild ab blättern. F6 wechselt zur Fußzeile. Alt und Pfeil links führt zurück.";
    const reset=document.createElement("button");
    reset.type="button";
    reset.id="command-reset127";
    reset.textContent="Alle anzeigen";
    reset.addEventListener("click",()=>{
      restore89=null;
      a.value="";
      filter89.value="";
      a.focus({preventScroll:true});
      g();
    });
    l.after(reset);
