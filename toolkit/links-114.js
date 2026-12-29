// UTF-16 offsets match textarea.selectionStart. Never save surrounding,
// unselected text with a card. After edits, accept only an unambiguous match.
function locateNote114(text,anchor){
  if(typeof anchor?.text!=="string"||!anchor.text)return -1;
  if(Number.isInteger(anchor.position)&&anchor.position>=0&&text.startsWith(anchor.text,anchor.position))return anchor.position;
  const index=text.indexOf(anchor.text);
  return index>=0&&text.indexOf(anchor.text,index+1)<0?index:-1;
}
// @section114
  action("paragraph114").prepend(kv("link"));
  action("paragraph114").onclick=()=>{
    const start=body.selectionStart,end=body.selectionEnd,selection=body.value.slice(start,end);
    if(!selection.trim()){
      status.textContent="Markiere zuerst die Absätze, die du als Karten übernehmen möchtest.";
      body.focus();return;
    }
    const paragraphs114=[];
    for(const match of selection.matchAll(/[^\n]+/g)){
      const text=match[0].trim();
      if(text)paragraphs114.push({docId:current.id,position:start+match.index+match[0].indexOf(text),text});
    }
    if(paragraphs114.length>200){
      status.textContent="Markiere höchstens 200 Absätze auf einmal.";return;
    }
    if(!persist()){buttons();return}
    toolkitHub70.open("boards",{noteId:current.id,paragraphs114});
  };
  function jump114(){
    if(!requested?.docId||current.id!==requested.docId)return;
    const at=locateNote114(body.value,requested);
    if(at<0){
      status.textContent="Diese Textstelle wurde geändert oder ist nicht mehr eindeutig. Die Karte bleibt erhalten.";
      return;
    }
    // A mirror accounts for wrapped lines and the actual editor font.
    const styles=getComputedStyle(body),copy=document.createElement("div");
    for(const prop of ["font","lineHeight","letterSpacing","wordBreak","whiteSpace","overflowWrap","padding","tabSize"])
      copy.style[prop]=styles[prop];
    Object.assign(copy.style,{position:"fixed",visibility:"hidden",pointerEvents:"none",boxSizing:"border-box",width:body.clientWidth+"px"});
    copy.textContent=body.value.slice(0,at);
    const target=document.createElement("span");target.textContent=requested.text;copy.append(target);
    document.body.append(copy);
    const top=target.offsetTop;
    copy.remove();
    body.focus();body.setSelectionRange(at,at+requested.text.length);
    body.scrollTop=Math.max(0,top-body.clientHeight/3);
    body.scrollIntoView({block:"nearest"});
    status.textContent="Originalstelle aus Boards markiert.";
  }
