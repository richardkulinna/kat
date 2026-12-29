  action("code126").prepend(kv("module:text","code-mark126"));
  handler("code126",()=>{
    if(!active?.permissions.includes("download")||!current126||close126)return;
    const run=current126,ticket=version,index=field("result").selectedIndex,row=results[index];
    if(!row)return;
    const output=row.text,source=run.doc?code126:undefined;
    const isCurrent=()=>ticket===version&&panel.isConnected&&current126===run&&
      results[index]===row&&row.text===output&&field("result").selectedIndex===index&&
      field("source").value===run.mode&&field("format").value===run.format&&
      (run.mode!=="paste"||field("text").value===run.text)&&
      (!source||source===nt&&zn.state.doc===run.doc&&!zn.state.readOnly);
    const conflict="Die Eingabe oder das Ergebnis hat sich geändert. Erstelle eine neue Vorschau.";
    if(!isCurrent())fail(conflict);
    const direct=source||run.mode==="paste"&&run.format==="txt";
    const name=source?.name||row.name;
    const targets=[];
    if(direct)targets.push({label:source?"Code · "+name:"Flow · Eingabe",text:run.text,
      info:source?"Nur ausgewählte Änderungen gehen in die offene Datei. Strg + Z macht sie rückgängig.":
      "Die Auswahl ändert nur den Text in Flow. Verknüpfte Karten bleiben erhalten.",
      commit(next,changes){
        if(!isCurrent())fail(conflict);
        if(new TextEncoder().encode(next).length>1000000)fail("Die Eingabe darf höchstens 1 MB groß sein.");
        if(source){
          const transaction=zn.state.update({changes,userEvent:"input.flow126"});
          if(transaction.newDoc.toString()!==next)fail("Die Änderung passt nicht mehr zum Dokument.");
          zn.dispatch(transaction);
          reset();
          status.textContent="Auswahl in Code übernommen. Strg + Z in Code macht sie rückgängig.";
        }else{
          field("text").value=next;
          field("text").dispatchEvent(new Event("input",{bubbles:true}));
          status.textContent="Auswahl in die Flow-Eingabe übernommen. Gib sie für einen weiteren Lauf erneut frei.";
        }
      }});
    targets.push({label:"Flow · Ergebnis",text:output,
      info:"Bearbeite die Ergebniskopie in Code. Eingabe und Originaldateien bleiben erhalten.",
      commit(next){
        if(!isCurrent())fail(conflict);
        const bytes=new TextEncoder().encode(next).length;
        if(next.length>2000000||bytes+results.reduce((n,r)=>n+(r===row?0:r.bytes),0)>8000000)
          fail("Die Änderungen überschreiten das Größenlimit für Flow-Ergebnisse.");
        row.text=next;row.bytes=bytes;
        field("write").checked=false;
        action("export").disabled=true;
        result();
        status.textContent="Auswahl ins Ergebnis übernommen. Prüfe die Datei vor dem Herunterladen.";
      }});
    close126=suggest126({name,mode:source?.mode||"auto",output,targets,closed:()=>{close126=undefined}});
  });
