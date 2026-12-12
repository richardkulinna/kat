(() => {
  const lanes=["Offen","In Arbeit","Erledigt"];
  const colors=["Flieder","Himmel","Minze","Sonne","Rose"];
  const uuid=()=>crypto.randomUUID();
  const copy=value=>structuredClone(value);
  const empty=()=>({id:uuid(),title:"Neues Board",mode:"free",cards:[],ink:[]});
  const key=()=>"toolkit-boards-v1"+toolkitIsolationChannel();
  const clamp=(v,max)=>Math.max(8,Math.min(max,v));
  let writes=Promise.resolve();

  function mount(host,request){
    const root=document.createElement("section");
    root.className="boards70";
    root.setAttribute("aria-label","Boards");
    root.innerHTML=`
      <div class="b70-tools">
        <select aria-label="Board auswählen" data-b="list"></select>
        <button data-b="new">Neues Board</button>
        <input aria-label="Board umbenennen" data-b="name" maxlength="100">
        <select aria-label="Ansicht" data-b="view"><option value="free">Whiteboard</option><option value="map">Mindmap</option><option value="plan">Planung</option></select>
        <button data-b="add">+ Karte</button>
        <button data-b="branch">+ Zweig</button>
        <button data-b="pen" aria-pressed="false">Zeichnen</button>
        <button data-b="edit">Bearbeiten</button>
        <button data-b="undo" aria-label="Rückgängig" title="Rückgängig (Strg+Z)">↶</button>
        <button data-b="redo" aria-label="Wiederholen" title="Wiederholen (Strg+Umschalt+Z)">↷</button>
      </div>
      <div class="b70-main">
        <div class="b70-scroll" tabindex="0" role="region" aria-label="Arbeitsfläche" data-b="scroll"><div class="b70-plane" data-b="plane"></div></div>
        <aside data-b="editor" aria-label="Karte bearbeiten" hidden>
          <div class="b70-row"><strong>Karte bearbeiten</strong><button data-b="done">Fertig</button></div>
          <label>Titel<input data-b="title" maxlength="120"></label>
          <label>Inhalt<textarea data-b="body" rows="5" maxlength="50000"></textarea></label>
          <label>Farbe<select data-b="color"></select></label>
          <label>Status<select data-b="lane"></select></label>
          <label>Fällig am<input type="date" data-b="due"></label>
          <label>Übergeordnete Karte<select data-b="parent"></select></label>
          <label>Toolkit-Dokument<select data-b="doc"></select></label>
          <button data-b="open">Dokument öffnen</button>
          <button data-b="note">Zur Notiz</button>
          <button data-b="delete">Karte entfernen</button>
        </aside>
      </div>
      <div class="b70-foot"><span data-b="tip"></span><span class="b70-progress"></span><span data-b="status" role="status">Laden …</span></div>`;
    host.replaceChildren(root);
    const ui=Object.fromEntries(Array.from(root.querySelectorAll("[data-b]"),el=>[el.dataset.b,el]));
    const plane=ui.plane;
    let closed=false,book,board,picked,docs=[],drawing=false,gesture,editGroup;
    const past=[],future=[];
    const card=id=>board.cards.find(c=>c.id===id);
    const current=()=>card(picked);
    const tell=message=>{ui.status.textContent=message;};
    function options(field,pairs,value){
      field.replaceChildren(...pairs.map(([v,t])=>new Option(t,String(v))));
      field.value=String(value);
    }
    function controls(){
      ui.undo.disabled=!past.length;
      ui.redo.disabled=!future.length;
      ui.edit.disabled=!current();
      ui.branch.disabled=!current();
      ui.pen.hidden=board.mode!=="free";
      ui.pen.setAttribute("aria-pressed",String(drawing));
      plane.classList.toggle("b70-draw",drawing);
      ui.tip.textContent=drawing?"Auf der Fläche zeichnen. Escape beendet den Stift.":board.mode==="map"?
        "Karte auswählen und mit „+ Zweig“ verbinden.":board.mode==="plan"?
        "Karten ziehen oder mit den Pfeiltasten verschieben.":"Doppelklick zum Bearbeiten · Pfeiltasten zum Verschieben · N für neue Karte";
    }
    function save(){
      const entry=board;
      tell("Speichern …");
      const write=async()=>{
        // Read and merge in a single transaction, even without Web Locks.
        // Clone the current board only after all older writes have committed.
        // A queued keystroke therefore follows the new ID of a conflict copy.
        const db=await Kv();
        const local=copy(entry);
        let conflict;
        await new Promise((resolve,reject)=>{
          const tx=db.transaction("decks","readwrite");
          const store=tx.objectStore("decks");
          const request=store.get(key());
          tx.oncomplete=resolve;
          tx.onabort=tx.onerror=()=>reject(tx.error);
          request.onsuccess=()=>{
            const latest=request.result||{boards:[]};
            const index=latest.boards.findIndex(b=>b.id===local.id);
            if(index>=0&&latest.boards[index].revision!==local.revision){
              conflict=latest.boards[index];
              local.id=uuid();local.title+=" · Kopie";
            }
            local.revision=uuid();
            if(index<0||conflict)latest.boards.push(local);
            else latest.boards[index]=local;
            latest.active=local.id;
            store.put(latest,key());
          };
        });
        entry.revision=local.revision;
        if(conflict){
          entry.id=local.id;
          entry.title+=" · Kopie";
          book.boards.push(conflict);
          if(!closed){
            options(ui.list,book.boards.map(b=>[b.id,b.title||"Ohne Titel"]),board.id);
            if(entry===board){ui.name.value=entry.title;past.length=future.length=0;controls();}
          }
        }
        if(!closed)tell(conflict?"Gleichzeitige Änderung. Kopie gespeichert.":"Lokal gespeichert");
      };
      writes=writes.then(write).catch(()=>{
        if(!closed)tell("Speichern fehlgeschlagen. Board geöffnet lassen und erneut bearbeiten.");
      });
      controls();
    }
    function remember(group){
      if(!group||group!==editGroup){
        past.push(copy(board));
        if(past.length>50)past.shift();
      }
      editGroup=group;future.length=0;
    }
    function history(from,to){
      if(!from.length)return;
      editGroup=null;to.push(copy(board));Object.assign(board,from.pop(),{id:board.id,revision:board.revision});
      if(!current())picked=board.cards[0]?.id;
      render();save();focusCard();
    }
    function focusCard(){
      const node=plane.querySelector('[aria-pressed=true]');
      (node||ui.scroll).focus({preventScroll:true});
      node?.scrollIntoView({block:"nearest",inline:"nearest"});
    }
    function descendant(c,id){
      for(let p=c;p;p=card(p.parent))if(p.id===id)return true;
      return false;
    }
    function fields(){
      const c=current();
      if(!c){ui.editor.hidden=true;return;}
      if(ui.editor.hidden)return;
      for(const field of ["title","body","color","lane","due"])ui[field].value=c[field]??"";
      options(ui.parent,[["","Kein übergeordnetes Thema"],...board.cards.filter(x=>!descendant(x,c.id)).map(x=>[x.id,x.title||"Ohne Titel"])],c.parent);
      const files=docs.map(d=>[d.id,d.title]);
      if(c.doc&&!docs.some(d=>d.id===c.doc))files.push([c.doc,c.docTitle||"Dokument"]);
      options(ui.doc,[["","Ohne Verknüpfung"],...files],c.doc);
      ui.open.hidden=!c.doc;ui.note.hidden=!c.note;
    }
    function edit(){
      if(!current())return;
      drawing=false;controls();editGroup=null;
      ui.editor.hidden=false;fields();
      ui.title.focus();ui.title.select();
    }
    function choose(id){
      picked=id;editGroup=null;
      for(const node of plane.querySelectorAll("[data-card]"))node.setAttribute("aria-pressed",String(node.dataset.card===id));
      controls();fields();
    }
    function add(parent="",note=null,where=null){
      remember();
      const n=board.cards.length;
      const columns=Math.max(1,Math.floor((ui.scroll.clientWidth-26)/230));
      const c={id:uuid(),parent,title:note?.title?.slice(0,120)||"",body:note?.text?.slice(0,50000)||"",
        note:note?.noteId||"",doc:"",color:n%colors.length,lane:note?0:current()?.lane||0,due:"",
        x:where?.x??20+n%columns*230,y:where?.y??24+Math.floor(n/columns)*158};
      board.cards.push(c);picked=c.id;drawing=false;render();save();focusCard();
      if(!note)edit();
    }
    function layout(){
      const positions=new Map(),counts=[0,0,0];
      if(board.mode==="free")for(const c of board.cards)positions.set(c.id,c);
      if(board.mode==="plan")for(const c of board.cards)positions.set(c.id,{x:20+c.lane*250,y:66+counts[c.lane]++*155});
      if(board.mode==="map"){
        let row=0;
        function visit(c,level){
          const children=board.cards.filter(child=>child.parent===c.id);
          const ys=children.map(child=>visit(child,level+1));
          const y=ys.length?(ys[0]+ys.at(-1))/2:24+row++*168;
          positions.set(c.id,{x:20+level*280,y});
          return y;
        }
        board.cards.filter(c=>!c.parent).forEach(c=>visit(c,0));
      }
      return positions;
    }
    function svg(tag,attrs){
      const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
      for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
      return el;
    }
    function render(){
      options(ui.list,book.boards.map(b=>[b.id,b.title||"Ohne Titel"]),board.id);
      ui.name.value=board.title;ui.view.value=board.mode;
      controls();fields();paint();
    }
    function paint(){
      const map=layout();
      const completed=board.cards.filter(c=>c.lane===2).length;
      const progress=root.querySelector(".b70-progress");
      progress.textContent=completed+" von "+board.cards.length+" erledigt";
      progress.hidden=!board.cards.length;
      progress.style.setProperty("--done",(completed/Math.max(board.cards.length,1)*100)+"%");
      const layer=svg("svg",{"aria-hidden":"true",width:"100%",height:"100%"});
      plane.replaceChildren(layer);
      let width=board.mode==="free"?1800:board.mode==="plan"?760:270,height=board.mode==="free"?1200:280;
      if(board.mode==="plan")lanes.forEach((lane,i)=>{
        const title=document.createElement("strong");
        title.className="b70-lane";title.textContent=lane+" · "+board.cards.filter(c=>c.lane===i).length;
        title.dataset.lane=i;title.style.left=20+250*i+"px";plane.append(title);
      });
      if(board.mode==="free")for(const points of board.ink){
        layer.append(svg("polyline",{points}));
        for(const point of points.split(" ")){
          const [x,y]=point.split(",").map(Number);width=Math.max(width,x+30);height=Math.max(height,y+30);
        }
      }
      for(const c of board.cards){
        const {x,y}=map.get(c.id);
        width=Math.max(width,x+248);height=Math.max(height,y+172);
        if(c.parent&&board.mode!=="plan"){
          const p=map.get(c.parent);
          if(p)layer.append(svg("path",{d:"M"+(p.x+105)+" "+(p.y+64)+" C"+(p.x+275)+" "+(p.y+64)+" "+(x-60)+" "+(y+64)+" "+(x+105)+" "+(y+64)}));
        }
        const node=document.createElement("button");
        node.type="button";node.className="b70-card";node.dataset.card=c.id;
        node.dataset.color=c.color;
        node.style.left=x+"px";node.style.top=y+"px";
        node.setAttribute("aria-pressed",String(picked===c.id));
        const title=document.createElement("strong"),body=document.createElement("span"),info=document.createElement("small");
        title.textContent=c.title||"Ohne Titel";body.textContent=c.body.slice(0,340);
        info.textContent=[c.due&&new Date(c.due+"T00:00").toLocaleDateString("de-DE"),c.note&&"↗ Notes · Kopie",c.doc&&"↗ "+c.docTitle].filter(Boolean).join(" · ")||lanes[c.lane];
        node.append(title,body,info);plane.append(node);
      }
      if(!board.cards.length&&!board.ink.length){
        const welcome=document.createElement("p");welcome.className="b70-empty";
        const headline=document.createElement("strong"),hint=document.createElement("span");
        headline.textContent=board.mode==="map"?"Was ist dein Hauptthema?":board.mode==="plan"?"Was steht als Erstes an?":"Halte deine erste Idee fest";
        hint.textContent=board.mode==="map"?"Erstelle die erste Karte. Mit „+ Zweig“ ergänzt du Gedanken.":board.mode==="plan"?"Lege Aufgaben an und ziehe sie in die passende Spalte.":"Verschiebe Karten frei oder zeichne direkt auf der Fläche.";
        const create=document.createElement("button");
        create.type="button";create.dataset.toolkitNoIcon="";
        create.textContent="＋ Erste Karte anlegen";
        create.onpointerdown=e=>e.stopPropagation();
        create.onclick=e=>{e.stopPropagation();ui.add.click()};
        welcome.append(headline,hint,create);plane.append(welcome);
      }
      plane.style.width=width+"px";plane.style.height=height+"px";
    }
    function start(id){
      board=book.boards.find(b=>b.id===id)||book.boards[0];
      picked=board.cards[0]?.id;drawing=false;editGroup=null;gesture=null;
      past.length=future.length=0;ui.editor.hidden=true;ui.scroll.scrollTo(0,0);render();
    }
    ui.new.onclick=()=>{const b=empty();book.boards.push(b);start(b.id);save();ui.name.focus();ui.name.select();};
    ui.list.onchange=()=>{start(ui.list.value);save();};
    ui.name.oninput=()=>{
      remember("name");board.title=ui.name.value;
      ui.list.selectedOptions[0].textContent=board.title||"Ohne Titel";save();
    };
    ui.view.onchange=()=>{
      board.mode=ui.view.value;drawing=false;ui.scroll.scrollTo(0,0);render();save();
      plane.querySelector('[aria-pressed=true]')?.scrollIntoView({block:"nearest",inline:"nearest"});
    };
    ui.add.onclick=()=>add();
    ui.branch.onclick=()=>{if(current())add(picked);};
    ui.pen.onclick=()=>{drawing=!drawing;ui.editor.hidden=true;controls();};
    ui.edit.onclick=edit;
    ui.done.onclick=()=>{ui.editor.hidden=true;focusCard();};
    ui.open.onclick=()=>toolkitHub70.openDocument(current().doc);
    ui.note.onclick=()=>toolkitHub70.open("notes",current().note);
    ui.delete.onclick=()=>{
      if(!confirm("Karte vom Board entfernen? Verknüpfte Notizen und Dokumente bleiben erhalten."))return;
      remember();const old=current();
      board.cards=board.cards.filter(c=>c!==old);
      for(const c of board.cards)if(c.parent===old.id)c.parent=old.parent;
      picked=board.cards[0]?.id;ui.editor.hidden=true;render();save();focusCard();
    };
    ui.undo.onclick=()=>history(past,future);
    ui.redo.onclick=()=>history(future,past);
    options(ui.lane,lanes.map((t,i)=>[i,t]),0);
    options(ui.color,colors.map((t,i)=>[i,t]),0);
    for(const field of ["title","body","lane","color","due","parent","doc"]){
      ui[field].oninput=()=>{
        const c=current();if(!c)return;
        remember(["title","body"].includes(field)?field:null);
        c[field]=["lane","color"].includes(field)?Number(ui[field].value):ui[field].value;
        if(field==="doc"){c.docTitle=ui.doc.selectedOptions[0].textContent;ui.open.hidden=!c.doc;}
        paint();save();
      };
    }
    const point=e=>{
      const r=plane.getBoundingClientRect();
      return {x:Math.round((e.clientX-r.left)*plane.offsetWidth/r.width),y:Math.round((e.clientY-r.top)*plane.offsetHeight/r.height)};
    };
    plane.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||gesture)return;
      const node=e.target.closest("[data-card]"),p=point(e);
      if(drawing){
        const stroke=svg("polyline",{points:p.x+","+p.y});
        plane.querySelector("svg").append(stroke);
        gesture={stroke,p};
      }else if(node){
        choose(node.dataset.card);
        gesture={node,p,x:node.offsetLeft,y:node.offsetTop};
      }else return;
      gesture.id=e.pointerId;(gesture.node||plane).setPointerCapture(e.pointerId);
    };
    plane.onpointermove=e=>{
      const g=gesture;if(!g||e.pointerId!==g.id)return;
      const p=point(e),dx=p.x-g.p.x,dy=p.y-g.p.y;
      if(g.stroke){
        if(Math.hypot(dx,dy)<2)return;
        g.stroke.setAttribute("points",g.stroke.getAttribute("points")+" "+p.x+","+p.y);g.p=p;
      }else if(board.mode!=="map"&&(g.moved||Math.hypot(dx,dy)>4)){
        g.moved=true;
        g.node.style.left=clamp(g.x+dx,plane.offsetWidth-216)+"px";
        g.node.style.top=clamp(g.y+dy,plane.offsetHeight-136)+"px";
      }
    };
    plane.onpointercancel=()=>{gesture=null;paint();};
    plane.onpointerup=e=>{
      const g=gesture;if(!g||e.pointerId!==g.id)return;
      gesture=null;
      if(g.stroke){remember();board.ink.push(g.stroke.getAttribute("points"));paint();save();return;}
      if(!g.moved){g.node.focus({preventScroll:true});return;}
      remember();
      if(board.mode==="plan")current().lane=Math.max(0,Math.min(2,Math.round((g.node.offsetLeft-20)/250)));
      else{current().x=g.node.offsetLeft;current().y=g.node.offsetTop;}
      render();save();focusCard();
    };
    plane.ondblclick=e=>{
      if(drawing)return;
      if(current()&&e.target!==plane)edit();
      else if(board.mode==="free"&&e.target===plane)add("",null,point(e));
    };
    plane.onclick=e=>{
      const node=e.target.closest("[data-card]");
      if(node&&e.detail===0){choose(node.dataset.card);edit();}
    };
    root.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&(drawing||!ui.editor.hidden)){
        e.preventDefault();e.stopPropagation();drawing=false;controls();ui.done.click();return;
      }
      if(e.target.matches("input,textarea,select"))return;
      const node=e.target.closest("[data-card]");
      if(node)choose(node.dataset.card);
      const cmd=e.ctrlKey||e.metaKey;
      if(cmd&&e.key.toLowerCase()==="z")(e.shiftKey?ui.redo:ui.undo).click();
      else if(!cmd&&e.key.toLowerCase()==="n")add();
      else if(node&&e.key==="Delete")ui.delete.click();
      else if(node&&e.key==="Enter")edit();
      else if(node&&e.key.startsWith("Arrow")){
        const dx=Number(e.key==="ArrowRight")-Number(e.key==="ArrowLeft");
        const dy=Number(e.key==="ArrowDown")-Number(e.key==="ArrowUp");
        const c=current();
        if(board.mode==="map"){
          const next=dx<0?card(c.parent):dx>0?board.cards.find(i=>i.parent===c.id):board.cards[board.cards.indexOf(c)+dy];
          if(next)choose(next.id);
        }else{
          remember();
          if(board.mode==="plan"){
            c.lane=Math.max(0,Math.min(2,c.lane+dx));
            const list=board.cards.filter(i=>i.lane===c.lane),other=list[list.indexOf(c)+dy];
            if(dy&&other){
              const i=board.cards.indexOf(c),j=board.cards.indexOf(other);
              [board.cards[i],board.cards[j]]=[other,c];
            }
          }else{
            c.x=clamp(c.x+dx*(e.shiftKey?48:12),20000);
            c.y=clamp(c.y+dy*(e.shiftKey?48:12),20000);
          }
          render();save();
        }
        focusCard();
      }else return;
      e.stopPropagation();e.preventDefault();
    });
    root.inert=true;
    (async()=>{
      await writes;
      const stored=await Br("decks",key());
      if(closed)return;
      book=stored||{boards:[empty()]};
      start(typeof request==="string"?request:book.active);
      root.inert=false;tell(stored?"Lokal gespeichert":"");
      if(request?.noteId&&request.tasks?.length){
        const previous=board.cards.filter(c=>c.note===request.noteId);
        const cols=Math.max(1,Math.floor((ui.scroll.clientWidth-26)/230));
        const first=board.cards.length;
        let existing;
        for(const [index,text] of request.tasks.entries()){
          const match=previous.find(c=>c.task===text);
          if(match){existing??=match;continue;}
          const n=board.cards.length;
          if(n===first)remember();
          const item={id:uuid(),parent:"",title:text.slice(0,120),body:text.length>120?text:"",
            note:request.noteId,task:text,doc:"",color:n%colors.length,lane:request.completed?.[index]?2:0,due:"",
            x:20+n%cols*230,y:24+Math.floor(n/cols)*158};
          board.cards.push(item);previous.push(item);
        }
        board.mode="plan";picked=(board.cards[first]||existing).id;render();focusCard();
        if(board.cards[first])save();
        else tell("Diese Aufgaben stehen bereits auf dem Board.");
      }else if(request?.noteId){
        const existing=board.cards.find(c=>c.note===request.noteId&&c.title===request.title&&c.body===request.text);
        if(existing){choose(existing.id);focusCard();tell("Diese Notiz steht bereits auf dem Board.");}
        else add("",request);
      }
      toolkitHub70.documents().then(items=>{if(!closed){docs=items;fields();}}).catch(()=>tell("Dokumentliste nicht verfügbar."));
    })().catch(()=>tell("Boards konnten nicht geladen werden. Bitte erneut öffnen."));
    return ()=>{closed=true;};
  }
  toolkitHub70.register("boards",mount);
})();
