toolkitHub70.register("notes", (container, requested) => {
  const panel=document.createElement("div");
  panel.className="kt-notes70";
  panel.innerHTML=`
    <aside>
      <button class="nt-primary" data-nt="new">＋ Schnellnotiz</button>
      <label>Notizen durchsuchen<input type="search" placeholder="Titel, Text oder #Thema"></label>
      <div class="nt-tags"></div>
      <div class="nt-found"></div><div class="nt-list" aria-label="Wissensdatenbank"></div>
    </aside>
    <section>
      <div class="nt-tools">
        <button data-nt="undo" title="Rückgängig (Strg+Z)">↶ Rückgängig</button>
        <button data-nt="redo" title="Wiederholen (Strg+Y)">↷ Wiederholen</button>
        <button data-nt="board">↗ An Boards</button>
        <button data-nt="tasks" title="Eine Karte je markierter Zeile oder Textzeile">☑ Zeilen als Aufgaben</button>
        <button data-nt="delete">− Löschen</button>
      </div>
      <label>Titel<input name="title" maxlength="120" placeholder="Schnellnotiz"></label>
      <label class="nt-body">Notiz<textarea maxlength="50000" placeholder="Halte eine Idee fest. Mit #Thema ordnest du sie ein."></textarea></label>
      <div class="nt-metrics"></div><div class="nt-status" role="status"></div>
    </section>
    <aside>
      <h3>Querverweise</h3>
      <label>Notiz verknüpfen<select></select></label>
      <button data-nt="connect">＋ Verknüpfen</button>
      <div class="nt-links"></div>
      <h3>Wissensgraph</h3>
      <div class="nt-graph"></div>
    </aside>`;
  for(const control of panel.querySelectorAll("button"))control.dataset.toolkitNoIcon="";
  container.append(panel);
  const find=s=>panel.querySelector(s), action=name=>find('[data-nt="'+name+'"]');
  const search=find("[type=search]"), title=find("[name=title]"), body=find("textarea");
  const list=find(".nt-list"),tags=find(".nt-tags"),picker=find("select"),links=find(".nt-links");
  const graph=find(".nt-graph"),status=find(".nt-status");
  const key="kulinna-notes-v1";
  const label=n=>n.title.trim()||n.text.trim().split("\n")[0].slice(0,55)||"Schnellnotiz";
  const tokens=n=>(n.title+" "+n.text).match(/#[\p{L}\d_-]+/gu)||[];
  const byId=id=>notes.find(n=>n.id===id);
  const newNote=()=>({id:crypto.randomUUID(),title:"",text:"",links:[],time:Date.now()});
  const undo=[],redo=[];
  let notes=[],current,typing="",loaded=null,failure=false;
  function read(){
    loaded=localStorage.getItem(key);
    const rows=JSON.parse(loaded??"[]");
    if(!Array.isArray(rows)||!rows.every(n=>typeof n?.id==="string"&&typeof n.title==="string"&&typeof n.text==="string"&&Array.isArray(n.links)&&n.links.every(id=>typeof id==="string")))throw Error();
    notes=rows;
  }
  try{read()}catch{failure=true}
  const draft=toolkitHub70.notesDraft;
  if(draft){notes=draft.notes;loaded=draft.loaded}
  function persist(){
    try{
      if(failure||loaded!==localStorage.getItem(key))throw Error();
      const data=JSON.stringify(notes);
      localStorage.setItem(key,data);
      loaded=data;
      delete toolkitHub70.notesDraft;
      status.textContent="Lokal gespeichert";
      return true;
    }catch{toolkitHub70.notesDraft={notes,loaded};status.textContent="Nicht gespeichert. Prüfe den lokalen Speicher und andere geöffnete Fenster. Kopiere deine Änderungen vor dem Schließen."}
  }
  function button(parent,name,handler,aria){
    const b=document.createElement("button");
    b.dataset.toolkitNoIcon="";b.type="button";b.textContent=name;b.onclick=handler;
    if(aria)b.setAttribute("aria-label",aria);
    parent.append(b);return b;
  }
  function snapshot(){return {notes,id:current.id}}
  function change(rows,id,field=""){
    if(!field||field!==typing){
      undo.push(snapshot());if(undo.length>80)undo.shift();
    }
    typing=field;redo.length=0;notes=rows;current=byId(id)||notes[0]||newNote();
    persist();
    if(field){renderList();buttons();const node=graph.querySelector("[aria-current=true]");if(node){node.textContent=node.title=label(current);node.setAttribute("aria-label",node.title)}}else render();
  }
  function edit(changes,field){
    const updated={...current,...changes,time:Date.now()};
    change([updated,...notes.filter(n=>n!==current)],current.id,field);
  }
  function restore(from,to){
    if(!from.length)return;
    typing="";to.push(snapshot());
    const state=from.pop();notes=state.notes;current=byId(state.id)||newNote();
    persist();render();
  }
  function open(note){
    current=note;toolkitHub70.lastNote=note.id;typing="";render();body.focus();
  }
  function renderList(){
    const query=search.value.trim().toLocaleLowerCase();
    tags.replaceChildren();list.replaceChildren();
    const topics=new Set(notes.flatMap(tokens));
    for(const tag of Array.from(topics).slice(0,12)){
      const b=button(tags,tag,()=>{search.value=query===tag.toLocaleLowerCase()?"":tag;renderList();search.focus()});
      b.setAttribute("aria-pressed",String(query===tag.toLocaleLowerCase()));
    }
    for(const note of notes){
      if(query&&!(note.title+" "+note.text).toLocaleLowerCase().includes(query))continue;
      const b=button(list,label(note),()=>open(note));
      b.setAttribute("aria-current",String(note===current));
      const info=document.createElement("small");
      info.textContent=note.text.trim().slice(0,60)||"Leere Notiz";b.append(info);
    }
    const count=list.childElementCount;
    find(".nt-found").textContent=query?count+" von "+notes.length+" Notizen":count===1?"1 Notiz":count+" Notizen";
    if(!list.childElementCount)list.textContent=query?"Keine Treffer.":"Deine erste Notiz entsteht beim Schreiben.";
  }
  function buttons(){
    const words=(current.text.match(/\S+/gu)||[]).length;
    find(".nt-metrics").textContent=words?(words===1?"1 Wort":words+" Wörter")+" · "+current.text.length+" Zeichen · "+Math.ceil(words/200)+" Min. Lesezeit":"Mit #Thema findest du deine Notiz später wieder.";
    action("undo").disabled=!undo.length;action("redo").disabled=!redo.length;
    action("board").disabled=!!toolkitHub70.notesDraft||!(current.title.trim()||current.text.trim());
    action("tasks").disabled=!!toolkitHub70.notesDraft||!current.text.trim();
    action("delete").disabled=!byId(current.id);
  }
  function renderGraph(related){
    graph.replaceChildren();
    if(!related.length){
      graph.textContent="Verknüpfe zwei Notizen, um ihre Verbindung zu sehen.";
      return;
    }
    // One hop in either direction. The list above always exposes all neighbours.
    const visible=related.slice(0,8), ns="http://www.w3.org/2000/svg";
    const svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("aria-hidden","true");graph.append(svg);
    function node(note,x,y){
      const b=button(graph,label(note),()=>open(note),label(note));
      b.style.left=x+"%";b.style.top=y+"%";b.title=label(note);
      if(note===current)b.setAttribute("aria-current","true");
    }
    node(current,50,50);
    visible.forEach((note,i)=>{
      const angle=Math.PI*2*i/visible.length-Math.PI/2;
      const x=50+34*Math.cos(angle),y=50+40*Math.sin(angle);
      const line=document.createElementNS(ns,"line");
      for(const [k,v] of Object.entries({x1:50,y1:50,x2:x,y2:y}))line.setAttribute(k,v);
      svg.append(line);node(note,x,y);
    });
    if(related.length>8)graph.title="Ausschnitt mit acht direkten Verbindungen";
  }
  function render(){
    title.value=current.title;body.value=current.text;buttons();renderList();
    picker.replaceChildren();links.replaceChildren();
    const related=[];
    for(const note of notes){
      if(note===current)continue;
      const out=current.links.includes(note.id),incoming=note.links.includes(current.id);
      if(!out)picker.add(new Option(label(note),note.id));
      if(!out&&!incoming)continue;
      related.push(note);
      const row=document.createElement("div");links.append(row);
      button(row,(out&&incoming?"↔ ":out?"→ ":"← ")+label(note),()=>open(note));
      if(out)button(row,"×",()=>edit({links:current.links.filter(id=>id!==note.id)}),"Verweis entfernen · "+label(note));
    }
    action("connect").disabled=picker.disabled=!picker.options.length;
    if(picker.disabled)picker.add(new Option("Keine weiteren Notizen",""));
    renderGraph(related);
  }
  for(const [input,field] of [[title,"title"],[body,"text"]]){
    input.oninput=()=>edit({[field]:input.value},field);
    input.onblur=()=>{typing=""};
  }
  search.oninput=renderList;
  action("new").onclick=()=>{search.value="";open(newNote())};
  action("delete").onclick=()=>{
    const confirm=document.createElement("dialog");
    confirm.className="nt-confirm";
    confirm.setAttribute("aria-label","Notiz löschen");
    const text=document.createElement("p");
    text.textContent="„"+label(current)+"“ und alle zugehörigen Querverweise löschen?";
    confirm.append(text);panel.append(confirm);
    button(confirm,"Abbrechen",()=>confirm.close());
    button(confirm,"Notiz löschen",()=>{
      confirm.close();
      removeCurrent();
    });
    confirm.onclose=()=>confirm.remove();
    confirm.showModal();
  };
  function removeCurrent(){
    const rows=notes.filter(n=>n!==current).map(n=>n.links.includes(current.id)?{...n,links:n.links.filter(id=>id!==current.id)}:n);
    change(rows,rows[0]?.id);
  };
  action("connect").onclick=()=>edit({links:[...current.links,picker.value]});
  action("undo").onclick=()=>restore(undo,redo);
  action("redo").onclick=()=>restore(redo,undo);
  function transfer(tasks,completed){
    if(!persist()){buttons();return}
    toolkitHub70.open("boards",{noteId:current.id,title:label(current),text:current.text,tasks,completed});
  }
  action("board").onclick=()=>transfer();
  action("tasks").onclick=()=>{
    const selection=body.value.slice(body.selectionStart,body.selectionEnd);
    let source=selection||body.value;
    if(!selection&&!title.value.trim()&&/^[^\n]+\n\s*(?:[-*•]|\d+[.)])\s/.test(source)&&!/^\s*(?:[-*•]|\d+[.)])\s/.test(source))source=source.slice(source.indexOf("\n")+1);
    const tasks=[],completed=[];
    for(const line of source.split("\n")){
      const item=line.trim().replace(/^(?:[-*•]|\d+[.)])\s*/,"");
      const text=item.replace(/^\[[xX ]?\]\s*/,"").trim();
      if(!text)continue;
      tasks.push(text);
      completed.push(/^\[[xX]\]/.test(item));
    }
    if(tasks.length>50){status.textContent="Markiere höchstens 50 Aufgaben auf einmal.";return}
    if(tasks.length)transfer(tasks,completed);
  };
  panel.onkeydown=e=>{
    if(!(e.ctrlKey||e.metaKey)||e.isComposing||e.target===search)return;
    const k=e.key.toLowerCase();
    if(!["z","y","s"].includes(k))return;
    e.preventDefault();e.stopPropagation();
    if(k==="s"){persist();buttons()}else action(k==="y"||e.shiftKey?"redo":"undo").click();
  };
  current=byId(requested||toolkitHub70.lastNote)||notes[0]||newNote();
  render();
  status.textContent=draft?"Nicht gespeichert. Die letzte Änderung ist nur in diesem Fenster verfügbar.":failure?"Lokaler Speicher nicht lesbar.":requested&&!byId(requested)?"Die verknüpfte Notiz ist nicht mehr vorhanden.":"Notizen bleiben lokal auf diesem Gerät.";
  body.focus();
  let forced=false;
  return ()=>{
    if(!forced&&toolkitHub70.notesDraft&&!persist()){
      const exit=button(status,"Ohne Speichern schließen",()=>{forced=true;toolkitHub70.close()});
      exit.focus();
      return false;
    }
    toolkitHub70.lastNote=current.id;
    panel.remove();
  };
});
