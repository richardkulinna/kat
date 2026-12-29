  const compare120=control("compare120"),display120=control("compareview120"),back120=control("back120"),apply120=control("apply120");
  const dates120=new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeStyle:"short"});
  const date120=time=>Number.isFinite(time)&&time&&Math.abs(time)<8640000000000000?dates120.format(time):"Datum unbekannt";
  const picked120=new Map();
  let comparing120=false,view120;
  compare120.prepend(kv("search"));
  back120.prepend(kv("arrow-left"));
  apply120.prepend(kv("check"));
  function update120(){
    const bytes=[...picked120.keys()].reduce((total,pos)=>total+view120.items[pos].size,0);
    const changed=[...picked120.values()].filter(mode=>mode==="update").length;
    const tooBig=view120.available!==null&&bytes>view120.available;
    control("plan120").textContent=amount(picked120.size)+" ausgewählt · "+docs75Size(bytes)+(changed?" · "+changed+" mit vorheriger Fassung":"")+(tooBig?" · Zu wenig Speicherplatz":"");
    apply120.disabled=!!active||!picked120.size||tooBig;
  }
  function show120(result){
    view120=result;
    comparing120=true;picked120.clear();
    browser.hidden=summary.hidden=submit.hidden=control("open").hidden=true;
    display120.hidden=back120.hidden=apply120.hidden=false;
    control("target120").textContent="Ziel · "+result.path;
    control("source120").textContent="Aus „"+rows.get(current).data.name+"“ · Nur markierte Dateien dieser Ebene werden übernommen.";
    const list=control("differences120");
    list.replaceChildren();
    let i=0;
    function page(){
      const fragment=document.createDocumentFragment(),end=Math.min(result.items.length,i+40);
      while(i<end){
        const index=i++,row=result.items[index];
        const block=document.createElement("article");
        const line=document.createElement("label");
        const check=document.createElement("input");
        check.type="checkbox";check.disabled=row.equal;
        check.dataset.item120=String(index);
        check.setAttribute("aria-label",row.name);
        line.append(check,text("strong",row.name),text("span",row.state));
        block.append(line,text("small","Sicherung · "+date120(row.saved)+(row.conflict?"   /   Ziel · "+date120(row.current):"")));
        const action=document.createElement("select"),path=text("small","");
        function render(){
          const mode=row.replace?action.value:"copy";
          if(check.checked)picked120.set(index,mode);else picked120.delete(index);
          if(row.replace)action.disabled=!check.checked;
          path.textContent=mode==="update"?"Bisherige Fassung als „"+row.prior+"“ behalten":"Ziel · "+row.copy;
          update120();
        }
        check.onchange=render;
        if(row.replace){
          action.setAttribute("aria-label","Aktion für "+row.name);
          action.add(new Option("Als Kopie hinzufügen","copy"));
          action.add(new Option("Aktualisieren und alte Fassung behalten","update"));
          action.disabled=true;
          action.onchange=render;
          block.append(action);
        }
        if(row.protected)block.append(text("small","Geöffnet, verknüpft oder nicht eindeutig zuordenbar. Nur eine Kopie ist möglich."));
        if(!row.equal){
          path.textContent="Ziel · "+row.copy;
          block.append(path);
        }
        fragment.append(block);
      }
      if(i<result.items.length){
        const more=text("button","Weitere Dateien anzeigen");
        more.onclick=()=>{more.remove();page()};
        fragment.append(more);
      }else if(result.localOnly.length){
        const details=document.createElement("details");
        details.append(text("summary","Nur im Ziel · "+amount(result.localOnly.length)+" bleiben erhalten"));
        details.ontoggle=()=>{
          if(details.open&&details.childElementCount===1)details.append(text("p",result.localOnly.join(" · ")));
        };
        fragment.append(details);
      }
      list.append(fragment);
    }
    page();list.scrollTop=0;update120();say("");
  }
  compare120.onclick=()=>{
    if(!archive||!current||active)return;
    const target=toolkitDocumentsExplorer.folder||"";
    perform("compare","Inhalte vergleichen …",opts=>archive115.compare120(archive,current,target,opts),show120);
  };
  back120.onclick=()=>{
    if(active)return;
    comparing120=false;picked120.clear();view120=null;
    control("differences120").replaceChildren();
    display120.hidden=apply120.hidden=back120.hidden=true;
    browser.hidden=control("open").hidden=false;
    say("");review();compare120.focus();
  };
  apply120.onclick=async()=>{
    if(active||!comparing120||!picked120.size)return;
    display120.inert=back120.disabled=apply120.disabled=true;
    try{
      await perform("copy","Auswahl übernehmen …",opts=>archive115.apply120(view120,picked120,opts),result=>{
        completed=true;comparing120=false;
        display120.hidden=back120.hidden=apply120.hidden=true;
        control("done").hidden=false;
        say(result.path+" · "+amount(result.count)+" übernommen, davon "+result.updated+" aktualisiert.");
      });
    }finally{
      display120.inert=back120.disabled=false;
      if(comparing120)update120();
    }
  };
