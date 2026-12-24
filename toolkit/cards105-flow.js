  // Previous output stays read-only and separate from any new grant or recipe.
  let last105=[];
  field("oldFile105").onchange=()=>{
    field("oldOutput105").value=last105[field("oldFile105").selectedIndex]?.text||"";
  };
  function keepOutput105(){
    if(!results.length)return;
    last105=results;
    const select=field("oldFile105");
    select.replaceChildren(...last105.map((row,i)=>new Option(row.name,i)));
    select.selectedIndex=Math.max(field("result").selectedIndex,0);
    select.onchange();
    get(".previous105").hidden=false;
  }
  function forgetOutput105(){
    last105=[];
    get(".previous105").hidden=true;
    field("oldFile105").replaceChildren();
    field("oldOutput105").value="";
  }
  function describe105(){
    if(!panel.isConnected)return;
    let summary;
    if(field("source").value==="files"){
      const files=Array.from(field("files").files);
      summary=files.length?files.length+(files.length===1?" Datei":" Dateien")+" · "+files.map(f=>f.name+" ("+f.size+" B)").join(", "):"Keine Dateien ausgewählt";
    }else{
      const text=field("text").value;
      const origin=active94?.board94?cards94.selectedOptions[0]?.textContent||"Board-Karte":
        active94?.copy94?"Kopie aus Boards":"Eigener Text";
      summary=origin+(active94?.board94&&active94.text!==text?" · lokal bearbeitet":"")+
        " · "+field("format").value.toUpperCase()+" · "+text.length+" Zeichen";
    }
    get(".affected105").textContent=(last105.length?"Nächster Lauf · ":"")+(active?.name||"Skript prüfen")+" · "+summary;
  }
  function checkCard105(source,boards){
    const card=boards.find(b=>b.id===source.board94)?.cards.find(c=>c.id===source.id&&c.flow94);
    const fresh=card&&(card.body||card.title);
    if(card&&source.text===fresh)return true;
    const row=get(".source105");
    row.hidden=false;
    row.querySelector("p").textContent=card?"Die Karte wurde geändert. Vergleiche den neuen Text mit deiner Eingabe.":"Die Karte fehlt oder wurde gelöst. Wähle eine andere Karte oder behalte die Eingabe.";
    field("remote105").parentElement.hidden=action("use105").hidden=!card;
    field("remote105").value=fresh||"";
    action("use105").onclick=()=>{
      if(active94!==source||!card)return;
      const item=links94.find(c=>c.board94===source.board94&&c.id===source.id);
      if(item)item.text=fresh;
      step94({...source,text:fresh});
    };
    action("copy105").onclick=()=>{
      const text=field("text").value;
      detach94();
      step94({text,copy94:true});
    };
    row.scrollIntoView({block:"nearest"});
    return false;
  }
