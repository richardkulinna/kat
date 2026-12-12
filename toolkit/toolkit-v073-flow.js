// Flow plugins are data. Only the finite operation set below is interpreted.
toolkitHub70.register("flow",container=>{
  const names={trim:"Zeilenränder säubern",empty:"Leere Zeilen entfernen",unique:"Doppelte Zeilen entfernen",sort:"Zeilen alphabetisch sortieren",replace:"Text ersetzen",smart:"Smart Export"};
  const labels={input:"Nur gewählte Eingaben lesen und lokal verarbeiten",download:"Ergebnis als neue Datei herunterladen"};
  const templates=[
    {name:"Liste bereinigen",steps:[{op:"trim"},{op:"empty"},{op:"unique"}]},
    {name:"Smart Export",steps:[{op:"smart"}]},
    {name:"Ersetzen und sortieren",steps:[{op:"replace",find:"Entwurf",value:"Freigabe"},{op:"sort"}]}
  ].map(item=>({version:1,...item,permissions:["input","download"]}));
  const key="kulinna-flow-recipes-v1";
  const fail=text=>{throw new Error(text)};
  function validate(manifest){
    const exact=(obj,fields)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===fields.length&&fields.every(k=>Object.hasOwn(obj,k));
    if(!exact(manifest,["version","name","steps","permissions"])||manifest.version!==1)fail("Erwartet wird ein Flow-Plugin der Version 1 mit Name, Schritten und Rechten.");
    const {name,steps,permissions}=manifest;
    if(typeof name!=="string"||!name.trim()||name.length>80||/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(name))fail("Nutze einen Namen mit 1 bis 80 Zeichen.");
    if(!Array.isArray(permissions)||!permissions.includes("input")||new Set(permissions).size!==permissions.length||permissions.some(p=>typeof p!=="string"||!Object.hasOwn(labels,p)))fail("Nur input und optional download sind als Rechte erlaubt.");
    if(!Array.isArray(steps)||!steps.length||steps.length>12)fail("Erlaubt sind 1 bis 12 Schritte.");
    for(const step of steps){
      if(typeof step?.op!=="string"||!Object.hasOwn(names,step.op))fail("Unbekannter Schritt. Ausführbarer Code ist nicht erlaubt.");
      const replacement=step.op==="replace";
      if(!exact(step,replacement?["op","find","value"]:["op"]))fail("Unbekannte oder fehlende Schrittparameter.");
      if(replacement&&(!step.find||typeof step.find!=="string"||typeof step.value!=="string"||step.find.length>256||step.value.length>256))fail("Gib einen Suchtext und einen Ersatz mit höchstens 256 Zeichen ein.");
      if(step.op==="smart"&&steps.length!==1)fail("Smart Export verwendet die unveränderte Eingabe und steht allein.");
    }
    return {version:1,name:name.trim(),steps:structuredClone(steps),permissions:[...permissions]};
  }
  function csv(rows){
    return "\uFEFF"+Hqe.default.unparse(rows,{delimiter:";",newline:"\r\n",escapeFormulae:true});
  }
  function smart(text,ext){
    if(ext==="kdata"){
      // Read only literal cells. Do not load embedded assets, execute formulas or resolve other sheets.
      const source=JSON.parse(text);
      const book=MD(JSON.stringify({version:source.version,format:source.format,cells:source.cells}));
      return ["csv",Yfe(book.cells,(r,c)=>book.cells.get(tr(r,c))??"")];
    }
    if(ext==="csv"){
      if((text.match(/[,;\t|\n]/g)||[]).length>200000)fail("Die CSV-Datei enthält zu viele Felder.");
      const [head,...rows]=F3(text);
      if(!head?.length||head.some(key=>!key.trim())||new Set(head).size!==head.length)fail("CSV benötigt eindeutige Spaltennamen.");
      if(rows.length>20000||rows.some(row=>row.length!==head.length)||head.length*rows.length>100000||head.join("").length*rows.length>2000000)fail("Prüfe die Spaltenzahl und Größe der CSV-Tabelle.");
      return ["json",JSON.stringify(rows.map(row=>Object.fromEntries(head.map((k,i)=>[k,row[i]]))),null,2)];
    }
    if(ext==="json"){
      const rows=JSON.parse(text);
      if(!Array.isArray(rows)||!rows.length||rows.length>20000||rows.some(r=>!r||typeof r!=="object"||Array.isArray(r)||Object.values(r).some(v=>v!==null&&typeof v==="object")))fail("JSON benötigt eine Liste aus flachen Objekten.");
      const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
      if(!keys.length||keys.length*rows.length>100000)fail("JSON benötigt 1 bis 100.000 Tabellenfelder.");
      return ["csv",csv([keys,...rows.map(row=>keys.map(k=>Object.hasOwn(row,k)?row[k]:""))])];
    }
    return ["txt",text];
  }
  function run(input,ext,steps){
    let text=input.replace(/^\uFEFF/,""),suffix="txt";
    for(const step of steps){
      if(text.length>2000000)fail("Zwischenergebnis zu groß.");
      if(step.op==="smart")[suffix,text]=smart(text,ext);
      else if(step.op==="replace"){
        let size=text.length;
        if(step.value.length>step.find.length){
          for(let i=text.indexOf(step.find);i!==-1;i=text.indexOf(step.find,i+step.find.length)){
            size+=step.value.length-step.find.length;
            if(size>2000000)fail("Die Ersetzung würde das Größenlimit überschreiten.");
          }
        }
        text=text.replaceAll(step.find,()=>step.value);
      }else{
        const lines=text.split(/\r\n?|\n/);
        if(lines.length>50000)fail("Höchstens 50.000 Zeilen je Eingabe.");
        if(step.op==="trim")text=lines.map(line=>line.trim()).join("\n");
        if(step.op==="empty")text=lines.filter(line=>line.trim()).join("\n");
        if(step.op==="unique")text=[...new Set(lines)].join("\n");
        if(step.op==="sort")text=lines.sort(new Intl.Collator("de",{numeric:true}).compare).join("\n");
      }
    }
    return {suffix,text};
  }
  const panel=document.createElement("div");
  panel.className="kt-flow73";
  panel.innerHTML=`
    <aside>
      <h3 class="flow-step"><span>1</span>Ablauf</h3>
      <label>Vorlage oder eigener Ablauf<select name="recipe"></select></label>
      <ol></ol>
      <div class="flow-params" hidden><label>Suchtext<input name="find" maxlength="256"></label><label>Ersetzen durch<input name="value" maxlength="256"></label></div>
      <details>
        <summary>Skript und Plugin bearbeiten</summary>
        <p>Lokales JSON, Version 1. Erlaubt sind trim, empty, unique, sort, replace mit find und value oder smart allein. Nur input und optional download sind möglich.</p>
        <label>Plugin laden<input type="file" name="plugin" accept=".json"></label>
        <label>Flow-Skript<textarea name="script" rows="10" spellcheck="false"></textarea></label>
        <button data-flow="check">✓ Skript prüfen</button>
        <button data-flow="manifest">↓ Plugin als JSON</button>
      </details>
      <label>Als eigenen Ablauf speichern<input name="name" maxlength="80"></label>
      <button data-flow="save">＋ Lokal speichern</button>
      <button data-flow="remove" hidden>− Ablauf löschen</button>
      <small>Gespeichert werden Schritte und Parameter. Eingabedateien, Ergebnisse und Freigaben bleiben außerhalb des Rezepts.</small>
    </aside>
    <section>
      <h3 class="flow-step"><span>2</span>Eingabe</h3>
      <label>Quelle<select name="source"><option value="paste">Text einfügen</option><option value="files">Dateistapel</option></select></label>
      <label>Format<select name="format"><option value="txt">Text</option><option value="csv">CSV</option><option value="json">JSON</option></select></label>
      <label>Text<textarea rows="7" name="text" placeholder="Zeile für Zeile einfügen"></textarea></label>
      <label hidden>Lokale Dateien<input name="files" type="file" multiple accept=".txt,.md,.csv,.json,.kdata"></label>
      <button data-flow="sample">↳ Beispiel einsetzen</button>
      <p class="flow-info"></p>
      <h3>Freigabe für diesen Lauf</h3>
      <p>Die Verarbeitung läuft lokal und kostenlos. Es werden keine Daten versendet und keine Originale geändert. Änderungen setzen die Freigabe zurück.</p>
      <label class="flow-grant"><input type="checkbox" name="read">Nur diese Eingabe lesen und verarbeiten</label>
      <button class="flow-main" data-flow="preview" disabled>Vorschau erstellen →</button>
    </section>
    <section>
      <h3 class="flow-step"><span>3</span>Ergebnis</h3>
      <div class="flow-status" role="status"></div>
      <div class="flow-empty"><strong>Vom Beispiel zur eigenen Datei</strong><p>Wähle einen Ablauf und setze das Beispiel ein. Gib die Vorschau frei und prüfe das Ergebnis hier, bevor du eigene Daten verwendest.</p></div>
      <div class="flow-result" hidden>
        <label>Ergebnisdatei<select name="result"></select></label>
        <small class="flow-count"></small>
        <label>Vorschau<textarea name="output" rows="11" readonly></textarea></label>
        <div class="flow-download">
          <label class="flow-grant"><input type="checkbox" name="write">Geprüftes Ergebnis herunterladen</label>
          <button class="flow-main" data-flow="export" disabled>↓ Smart Export</button>
        </div>
      </div>
    </section>`;
  container.append(panel);
  const get=selector=>panel.querySelector(selector);
  const field=name=>get('[name="'+name+'"]'),action=name=>get('[data-flow="'+name+'"]');
  for(const node of panel.querySelectorAll("button")){node.type="button";node.dataset.toolkitNoIcon=""}
  const choice=field("recipe"),raw=field("script"),status=get(".flow-status");
  let active,results=[],version=0,stored=null,saved=[],available=true;
  try{
    stored=localStorage.getItem(key);
    const list=JSON.parse(stored||"[]");
    if(!Array.isArray(list))fail("Speicherfehler");
    saved=list.map(validate);
  }catch{available=false;action("save").disabled=true}
  function reset(){
    version++;results=[];field("read").checked=field("write").checked=false;
    field("output").value="";field("result").replaceChildren();
    get(".flow-result").hidden=true;get(".flow-empty").hidden=false;panel.dataset.stage="input";
    action("preview").disabled=action("export").disabled=true;
    status.textContent=available?"Gib die Eingabe für eine lokale Vorschau frei.":"Eigener Speicher nicht verfügbar. Vorlagen bleiben nutzbar.";
  }
  function show(manifest){
    reset();active=validate(manifest);
    raw.value=JSON.stringify(active,null,2);field("name").value=active.name;
    const steps=get("ol");steps.replaceChildren();
    for(const step of active.steps){
      const item=document.createElement("li");
      item.textContent=names[step.op]+(step.op==="replace"?" · "+JSON.stringify(step.find)+" → "+JSON.stringify(step.value):"");steps.append(item);
    }
    const replace=active.steps.filter(step=>step.op==="replace");
    get(".flow-params").hidden=replace.length!==1;
    if(replace.length===1){field("find").value=replace[0].find;field("value").value=replace[0].value}
    const smart=active.steps[0].op==="smart";
    get(".flow-info").textContent=(smart?"CSV mit Kopfzeile → JSON, JSON-Objektlisten oder Data → CSV, TXT und MD → TXT. Data-Formeln bleiben Text.":"Textzeilen → TXT. Für Tabellen wähle Smart Export.")+" Bis zu 25 Dateien, zusammen 4 MB, je 1 MB.";
    const download=active.permissions.includes("download");
    get(".flow-download").hidden=!download;
    field("read").disabled=false;
    action("save").disabled=!available;
    action("manifest").disabled=false;
    action("remove").hidden=Number(choice.value)<templates.length;
    status.textContent=download?"Lokale Verarbeitung → Vorschau → optionaler Download.":"Dieses Plugin erlaubt nur die lokale Vorschau.";
  }
  function list(index=0){
    choice.replaceChildren();
    [...templates,...saved].forEach((item,i)=>choice.add(new Option((i>=templates.length?"Eigener Ablauf · ":"")+item.name,i)));
    choice.value=index;show([...templates,...saved][index]);
  }
  function invalid(){
    reset();active=null;get("ol").replaceChildren();get(".flow-params").hidden=true;
    field("read").disabled=action("manifest").disabled=action("save").disabled=true;
    action("remove").hidden=true;
    status.textContent="Prüfe das geänderte Skript zuerst.";
  }
  function parse(){
    invalid();
    if(raw.value.length>16384)fail("Maximal 16.384 Zeichen je Skript.");
    choice.selectedIndex=-1;
    show(JSON.parse(raw.value));
  }
  function save(listNext,index){
    if(!available||localStorage.getItem(key)!==stored)fail("Abläufe wurden geändert. Öffne Flow erneut.");
    const next=JSON.stringify(listNext);
    localStorage.setItem(key,next);stored=next;saved=listNext;list(index);
  }
  function handler(button,fn){
    action(button).onclick=async()=>{try{await fn()}catch(error){status.textContent=error.message}};
  }
  choice.onchange=()=>show([...templates,...saved][choice.value]);
  raw.oninput=invalid;
  handler("check",parse);
  field("plugin").onchange=async()=>{
    invalid();
    const file=field("plugin").files[0],ticket=version;
    if(!file)return;
    try{
      if(file.size>32768)fail("Plugin darf höchstens 32 KB groß sein.");
      const source=await file.text();
      if(ticket!==version)return;
      raw.value=source;parse();
    }catch(error){status.textContent=error.message}
  };
  handler("manifest",()=>ri(JSON.stringify(validate(active),null,2),"Flow-Plugin","json","application/json"));
  handler("save",()=>{
    const item=validate({...active,name:field("name").value});
    if(saved.some(r=>r.name===item.name))fail("Wähle einen neuen Namen.");
    save([...saved,item],templates.length+saved.length);
    status.textContent="Eigener Ablauf lokal gespeichert.";
  });
  handler("remove",()=>{
    const index=Number(choice.value)-templates.length;
    if(index>=0&&window.confirm("Ablauf „"+saved[index].name+"“ endgültig löschen?"))save(saved.filter((_,i)=>i!==index),0);
  });
  for(const name of ["find","value"])field(name).oninput=()=>{
    reset();
    const item=active.steps.find(s=>s.op==="replace");
    item[name]=field(name).value;raw.value=JSON.stringify(active,null,2);
    get("ol").children[active.steps.indexOf(item)].textContent=names.replace+" · "+JSON.stringify(item.find)+" → "+JSON.stringify(item.value);
  };
  field("source").onchange=()=>{
    reset();
    const files=field("source").value==="files";
    for(const name of ["format","text"])field(name).parentElement.hidden=files;
    action("sample").hidden=files;field("files").parentElement.hidden=!files;
  };
  for(const name of ["text","format","files"])field(name).oninput=reset;
  handler("sample",()=>{
    if(field("text").value&&!window.confirm("Eingabe durch das Beispiel ersetzen?"))return;
    reset();
    const smart=active?.steps[0].op==="smart";
    field("format").value=smart?"csv":"txt";
    field("text").value=smart?"Projekt;Stunden\nEntwurf;4\nDruck;2":"  Entwurf  \n\nDruck\nEntwurf\n";
  });
  field("read").onchange=()=>{
    const approved=field("read").checked;
    reset();field("read").checked=approved;
    action("preview").disabled=!approved;
    if(approved)status.textContent="Freigabe erteilt. Starte jetzt die Vorschau.";
  };
  field("write").onchange=()=>{action("export").disabled=!field("write").checked};
  function result(){
    const row=results[field("result").selectedIndex];
    field("output").value=row.text;
    get(".flow-count").textContent=row.bytes+" Bytes · "+row.text.split("\n").length+" Zeilen";
  }
  field("result").onchange=result;
  handler("preview",async()=>{
    if(!field("read").checked||!active)return;
    const manifest=validate(active),ticket=++version;
    action("preview").disabled=true;
    try{
      const pasted=field("source").value==="paste";
      const files=pasted?[new File([field("text").value],"Eingabe."+field("format").value)]:Array.from(field("files").files);
      if(!files.length||files.length>25||files.reduce((sum,file)=>sum+file.size,0)>4000000)fail("Wähle 1 bis 25 Eingaben mit höchstens 4 MB insgesamt.");
      const next=[];
      let size=0;
      for(const [index,file] of files.entries()){
        if(ticket!==version)return;
        status.textContent="Prüfe "+file.name;
        const ext=file.name.split(".").pop().toLowerCase();
        if(!["txt","md","csv","json","kdata"].includes(ext))fail("Nicht unterstütztes Format · "+file.name);
        if(!file.size||file.size>1000000)fail(file.name+" ist leer oder größer als 1 MB.");
        if(!["txt","md"].includes(ext)&&manifest.steps[0].op!=="smart")fail("Für Tabellen und JSON nutze Smart Export.");
        const data=await file.arrayBuffer();
        if(ticket!==version)return;
        const text=new TextDecoder("utf-8",{fatal:true}).decode(data);
        const row=run(text,ext,manifest.steps);
        row.bytes=new TextEncoder().encode(row.text).length;
        if((size+=row.bytes)>8000000)fail("Die Ergebnisse überschreiten 8 MB.");
        const stem=file.name.replace(/\.[^.]+$/,"").replace(/[^\p{L}\p{N} _-]/gu,"_").slice(0,90);
        row.name=String(index+1).padStart(2,"0")+"-"+stem+"-Flow."+row.suffix;
        next.push(row);
      }
      results=next;
      const picker=field("result");
      picker.replaceChildren();
      results.forEach((row,i)=>picker.add(new Option(row.name,i)));
      result();
      get(".flow-result").hidden=false;get(".flow-empty").hidden=true;panel.dataset.stage="result";
      status.textContent=results.length+" Ergebnisse · "+size+" Bytes · lokal verarbeitet";
      action("export").textContent=results.length===1?"↓ Datei herunterladen":"↓ "+results.length+" Dateien als ZIP";
      field("read").checked=false;
      if(matchMedia("(max-width:850px)").matches)status.scrollIntoView({block:"start"});
    }catch(error){
      if(ticket!==version)return;
      const location=status.textContent;
      reset();status.textContent=(location.startsWith("Prüfe ") ? location+" · ":"")+error.message;
      if(matchMedia("(max-width:850px)").matches)status.scrollIntoView({block:"start"});
    }
  });
  handler("export",()=>{
    if(!active?.permissions.includes("download")||!field("write").checked||!results.length)return;
    const row=results[0];
    if(results.length===1)Jf(new Blob([row.text],{type:({txt:"text/plain",csv:"text/csv",json:"application/json"})[row.suffix]+";charset=utf-8"}),row.name);
    else{
      const zip=Object.fromEntries(results.map(r=>[r.name,new TextEncoder().encode(r.text)]));
      ri(ap(zip,{level:0}),"Flow-Ergebnisse","zip","application/zip");
    }
    status.textContent="Download angefordert. Die Originale bleiben unverändert.";
    field("write").checked=false;action("export").disabled=true;
  });
  list();
  return ()=>{version++;results=[];panel.remove()};
});
