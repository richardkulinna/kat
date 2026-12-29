function positions126(text,anchor,limit=81){
  const needle=anchor?.text;
  if(typeof needle!=="string"||!needle)return [];
  const matches=[];
  if(anchor.whole126===true){
    let pos=0;
    for(const row of text.split("\n")){
      if(row.trim()===needle)matches.push(pos+row.indexOf(needle));
      if(matches.length>=limit)break;
      pos+=row.length+1;
    }
  }else{
    for(let i=text.indexOf(needle);i!==-1&&matches.length<limit;i=text.indexOf(needle,i+1))matches.push(i);
  }
  return matches;
}
function locateNote114(text,anchor){
  const matches=positions126(text,anchor,2);
  return matches.length===1?matches[0]:-1;
}
// @choose126
    const hits=positions126(body.value,requested);
    if(hits.length>1){
      status.textContent="Mehrere Fundstellen. Wähle die passende Zeile.";
      const dialog=document.createElement("dialog");
      dialog.className="noteChoice126";
      dialog.setAttribute("aria-label","Textstelle auswählen");
      const heading=document.createElement("h2");
      heading.textContent="Welche Textstelle meinst du?";
      dialog.append(heading);
      const note=body.value;
      for(const at of hits.slice(0,80)){
        const control=document.createElement("button"),line=document.createElement("b");
        control.type="button";control.dataset.toolkitNoIcon="";
        line.textContent="Zeile "+note.slice(0,at).split("\n").length;
        const mark=document.createElement("mark");
        mark.textContent=Array.from(requested.text).slice(0,90).join("");
        if(mark.textContent.length<requested.text.length)mark.append("…");
        control.append(line,note.slice(Math.max(0,at-45),at),mark,
          note.slice(at+requested.text.length,at+requested.text.length+45));
        control.onclick=()=>{
          dialog.close();
          if(body.value===note&&current.id===requested.docId)focus126(at);
          else status.textContent="Die Notiz hat sich inzwischen geändert. Öffne die Karte erneut.";
        };
        dialog.append(control);
      }
      if(hits.length>80)dialog.append("Die ersten 80 Fundstellen sind sichtbar. Markiere für mehr Genauigkeit einen längeren Abschnitt.");
      const back=document.createElement("button");
      back.type="button";back.textContent="Abbrechen";back.onclick=()=>dialog.close();
      dialog.append(back);
      panel.append(dialog);
      dialog.addEventListener("close",()=>dialog.remove(),{once:true});
      dialog.showModal();
      return;
    }
    focus126(hits[0]??-1);
    function focus126(at){
