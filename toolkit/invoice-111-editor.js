  async function editable111(entry,form){
    const stored=await Br("decks",toolkitInvoiceKey);
    const saved=stored?.records?.find(row=>row.id===entry.id);
    if(active!==entry.id||tabs.get(active)!==entry||entry.form!==form||recordFor(entry.id)?.issue||saved?.issue||
      (saved&&saved.version!==entry.version))throw Error("Die Rechnung wurde zwischenzeitlich geändert oder ausgestellt. Öffne sie erneut.");
  }
  function invoiceReview111(row,item,index,apply){
    const link=invoiceLink111(item);
    if(!link)return;
    const trigger=iconAction("Data · "+link.range+" prüfen","table",show);
    trigger.dataset.source111=link.range;
    trigger.setAttribute("aria-haspopup","dialog");
    trigger.setAttribute("aria-label","Position "+(index+1)+" · "+trigger.title);
    row.append(trigger);
    function show(){
      const d=Po("dialog"), close=Po("button","Schließen"), open=Po("button","In Data öffnen");
      const title=Po("h2","Position "+(index+1)+" prüfen"), status=Po("p"),table=Po("table"),actions=Po("div","","toolkit-inline-actions");
      const accept=Po("button","Änderungen übernehmen","primary");
      open.prepend(kv("table")); close.prepend(kv("x"));accept.prepend(kv("check"));
      d.id="invoice-review111";d.setAttribute("aria-label",title.textContent);
      status.setAttribute("role","status");status.textContent="Lese Quelle …";
      actions.append(close,open);
      if(apply)actions.append(accept);
      accept.disabled=true;
      d.append(title,Po("p",item.source102.label),table,status,actions);
      document.body.append(d);
      d.addEventListener("close",()=>{d.remove();trigger.focus({preventScroll:true})},{once:true});
      d.showModal();
      close.onclick=()=>d.close();
      open.onclick=async()=>{await UY.data;d.close();await A2(link.id,undefined,link.range)};
      function display(next){
        const header=Po("tr");
        header.append(Po("th","Feld"),Po("th",apply?"Entwurf":"Ausgestellt"),Po("th","Data"));
        table.replaceChildren(header);
        let changed=false;
        for(const [i,key] of invoiceKeys111.entries()){
          const tr=Po("tr"),th=Po("th",invoiceLabels111[i]);th.scope="row";
          const format=value=>key==="price"&&Number.isInteger(toolkitInvoiceUnits(value))
            ? toolkitInvoiceMoney(toolkitInvoiceUnits(value))
            : (key==="quantity"||key==="rate")?value.replace(".",","):value;
          const delta=format(item[key])!==format(next[key]);changed||=delta;
          tr.append(th,Po("td",format(item[key])),Po("td",format(next[key])));
          if(delta)tr.dataset.changed="";
          table.append(tr);
        }
        status.textContent=!apply?"Festgeschrieben. Die Originalrechnung bleibt unverändert.":!changed?"Die Werte stimmen überein.":
          "Die markierten Werte weichen ab. Beim Übernehmen werden auch eigene Änderungen dieser Position ersetzt.";
        accept.disabled=!apply||!changed;
        accept.onclick=async()=>{
          accept.disabled=true;
          try{
            const checked=await invoiceRead111(link);
            if(!d.open)return;
            if(invoiceKeys111.some(key=>checked[key]!==next[key])){
              display(checked);status.textContent="Data wurde erneut geändert. Vergleiche die aktuellen Werte.";return;
            }
            await apply(next,d);d.close();
          }catch(error){status.textContent=error.message}
        };
      }
      invoiceRead111(link).then(display,error=>status.textContent=error.message);
    }
  }
