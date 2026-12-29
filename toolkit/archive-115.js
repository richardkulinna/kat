// The dialog owns one operation at a time. Viewing an archive never mounts
// its files as live documents, and never invokes the full-profile importer.
function browseArchive115(event){
  const opener=event.currentTarget,dialog=document.createElement("dialog");
  dialog.id="archive115";
  dialog.setAttribute("aria-labelledby","archive-title115");
  dialog.innerHTML=`
    <header>
      <h2 id="archive-title115">Sicherung durchsuchen</h2>
      <button data-close aria-label="Schließen"></button>
    </header>
    <p>Schreibgeschützte Ansicht. Kopien landen in Documents auf der obersten Ebene. Bestehende Dateien und Einstellungen bleiben erhalten.</p>
    <div data-open>
      <input type="file" accept=".ktransfer,.zip" hidden>
      <button data-pick>Datei auswählen</button>
      <span data-name>Direkttransfer (.ktransfer) oder vollständige Appdaten-ZIP</span>
    </div>
    <p data-links hidden></p>
    <div data-browse hidden>
      <section>
        <h3>Ordner auswählen</h3>
        <p>Unterordner sind automatisch enthalten.</p>
        <div data-folders></div>
      </section>
      <section>
        <h3 data-current>Dateien</h3>
        <p data-folder-info></p>
        <div data-files></div>
      </section>
    </div>
    <section data-review hidden>
      <strong data-summary></strong>
      <span data-available></span>
      <div data-conflicts hidden>
        <label>Bei gleichen Namen
          <select data-strategy>
            <option value="rename">Kopien umbenennen</option>
            <option value="skip">Betroffene Dateien und Ordner überspringen</option>
          </select>
        </label>
        <details><summary></summary><ol></ol></details>
      </div>
    </section>
    <progress hidden aria-label="Fortschritt"></progress>
    <footer>
      <span role="status" aria-live="polite"></span>
      <button data-abort hidden>Abbrechen</button>
      <button data-copy hidden>Als Kopie wiederherstellen</button>
      <button data-done hidden>Fertig</button>
    </footer>`;
  const get=selector=>dialog.querySelector(selector);
  const control=name=>get("[data-"+name+"]");
  const file=get("input[type=file]"),progress=get("progress"),notice=get("[role=status]");
  const browser=control("browse"),folders=control("folders"),files=control("files");
  const summary=control("review"),choice=control("strategy"),submit=control("copy");
  const stop=control("abort"),pick=control("pick");
  const say=text=>{if(notice.textContent!==text)notice.textContent=text};
  const text=(tag,content)=>{const node=document.createElement(tag);node.textContent=content;return node};
  const amount=count=>count.toLocaleString("de-DE")+(count===1?" Datei":" Dateien");
  const rows=new Map(),children=new Map(),grouped=new Map(),selected=new Set();
  let active,archive,plan,current,completed=false;

  function abort(){
    if(!active)return;
    stop.disabled=true;
    active.controller.abort();
    say("Vorgang wird abgebrochen …");
  }
  function close(){
    if(active)abort();
    else dialog.close();
  }
  control("close").onclick=control("done").onclick=close;
  dialog.addEventListener("cancel",e=>{e.preventDefault();close()});
  dialog.addEventListener("keydown",event=>event.stopPropagation());
  dialog.addEventListener("close",()=>{
    if(active)abort();
    dialog.remove();opener.focus({preventScroll:true});
  },{once:true});
  for(const [name,icon] of [["close","x"],["pick","folder-open"],["copy","copy"],["done","check"],["abort","x"]])
    control(name).prepend(kv(icon));
  stop.onclick=abort;

  function review(){
    submit.hidden=summary.hidden=!plan||completed;
    if(!plan||completed)return;
    const skip=choice.value==="skip";
    const count=plan.count-(skip?plan.skippedCount||0:0);
    const folderCount=plan.folderCount-(skip?plan.skippedFolderCount||0:0);
    const size=plan.size-(skip?plan.skippedSize||0:0);
    const tooBig=Number.isFinite(plan.available)&&size>plan.available;
    const empty=!count&&!folderCount;
    control("summary").textContent=folderCount+" Ordner · "+amount(count)+" · "+docs75Size(size)+" benötigt";
    control("available").textContent=Number.isFinite(plan.available)?
      "Geschätzt verfügbar: "+docs75Size(plan.available):"Freier Speicherplatz unbekannt.";
    control("conflicts").hidden=!plan.conflicts.length;
    submit.disabled=!!active||empty||tooBig;
    say(tooBig?"Der verfügbare Speicherplatz reicht nicht aus.":
      empty?"Die gesamte Auswahl würde übersprungen.":skip&&plan.conflicts.length?"Gleichnamige Ordner werden samt Inhalt übersprungen.":"");
  }
  choice.onchange=review;

  async function perform(kind,label,run,finish){
    if(active||completed)return;
    const job=active={controller:new AbortController()};
    const {signal}=job.controller;
    let last=-Infinity;
    function report(done,total,phase){
      if(active!==job||signal.aborted)return;
      const now=performance.now();
      if(done!==total&&now-last<90)return;
      last=now;
      if(total>0&&Number.isFinite(done)){
        progress.max=total;progress.value=done;
        say((phase||label)+" · "+Math.round(100*done/total)+" %");
      }else{
        progress.removeAttribute("value");say(phase||label);
      }
    }
    pick.disabled=submit.disabled=choice.disabled=true;
    browser.inert=true;stop.hidden=stop.disabled=false;
    progress.removeAttribute("value");progress.hidden=false;
    say(label);
    stop.focus({preventScroll:true});
    try{
      const data=await run({signal,progress:report});
      if(!dialog.open)return;
      if(kind!=="copy")signal.throwIfAborted();
      active=null;finish(data);
    }catch(error){
      if(!dialog.open)return;
      active=null;
      if(kind==="copy")review();
      say(signal.aborted||error?.name==="AbortError"?"Abgebrochen. Die Ablage bleibt unverändert.":
        error?.message||"Die Sicherung konnte nicht verarbeitet werden.");
    }finally{
      if(active===job)active=null;
      progress.hidden=stop.hidden=true;
      pick.disabled=choice.disabled=browser.inert=false;
      if(completed)control("done").focus();
      else if(kind==="open") (folders.querySelector("button")||pick).focus({preventScroll:true});
      else if(kind==="plan")rows.get(current)?.check.focus({preventScroll:true});
      else if(!submit.disabled)submit.focus({preventScroll:true});
    }
  }

  function planSelection(){
    plan=null;review();
    choice.value="rename";
    get("details").open=false;
    if(!selected.size){say("Wähle mindestens einen Ordner aus.");return}
    perform("plan","Platzbedarf wird ermittelt …",opts=>archive115.plan(archive,[...selected],opts),result=>{
      plan=result;
      const issues=result.conflicts;
      get("summary").textContent=issues.length===1?"1 Namenskonflikt":issues.length+" Namenskonflikte";
      const list=get("ol");list.replaceChildren();
      for(const conflict of issues)list.append(text("li",conflict.from+" → "+conflict.to));
      review();
    });
  }
  function inspect(id){
    const row=rows.get(id);
    rows.get(current)?.button.removeAttribute("aria-current");
    current=id;row.button.setAttribute("aria-current","true");
    const docs=grouped.get(id)||[],sub=children.get(id)||[];
    control("current").textContent=row.data.name;
    control("folder-info").textContent=amount(docs.length)+" · "+sub.length+" Unterordner";
    files.replaceChildren();files.scrollTop=0;
    if(!docs.length&&!sub.length)files.append(text("p","Dieser Ordner ist leer."));
    for(const child of sub){
      const button=text("button",child.name);
      button.prepend(kv("folder"));
      button.onclick=()=>{
        inspect(child.id);
        rows.get(child.id).button.focus();
      };
      files.append(button);
    }
    let position=0;
    function more(){
      const stop=Math.min(position+50,docs.length);
      const group=document.createDocumentFragment();
      for(;position<stop;position++){
        const doc=docs[position],item=document.createElement("div");
        item.append(text("span",doc.name),text("small",docs75Size(doc.size)));
        group.append(item);
      }
      if(position<docs.length){
        const button=text("button","Weitere Dateien anzeigen");
        button.onclick=()=>{button.remove();more()};
        group.append(button);
      }
      files.append(group);
    }
    more();
  }
  function buildFolderList(){
    const roots=[],seen=new Set(),fragment=document.createDocumentFragment();
    for(const node of archive.folders)rows.set(node.id,{data:node});
    for(const doc of archive.docs){
      if(!grouped.has(doc.folderId))grouped.set(doc.folderId,[]);
      grouped.get(doc.folderId).push(doc);
    }
    for(const node of archive.folders){
      if(!rows.has(node.parentId)||node.parentId===node.id){roots.push(node);continue}
      if(!children.has(node.parentId))children.set(node.parentId,[]);
      children.get(node.parentId).push(node);
    }
    const queue=roots.map(node=>[node,0]).reverse();
    while(queue.length){
      const [node,depth]=queue.pop();
      if(seen.has(node.id))continue;
      seen.add(node.id);
      const row=rows.get(node.id),line=document.createElement("div");
      line.style.setProperty("--depth",Math.min(depth,6));
      const check=row.check=document.createElement("input"),button=row.button=text("button",node.name);
      check.type="checkbox";check.dataset.folder115=node.id;
      check.setAttribute("aria-label",node.name+" einschließlich Unterordner auswählen");
      button.title=node.name;button.onclick=()=>inspect(node.id);
      check.onchange=()=>{
        inspect(node.id);
        if(check.checked)selected.add(node.id);else selected.delete(node.id);
        const stack=[...(children.get(node.id)||[])];
        while(stack.length){
          const child=stack.pop();
          selected.delete(child.id);
          const input=rows.get(child.id).check;
          input.checked=input.disabled=check.checked;
          for(const next of children.get(child.id)||[])stack.push(next);
        }
        planSelection();
      };
      line.append(check,button);fragment.append(line);
      for(const child of [...(children.get(node.id)||[])].reverse())queue.push([child,depth+1]);
    }
    if(seen.size!==rows.size)throw Error("Die Ordnerstruktur der Sicherung ist ungültig.");
    folders.replaceChildren(fragment);folders.scrollTop=0;
    if(roots.length)inspect(roots[0].id);
    browser.hidden=!roots.length;
    say(roots.length?"Wähle Ordner für die Wiederherstellung aus.":"Keine wiederherstellbaren Ordner oder Dateien gefunden.");
  }
  function open(input){
    if(active||completed||!input)return;
    archive=plan=current=null;
    rows.clear();children.clear();grouped.clear();selected.clear();
    folders.replaceChildren();files.replaceChildren();get("ol").replaceChildren();
    control("links").hidden=browser.hidden=true;review();
    control("name").textContent=input.name+" · "+docs75Size(input.size);
    perform("open","Sicherung wird geprüft …",opts=>archive115.open(input,opts),result=>{
      archive=result;
      control("name").textContent=input.name+" · "+amount(result.count)+" · "+docs75Size(result.size);
      control("links").hidden=!result.unavailable;
      if(result.unavailable)control("links").textContent=
        "Projektverweise ohne enthaltene Datei: "+result.unavailable+". Diese Verweise werden nicht kopiert.";
      buildFolderList();
    });
  }
  file.onchange=()=>{const input=file.files[0];file.value="";open(input)};
  pick.onclick=()=>file.click();
  dialog.addEventListener("dragover",event=>{event.preventDefault();event.stopPropagation()});
  dialog.addEventListener("drop",event=>{
    event.preventDefault();event.stopPropagation();
    if(event.dataTransfer.files.length===1)open(event.dataTransfer.files[0]);
    else if(!active&&!completed)say("Wähle eine einzelne Toolkit-Sicherung aus.");
  });
  submit.onclick=()=>{
    if(!plan||submit.disabled)return;
    perform("copy","Kopien werden angelegt …",opts=>archive115.copy(plan,{...opts,strategy:choice.value}),result=>{
      completed=true;browser.hidden=control("open").hidden=true;
      control("done").hidden=false;
      review();
      say("In Documents kopiert: "+result.folderCount+" Ordner und "+amount(result.count)+".");
    });
  };
  document.body.append(dialog);dialog.showModal();
  pick.focus();
}
