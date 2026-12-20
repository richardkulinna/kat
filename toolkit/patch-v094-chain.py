"""Portable, local references from Notes via Boards to Flow's input stage."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(f"{bundle.count(key)} matches: {key}")
        bundle=bundle.replace(key,replacement)
    edit('<button data-nt="board">↗ An Boards</button>', '''<button data-nt="board" title="Auswahl oder ganze Notiz als Karte mit Rückverweis">↗ Mit Boards verknüpfen</button>
        <button data-nt="copy94" title="Auswahl oder ganze Notiz ohne Rückverweis übernehmen">Als Karte kopieren</button>''')
    edit('action("board").disabled=!!toolkitHub70.notesDraft','action("copy94").disabled=action("board").disabled=!!toolkitHub70.notesDraft')
    edit('function transfer(tasks,completed){','function transfer(tasks,completed,copy94=false){')
    edit('toolkitHub70.open("boards",{noteId:current.id,title:label(current),text:current.text,tasks,completed});','''const selection=body.value.slice(body.selectionStart,body.selectionEnd);
    const text=!tasks&&selection.trim()?selection:current.text;
    toolkitHub70.open("boards",{copy94,noteId:copy94?"":current.id,title:label(current),text,tasks,completed});''')
    edit('action("board").onclick=()=>transfer();','''action("board").onclick=()=>transfer();
  action("copy94").onclick=()=>transfer(null,null,true);''')
    edit('function mount(host,request){','''toolkitHub70.flowCards94=async()=>{
    await writes;
    return (await Br("decks",key()))?.boards||[];
  };
  function mount(host,request){''')
    edit('start(typeof request==="string"?request:book.active);','start(request?.board94||(typeof request==="string"?request:book.active));')
    edit('if(request?.noteId&&request.tasks?.length){','''if(request?.board94){
        if(board.id===request.board94&&card(request.id)){choose(request.id);focusCard();edit()}
        else tell("Die verknüpfte Karte fehlt.");
      }else if(request?.copy94)add("",request);
      else if(request?.noteId&&request.tasks?.length){''')
    edit('note:note?.noteId||"",doc:"",','note:note?.noteId||"",copied94:!!note?.copy94,doc:"",')
    edit('c.note&&"↗ Notes · Kopie"','c.note?"↗ Notes":c.copied94&&"Kopie",c.flow94&&"↗ Flow"')
    edit('<button data-b="note">Zur Notiz</button>','')
    anchor='<label>Farbe<select data-b="color"></select></label>'
    edit(anchor,'''<button data-b="note">↗ Zur Notiz</button>
          <button data-b="toggleNote94"></button>
          <button data-b="step94"></button>
          <button data-b="copy94">Als Kopie an Flow</button>
          <button data-b="toggleFlow94"></button>
          <label>Farbe<select data-b="color"></select></label>''')
    edit('ui.note.hidden=!c.note;','''ui.note.hidden=!c.note;
      ui.toggleNote94.hidden=!(c.note||c.detachedNote94);
      ui.toggleNote94.textContent=c.note?"Notiz lösen":"Notiz wieder verknüpfen";
      ui.step94.textContent=c.flow94?"↗ Zum Flow-Schritt":"↗ Als Flow-Schritt verknüpfen";
      ui.toggleFlow94.hidden=!(c.flow94||c.detachedFlow94);
      ui.toggleFlow94.textContent=c.flow94?"Flow lösen":"Flow wieder verknüpfen";''')
    edit('ui.note.onclick=()=>toolkitHub70.open("notes",current().note);','''ui.note.onclick=()=>toolkitHub70.open("notes",current().note);
    function toggle94(key,lost){
      const c=current();
      remember();
      [c[key],c[lost]]=[c[lost]||null,c[key]||null];
      render();save();
    }
    ui.toggleNote94.onclick=()=>toggle94("note","detachedNote94");
    ui.toggleFlow94.onclick=()=>toggle94("flow94","detachedFlow94");
    ui.copy94.onclick=()=>toolkitHub70.open("flow",{copy94:true,text:current().body||current().title});
    ui.step94.onclick=async()=>{
      const c=current(),entry=board;
      if(!c.flow94){remember();c.flow94=true;c.detachedFlow94=false;render();save()}
      try{
        const boards=await toolkitHub70.flowCards94();
        if(closed||board!==entry||current()!==c)return;
        if(!boards.some(b=>b.id===entry.id&&b.cards.some(t=>t.id===c.id&&t.flow94)))throw Error();
        toolkitHub70.open("flow",{board94:entry.id,id:c.id,text:c.body||c.title});
      }catch{tell("Die Karte konnte nicht geladen werden. Bitte erneut speichern.")}
    };''')
    edit('toolkitHub70.register("flow",container=>{','toolkitHub70.register("flow",(container,source94)=>{')
    edit('<h3 class="flow-step"><span>2</span>Eingabe</h3>','''<h3 class="flow-step"><span>2</span>Eingabe</h3>
      <label hidden>Verknüpfte Eingabeschritte<select name="cards94"><option value="">Board-Karte auswählen …</option></select></label>
      <button hidden data-flow="back94">↗ Zur Karte</button>
      <p hidden class="origin94"></p>''')
    edit('  list();\n  return ()=>{version++;results=[];panel.remove()};','''  list();
  // Only the source reference lives on the board. No plugin receives it or
  // any permissions. Every run still requires explicit approval in Flow.
  const cards94=field("cards94"),origin94=get(".origin94");
  let active94;
  function step94(source){
    active94=source;
    field("source").value="paste";field("source").onchange();
    field("format").value="txt";
    field("text").value=source?.text||"";
    action("back94").hidden=!source?.board94;
    origin94.hidden=!source;
    origin94.textContent=source?.board94?"Karte lesen · Änderungen bleiben hier.":"Kopie ohne Verknüpfung";
  }
  if(source94?.copy94||source94?.board94)step94(source94);
  handler("back94",()=>toolkitHub70.open("boards",active94));
  const links94=[];
  toolkitHub70.flowCards94().then(boards=>{
    if(!panel.isConnected)return;
    for(const b of boards)for(const c of b.cards)if(c.flow94){
      const i=links94.push({board94:b.id,id:c.id,text:c.body||c.title});
      cards94.add(new Option((b.title||"Board")+" / "+(c.title||"Karte"),String(i)));
      if(active94?.board94===b.id&&active94.id===c.id)cards94.value=String(i);
    }
    cards94.parentElement.hidden=!links94.length;
  }).catch(()=>{status.textContent="Verknüpfte Karten konnten nicht geladen werden."});
  cards94.onchange=()=>{
    if(field("text").value&&field("text").value!==active94?.text&&!confirm("Aktuelle Eingabe ersetzen?")){
      cards94.selectedIndex=links94.findIndex(x=>x.board94===active94?.board94&&x.id===active94?.id)+1;
      return;
    }
    step94(links94[cards94.selectedIndex-1]);
  };
  function detach94(){
    active94=null;action("back94").hidden=origin94.hidden=true;cards94.selectedIndex=0;
  }
  field("source").addEventListener("change",detach94);
  action("sample").addEventListener("click",()=>{if(field("text").value!==active94?.text)detach94()});
  return ()=>{version++;results=[];panel.remove()};''')
    return header,bundle
