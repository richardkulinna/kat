;(() => {
  const uuid=()=>crypto.randomUUID();
  const valid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s);
  const fp=c=>c.id.match(/.{8}/g).join(" ");
  const fail=text=>{throw Error(text)};
  const open=()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open("kt-team74-projects",1);
    req.onupgradeneeded=()=>{for(const name of ["projects","catalogue"])req.result.createObjectStore(name,{keyPath:"id"})};
    req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
  });
  async function access(id,write){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(["projects","catalogue"],write?"readwrite":"readonly"),store=tx.objectStore("projects"),catalogue=tx.objectStore("catalogue");
      let stale=false;
      const read=write?catalogue.get(id):id?store.get(id):catalogue.getAll();
      read.onsuccess=()=>{
        if(!write)return;
        if((read.result?.revision||0)!==write.revision){stale=true;tx.abort();return}
        const {versions,seen,...summary}=write;
        catalogue.put({...summary,revision:write.revision+1,grants:write.grants.map(({id,card,role})=>({id,card,role}))});
        store.put({...write,revision:write.revision+1});
      };
      tx.oncomplete=()=>{db.close();resolve(read.result)};
      tx.onabort=()=>{db.close();reject(Error(stale?"Das Projekt wurde in einem anderen Fenster geändert. Sichere deinen Text und öffne das Projekt erneut.":"Lokaler Speicher nicht verfügbar. Die letzte Version bleibt erhalten."))};
    });
  }
  const time=t=>new Date(t).toLocaleString("de-DE");
  const owner=p=>p.role==="owner";
  const role=r=>({owner:"Eigentümer",edit:"Bearbeiten",read:"Lesen"})[r];
  const version=(text,files,author)=>({id:uuid(),time:Date.now(),author,text,files});
  const project=(id,title,card,r)=>({id,title,owner:card,role:r,revision:0,versions:[],grants:[],seen:[],seq:0});
  function checked(v,author){
    if(!v||!valid(v.id)||typeof v.text!=="string"||v.text.length>100000||!teamValidFiles74(v.files))fail("Text oder Anlagen sind ungültig. Erlaubt sind 100.000 Zeichen und zehn Dateien mit zusammen 2 MiB.");
    return {...version(v.text,v.files,author),id:v.id};
  }
  function same(a,b){
    return a.text===b.text&&a.files.length===b.files.length&&a.files.every((f,i)=>f.name===b.files[i].name&&f.data===b.files[i].data);
  }
  toolkitHub70.register("team",async(host,route)=>{
    const root=document.createElement("div");root.className="team74";host.append(root);
    const add=(parent,tag,text="",cls="")=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el};
    const nav=add(root,"nav"),msg=add(root,"div","","t74-msg"),body=add(root,"section","","t74-body");
    msg.setAttribute("role","status");
    let me,projects=[],p,dirty=false,busy=false,pending=false;
    const say=text=>{msg.textContent=text};
    const refresh=async()=>{
      projects=(await access()).sort((a,b)=>b.modified-a.modified);
      try{
        localStorage.setItem("kt-team74-status",JSON.stringify({
          device:me.id,projects:projects.length,updated:Date.now(),
          grants:projects.flatMap(i=>i.grants.map(g=>({id:g.id,device:g.card.id,role:g.role,project:i.id})))
        }));
      }catch{}
    };
    const loading=()=>!!root.querySelector('.team-files74[aria-busy="true"]');
    function protect(e){
      if(dirty||pending||busy||loading()){e.preventDefault();e.returnValue=true}
    }
    window.addEventListener("beforeunload",protect);
    async function run(fn){
      if(loading()){say("Warte, bis die Dateien gelesen sind.");return false}
      if(busy)return false;
      busy=true;root.inert=true;say("");
      try{await fn()}catch(e){say(e.message||"Bitte prüfe die Datei. Das Projekt wurde nicht geändert.");return false}
      finally{busy=false;root.inert=false}
    }
    const button=(parent,title,fn,main=false)=>{
      const b=add(parent,"button",title,main?"t74-main":"");
      b.onclick=()=>run(fn);return b;
    };
    const field=(parent,title,type="input")=>{
      const label=add(parent,"label",title);return add(label,type);
    };
    const row=parent=>add(parent,"div","","t74-row");
    function screen(title){
      pending=false;body.replaceChildren();body.scrollTop=root.scrollTop=0;add(body,"h3",title);
    }
    const discard=()=>!(dirty||pending)||confirm("Ungesicherte Änderungen oder den noch offenen Vergleich verwerfen?");
    const reset=()=>{if(!discard())return false;dirty=pending=false;return true};
    async function commit(next,notice){
      next.modified=Date.now();
      await access(next.id,next);
      next.revision++;p=next;dirty=pending=false;
      await refresh();edit();say(notice);
    }
    function offer(name,data){
      const url=URL.createObjectURL(new Blob([data],{type:"application/octet-stream"}));
      const link=document.createElement("a");link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
    function picker(parent,title,ext,fn){
      const input=field(parent,title);input.type="file";input.accept=ext;input.disabled=false;
      input.onchange=()=>{
        const file=input.files[0];input.value="";
        if(file)run(async()=>{
          if(file.size>(ext===".ktcard"?8192:6000000))fail("Die Datei ist zu groß.");
          await fn(await file.text());
        });
      };
    }
    const fingerprint=(parent,card)=>{
      add(parent,"code",fp(card));
      add(parent,"p","Vergleiche alle acht Gruppen über einen zweiten Kanal, etwa am Telefon. Bei einer Abweichung brich ab.");
    };
    function verify(parent,card,title,fn){
      fingerprint(parent,card);
      const label=add(parent,"label","Alle acht Gruppen stimmen überein.","t74-check");
      const check=add(label,"input");check.type="checkbox";
      const go=button(parent,title,()=>{if(check.checked)return fn()},true);
      go.disabled=true;check.onchange=()=>go.disabled=!check.checked;
    }
    function home(){
      screen("Gemeinsame Projekte");p=null;dirty=false;
      add(body,"p","Arbeite offline. Nur eine verschlüsselte Datei überträgt deinen Stand. Die lokalen Originale und Schlüssel bleiben in diesem Profil. Sichere wichtige Inhalte separat, bevor du Browserdaten löschst.");
      const controls=row(body);
      button(controls,"Projekt erstellen",create,true);button(controls,"Projekt beitreten",join);
      for(const item of projects){
        const line=row(body);button(line,item.title,async()=>{p=await access(item.id);edit()});
        add(line,"small",role(item.role)+" · "+time(item.modified)+(item.outgoing?" · Rückgabe offen":""));
      }
      add(body,"h4","Dieses Gerät");fingerprint(body,me);
      button(body,"Gerätekarte speichern",saveCard);
    }
    function saveCard(){
      offer("Geraet-"+me.id.slice(0,8)+".ktcard",JSON.stringify(me));
      say("Gib der Projektleitung nur die Gerätekarte. Sie enthält öffentliche Schlüssel und gewährt noch keinen Zugriff.");
    }
    function create(){
      screen("Neues Projekt");
      const title=field(body,"Projektname");title.maxLength=80;title.oninput=()=>{dirty=!!title.value};
      button(body,"Lokal anlegen",async()=>{
        const name=title.value.trim();
        if(!name||projects.some(i=>i.title.toLowerCase()===name.toLowerCase()))fail("Wähle einen freien Projektnamen.");
        const next=project(uuid(),name,me,"owner");
        next.versions.push(version("",[],"Ich"));await commit(next,"Lokal angelegt. Noch keine Freigaben.");
      },true);
    }
    function join(){
      screen("Projekt beitreten");
      add(body,"p","1. Gib deine öffentliche Gerätekarte an die Projektleitung. Sie gewährt allein keinen Zugriff.");
      button(body,"Gerätekarte speichern",saveCard);fingerprint(body,me);
      add(body,"p","2. Warte auf die verschlüsselte Datei. Prüfe dann den Fingerabdruck der Projektleitung.");
      picker(body,"Projektdatei öffnen",".ktteam",receive);
    }
    function edit(){
      const current=p.versions[0],editable=p.role!=="read";
      screen(p.title);dirty=false;
      add(body,"small",role(p.role)+" · Letzte Sicherung "+time(p.modified)+(p.outgoing?" · Lokale Änderungen noch nicht bestätigt":""));
      const tabs=row(body);
      const guard=fn=>(...args)=>{if(dirty)fail("Speichere zuerst eine Version.");return fn(...args)};
      button(tabs,"Verlauf ("+p.versions.length+")",guard(()=>compare()));
      if(owner(p))button(tabs,"Freigaben",guard(sharing));
      else add(body,"p","Projektleitung · "+fp(p.owner));
      const text=field(body,"Projekttext","textarea");text.maxLength=100000;text.value=current.text;text.readOnly=!editable;
      const files=add(body,"div");
      let items=current.files;
      const change=()=>{dirty=true;say("Lokal geändert · Noch nicht gesichert")};
      text.oninput=change;
      teamFiles74(files,items,editable?next=>{items=next;change()}:null);
      if(editable)button(body,"Version speichern",async()=>{

        const v=checked(version(text.value,items,"Ich"),"Ich");
        if(same(current,v)){dirty=false;say("Keine Änderungen.");return}
        await commit({...p,versions:[v,...p.versions],outgoing:!owner(p)},"Auf diesem Gerät gesichert. Noch nicht weitergegeben.");
      },true);
      add(body,"h4","Manueller Abgleich");
      if(!owner(p)&&editable)button(body,"Änderungen zurückgeben",guard(()=>send(null)));
      picker(body,owner(p)?"Rückgaben prüfen":"Aktualisierung öffnen",".ktteam",guard(receiveForProject));
      async function receiveForProject(data){return receive(data,p.id)}
    }
    function sharing(){
      screen("Freigaben · "+p.title);button(body,"Zum Projekt",edit);
      add(body,"p","Nur du kannst Stände weitergeben und Rückgaben übernehmen. Ein Widerruf sperrt neue Rückgaben und Exporte für dieses Gerät. Bereits verteilte Kopien bleiben lesbar.");
      for(const grant of p.grants){
        const box=add(body,"article");
        add(box,"b",role(grant.role)+(grant.last?" · Datei erstellt "+time(grant.last):" · Noch nicht weitergegeben"));
        add(box,"code",fp(grant.card));
        const actions=row(box);
        button(actions,"Stand weitergeben",()=>send(grant),true);
        button(actions,"Widerrufen",async()=>{
          if(!confirm("Keine weiteren Rückgaben von diesem Gerät annehmen? Bereits erhaltene Dateien bleiben lesbar."))return;
          await commit({...p,grants:p.grants.filter(g=>g.id!==grant.id)},"Freigabe auf diesem Gerät widerrufen.");sharing();
        });
      }
      add(body,"h4","Gerät hinzufügen");
      add(body,"p","Die andere Person wählt Team → Projekt beitreten → Gerätekarte speichern. Öffne ihre Karte hier.");
      const box=add(body,"div");
      picker(body,"Gerätekarte öffnen",".ktcard",async data=>{
        box.replaceChildren();
        const card=await sync74.verifyCard(JSON.parse(data));
        if(card.id===me.id||p.grants.some(g=>g.card.id===card.id))fail("Dieses Gerät ist bereits im Projekt.");
        body.append(box);
        const choice=field(box,"Recht","select");
        choice.add(new Option("Lesen","read"));choice.add(new Option("Bearbeiten und zurückgeben","edit"));
        verify(box,card,"Freigabe anlegen",async()=>{
          const grant={id:uuid(),card,role:choice.value};
          await commit({...p,grants:[grant,...p.grants]},"Freigabe angelegt. Wähle „Stand weitergeben“ und übermittle die Datei.");sharing();
        });
      });
    }
    async function send(grant){
      const current=p.versions[0];
      if(owner(p)&&p.owner.id!==me.id)fail("Der ursprüngliche Geräteschlüssel fehlt. Keine Weitergabe möglich.");
      if(!grant&&!p.outgoing)fail("Noch keine Änderungen zurückzugeben.");
      if(!confirm("Verschlüsselte Datei erstellen? Nur der aktuelle Text ("+current.text.length+" Zeichen) und "+current.files.length+" Anlagen werden übernommen. Kein automatischer Versand."))return;
      const seq=p.seq+1;
      const payload={id:p.id,grant:grant?.id||p.grant,kind:grant?"share":"return",seq,version:current,
        ...(grant?{role:grant.role,title:p.title}:{base:p.base})};
      const data=await sync74.pack(grant?.card||p.owner,payload);
      const next={...p,seq,grants:p.grants.map(g=>g.id===grant?.id?{...g,last:Date.now(),bases:[...(g.bases||[]),current.id]}:g)};
      await commit(next,"Datei erstellt. Gib sie über den vereinbarten Weg weiter. Der Empfang ist noch nicht bestätigt.");
      if(grant)sharing();
      offer("Team-"+p.id.slice(0,8)+"-"+seq+".ktteam",data);
    }
    async function receive(data,expected){
      const {sender,payload:q}=await sync74.unpack(data);
      if(!valid(q.id)||!valid(q.grant)||!Number.isSafeInteger(q.seq)||q.seq<1||expected&&expected!==q.id)fail("Diese Datei gehört nicht zu diesem Projekt.");
      const existing=await access(q.id);
      const v=checked(q.version,"Gerät "+sender.id.slice(0,8));
      if(q.kind==="return"){
        const g=existing?.grants.find(g=>g.id===q.grant&&g.card.id===sender.id);
        if(!g||!owner(existing)||g.role!=="edit"||!g.bases?.includes(q.base))fail("Diese Rückgabe hat keine gültige Bearbeitungsfreigabe.");
        if(q.seq<=(g.received||0)||existing.seen.includes(v.id))fail("Rückgabe veraltet oder bereits übernommen.");
        const next={...existing,grants:existing.grants.map(i=>i.id===g.id?{...i,received:q.seq}:i),seen:[...existing.seen,v.id]};
        p=existing;compare(v,next,q.base!==p.versions[0].id);return;
      }
      if(q.kind!=="share"||!["read","edit"].includes(q.role)||typeof q.title!=="string"||!q.title.trim()||q.title.length>80)fail("Ungültige Einladung.");
      if(existing&&(owner(existing)||existing.owner.id!==sender.id))fail("Die Projektleitung stimmt nicht überein.");
      if(existing&&q.seq<=existing.received)fail("Dieser Stand ist bereits geprüft oder veraltet.");
      const base=existing||project(q.id,q.title,sender,q.role);
      const next={...base,grant:q.grant,role:q.role,received:q.seq,base:v.id,outgoing:false};
      if(existing&&existing.outgoing&&!same(existing.versions[0],v)&&q.role==="edit"){
        p=existing;compare(v,next,true);return;
      }
      screen(existing?"Neuer Stand":"Einladung prüfen");pending=true;
      add(body,"p",q.title+" · "+role(q.role)+" · "+v.text.length+" Zeichen · "+v.files.length+" Anlagen");
      add(body,"pre",v.text.slice(0,400));
      for(const f of v.files)add(body,"div",f.name);
      const accept=()=>commit({...next,versions:[v,...base.versions]},"Stand lokal übernommen. Frühere Versionen findest du im Verlauf.");
      if(existing){
        if(existing.outgoing)add(body,"p","Deine vorherige Fassung bleibt im Verlauf. Bei Leserechten ist keine Rückgabe mehr möglich.");
        button(body,"Stand übernehmen",accept,true);
      }else verify(body,sender,"Projekt annehmen",accept);
      button(body,"Abbrechen",()=>{if(existing){p=existing;edit()}else home()});
    }
    function compare(incoming=null,next,conflict){
      screen(incoming?(conflict?"Parallele Änderungen":"Rückgabe prüfen"):"Versionsverlauf");
      pending=!!incoming;
      button(body,"Zum Projekt",()=>{if(reset())edit()});
      if(incoming)add(body,"p","Prüfe Text und Anlagen. Nach dem Zusammenführen bleiben beide Fassungen lokal im Verlauf.");
      const local=p.versions[0];
      history74(add(body,"div"),{
        versions:p.versions,current:local,incoming,readonly:p.role==="read"&&!incoming,
        onRestore:v=>run(()=>commit({...p,versions:[version(v.text,v.files,"Wiederhergestellt"),...p.versions],outgoing:!owner(p)},"Als neue Version wiederhergestellt.")),
        onResolve:choice=>run(async()=>{
          const merged=checked(version(choice.text,choice.files,"Zusammengeführt"),"Zusammengeführt");
          await commit({...next,versions:[merged,incoming,...p.versions],outgoing:!owner(next)&&!same(merged,incoming)},"Beide Fassungen wurden gesichert.");
        })
      });
    }
    button(nav,"Projekte",async()=>{if(reset()){await refresh();home()}});
    await run(async()=>{
      me=await sync74.identity();await refresh();
      p=projects.some(i=>i.id===route)?await access(route):null;
      if(p){if(owner(p))sharing();else edit()}else home();
    });
    return ()=>{
      if(loading()){say("Warte, bis die Dateien gelesen sind.");return false}
      if(busy||!discard())return false;
      window.removeEventListener("beforeunload",protect);return true;
    };
  });
})();
