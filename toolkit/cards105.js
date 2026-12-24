    // Read the live note by ID on comparison and again at commit, never by title.
    let savedNotes105,rows105;
    function notes105(){
      try{
        const raw=localStorage.getItem("kulinna-notes-v1")||"[]";
        if(savedNotes105===raw)return rows105;
        const rows=JSON.parse(raw);
        if(Array.isArray(rows)&&rows.every(n=>typeof n?.id==="string"&&typeof n.title==="string"&&typeof n.text==="string")){
          savedNotes105=raw;
          return rows105=rows;
        }
      }catch{}
      return null;
    }
    function label105(n){
      return n.title.trim()||n.text.trim().split("\n")[0].slice(0,55)||"Schnellnotiz";
    }
    function closeCompare105(){
      ui.changes105.hidden=true;
      ui.compare105.setAttribute("aria-expanded","false");
      ui.compare105.querySelector("span").textContent=ui.compare105.dataset.label||"Quelle vergleichen";
      ui.diff105.replaceChildren();
      ui.picker105.replaceChildren();
      ui.apply105.onclick=ui.picker105.onchange=null;
    }
    function source105(c){
      const linked=!!c.note;
      const missing=linked&&!notes105()?.some(n=>n.id===c.note);
      ui.note.hidden=!linked||missing;
      ui.origin105.hidden=!(missing||c.copied94||c.excerpt105&&linked||c.task&&linked);
      ui.origin105.textContent=missing?"Die Notiz fehlt. Deine Karte bleibt erhalten.":
        c.copied94?"Kopie aus Notes · unabhängig von der Notiz":c.task?"Aufgabe aus Notes":"Auszug aus Notes";
      ui.compare105.hidden=!linked;
      ui.compare105.dataset.label=missing?"Verweis reparieren":"Quelle vergleichen";
      closeCompare105();
    }
    function compare105(c){
      const rows=notes105();
      const linked=rows?.find(n=>n.id===c.note);
      ui.compare105.setAttribute("aria-expanded","true");
      ui.compare105.querySelector("span").textContent="Vergleich schließen";
      ui.changes105.hidden=false;
      ui.diff105.replaceChildren();
      ui.apply105.disabled=true;
      ui.apply105.querySelector("span").textContent=linked?"Auswahl übernehmen":"Neu verknüpfen";
      ui.picker105.parentElement.hidden=!!linked||!rows?.length;
      if(!rows?.length){
        ui.hint105.textContent=rows?"Erstelle in Notes eine neue Notiz, um diese Karte neu zu verknüpfen.":"Notizen sind derzeit nicht lesbar.";
        return;
      }
      if(!linked){
        options(ui.picker105,[["","Notiz wählen …"],...rows.map((n,i)=>[n.id,(i+1)+" · "+label105(n)])],"");
        ui.hint105.textContent="Wähle die neue Quelle. Ohne Auswahl einzelner Felder bleibt die Karte unverändert.";
        ui.picker105.onchange=()=>show(rows.find(n=>n.id===ui.picker105.value));
      }
      function show(n){
        ui.diff105.replaceChildren();
        ui.apply105.disabled=true;
        if(!n)return;
        const selections=new Map();
        const values={title:label105(n).slice(0,120),body:n.text.slice(0,50000)};
        const task=!!linked&&!!c.task;
        if(task){
          const lines=n.text.split("\n").map(line=>line.trim().replace(/^(?:[-*•]|\d+[.)])\s*/,"").replace(/^\[[xX ]?\]\s*/,"").trim()).filter(Boolean);
          const picker=document.createElement("select"),caption=document.createElement("label");
          caption.textContent="Aufgabe in Notes";
          caption.append(picker);ui.diff105.append(caption);
          const index=lines.indexOf(c.task);
          options(picker,[["","Zeile auswählen …"],...lines.map((s,i)=>[i,(i+1)+" · "+s.slice(0,90)])],index<0?"":index);
          picker.onchange=()=>{
            ui.diff105.replaceChildren(caption);
            selections.clear();
            ui.apply105.disabled=true;
            const line=lines[picker.selectedIndex-1];
            if(line)draw(line);
          };
          if(index<0){ui.hint105.textContent="Die ursprüngliche Zeile fehlt. Wähle die passende Aufgabe.";return}
          draw(lines[index]);
        }else draw();
        function draw(line){
          if(line){values.title=line.slice(0,120);values.body=line.length>120?line:""}
          const relink=!linked||line&&line!==c.task;
          function update(){
            ui.apply105.disabled=!relink&&![...selections.values()].some(input=>input.checked);
          }
          for(const [key,name] of [["title","Titel"],["body","Inhalt"]]){
            const label=document.createElement("label"),checkbox=document.createElement("input");
            checkbox.type="checkbox";checkbox.dataset.take105=key;checkbox.onchange=update;
            selections.set(key,checkbox);
            checkbox.disabled=c[key]===values[key];
            label.className="take105";
            label.append(checkbox,name+(checkbox.disabled?" · gleich":" übernehmen"));
            ui.diff105.append(label);
            for(const [side,value] of [["Karte",c[key]],["Notes",values[key]]]){
              if(checkbox.disabled&&side==="Notes")continue;
              const caption=document.createElement("small"),content=document.createElement("div");
              caption.textContent=side;
              content.textContent=value||"Leer";content.className="text105";content.tabIndex=0;
              const pair=document.createElement("div");
              pair.className="pair105";pair.append(caption,content);
              ui.diff105.append(pair);
            }
          }
          ui.hint105.textContent=(!linked?"Neue Quelle · ":line?"Aufgabe aus ":"Quelle · ")+label105(n)+
            (c.excerpt105?" – „Inhalt“ übernimmt die ganze Notiz.":"");
          ui.apply105.querySelector("span").textContent=relink?"Neu verknüpfen":"Auswahl übernehmen";
          update();
          ui.apply105.onclick=()=>{
            if(current()!==c||ui.apply105.disabled)return;
            const live=notes105()?.find(row=>row.id===n.id);
            if(!live||live.title!==n.title||live.text!==n.text){
              compare105(c);
              ui.hint105.textContent="Quelle geändert. Bitte prüfe die Auswahl erneut.";
              return;
            }
            remember();
            if(!linked){c.note=n.id;delete c.detachedNote94;delete c.task;delete c.excerpt105}
            if(line)c.task=line;
            for(const [key,input] of selections)if(input.checked){
              c[key]=values[key];
              if(key==="body")delete c.excerpt105;
            }
            render();save();ui.compare105.focus();
          };
        }
      }
      if(linked)show(linked);
    }
    ui.compare105.onclick=()=>{
      if(ui.changes105.hidden)compare105(current());
      else closeCompare105();
    };
    ui.note.onclick=()=>{
      const c=current();
      if(notes105()?.some(n=>n.id===c.note))toolkitHub70.open("notes",c.note);
      else{source105(c);compare105(c)}
    };