// @section114
    let marked114=new Set();
    const order114=new Map(),batch114=ui.batch114.querySelector("span");
    ui.batch114.prepend(kv("list-checks"));
    function ranks114(){
      order114.clear();
      if(marked114.size)for(const card of board.cards){
        if(marked114.has(card.id))order114.set(card.id,order114.size+1);
      }
      ui.batch114.disabled=!board.cards.length;
      const title=order114.size?"Flow · "+order114.size:"Flow";
      if(batch114.textContent!==title)batch114.textContent=title;
    }
    function stamp114(node){
      const rank=order114.get(node.dataset.card);
      if(rank){
        node.dataset.order114=rank;
        node.setAttribute("aria-description","Auswahl für Flow · Position "+rank);
      }else if(node.dataset.order114){
        delete node.dataset.order114;node.removeAttribute("aria-description");
      }
    }
    function toggle114(node){
      const id=node.dataset.card;
      if(!marked114.delete(id))marked114.add(id);
      ranks114();
      for(const button of plane.querySelectorAll("[data-card]"))stamp114(button);
      tell(order114.size?order114.size+" für Flow ausgewählt.":"Auswahl aufgehoben.");
      node.focus({preventScroll:true});
    }
    function import114({noteId,paragraphs114}){
      const note=notes105()?.find(n=>n.id===noteId);
      if(!note||paragraphs114.some(p=>!note.text.startsWith(p.text,p.position))){
        tell("Die Notiz hat sich geändert. Markiere die Absätze erneut.");return;
      }
      const cols=Math.max(1,Math.floor((ui.scroll.clientWidth-26)/230));
      const known=new Map();
      for(const card of board.cards)if(card.note===noteId&&card.note114){
        const position=locateNote114(note.text,card.note114);
        if(position>=0)known.set(position+"|"+card.note114.text,card);
      }
      const startY=board.cards.reduce((y,c)=>Math.max(y,c.y+158),24);
      let added=0;
      for(const anchor of paragraphs114){
        let item=known.get(anchor.position+"|"+anchor.text);
        if(!item){
          if(!added)remember();
          item={id:uuid(),parent:"",title:anchor.text.slice(0,120),body:anchor.text,
            note:noteId,note114:anchor,doc:"",color:board.cards.length%colors.length,lane:0,due:"",
            x:20+added%cols*230,y:startY+Math.floor(added/cols)*158};
          board.cards.push(item);added++;
        }
        marked114.add(item.id);
      }
      picked=marked114.values().next().value;
      render();focusCard();
      if(added)save();
      else tell("Bereits verknüpft. Die vorhandenen Karten sind für Flow ausgewählt.");
    }
    async function passFlow114(cards){
      const entry=board;
      const selected=cards.map(c=>({id:c.id,text:c.body||c.title}));
      const text=selected.map(row=>row.text).join("\n");
      if(!text.trim()||selected.some(row=>!row.text.trim()))return tell("Entferne leere Karten aus der Auswahl.");
      if(new Blob([text]).size>1000000)return tell("Flow verarbeitet pro Eingabe bis zu 1 MB. Wähle weniger Karten.");
      if(cards.some(c=>!c.flow94)){
        remember();
        for(const c of cards){c.flow94=true;c.detachedFlow94=false}
        render();save();
      }
      try{
        const boards=await toolkitHub70.flowCards94();
        if(closed||board!==entry)return;
        const live=boards.find(b=>b.id===entry.id);
        const snapshot=live?.cards.filter(c=>order114.has(c.id));
        if(!snapshot||snapshot.length!==selected.length||snapshot.some((c,i)=>
          !c.flow94||c.id!==selected[i].id||(c.body||c.title)!==selected[i].text))throw Error();
        toolkitHub70.open("flow",{board94:entry.id,id:selected[0].id,selection114:selected,text});
      }catch{tell("Die Auswahl wurde geändert oder nicht gespeichert. Prüfe die Karten und versuche es erneut.")}
    }
    ui.batch114.onclick=()=>{
      const dialog=document.createElement("dialog");
      dialog.id="batch114";dialog.setAttribute("aria-labelledby","batch-title114");
      dialog.innerHTML=`
        <header><h2 id="batch-title114">Auswahl für Flow</h2><button data-close aria-label="Schließen"></button></header>
        <p>Die Texte werden in dieser Reihenfolge als eine Eingabe verknüpft. Verschiebe Karten im Board mit Alt und ↑ oder ↓.</p>
        <div><button data-all>Alle</button><button data-none>Keine</button></div>
        <div data-options></div>
        <footer><button data-keep>Auswahl merken</button><button data-next>In Flow öffnen</button></footer>`;
      const get=s=>dialog.querySelector(s),options=get("[data-options]"),checks=[];
      const next=get("[data-next]");
      const refresh=()=>{
        const count=checks.filter(check=>check.checked).length;
        next.disabled=!count;
        next.textContent=count?"In Flow öffnen · "+count:"In Flow öffnen";
      };
      for(const [index,c] of board.cards.entries()){
        const label=document.createElement("label"),box=document.createElement("input"),title=document.createElement("span");
        box.type="checkbox";box.checked=order114.size?order114.has(c.id):c.id===picked;
        title.textContent=(index+1)+". "+(c.title||c.body.slice(0,120)||"Ohne Titel");
        label.append(box,title);options.append(label);checks.push(box);
      }
      options.onchange=refresh;
      for(const [selector,checked] of [["[data-all]",true],["[data-none]",false]])get(selector).onclick=()=>{
        for(const box of checks)box.checked=checked;
        refresh();
      };
      function apply(open){
        const cards=board.cards.filter((c,i)=>checks[i].checked);
        marked114=new Set(cards.map(c=>c.id));
        ranks114();
        for(const button of plane.querySelectorAll("[data-card]"))stamp114(button);
        dialog.close();
        if(open&&cards.length)passFlow114(cards);
      }
      get("[data-close]").prepend(kv("x"));
      get("[data-close]").onclick=()=>dialog.close();
      get("[data-keep]").onclick=()=>apply(false);
      next.onclick=()=>apply(true);
      dialog.addEventListener("keydown",event=>event.stopPropagation());
      dialog.addEventListener("close",()=>dialog.remove(),{once:true});
      refresh();document.body.append(dialog);dialog.showModal();
      options.querySelector(":checked")?.scrollIntoView({block:"nearest"});
    };
// @section114
  if(source94?.selection114){
    links94.push(source94);
    cards94.add(new Option("Board-Auswahl · "+source94.selection114.length+(source94.selection114.length===1?" Karte":" Karten"),"1"));
    cards94.value="1";cards94.parentElement.hidden=false;
  }
