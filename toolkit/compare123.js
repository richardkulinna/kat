  function compareButton123(form,draft){
    const button=Po("button","Data abgleichen");
    button.type="button";button.dataset.compare123="";
    button.prepend(kv("table"));button.setAttribute("aria-haspopup","dialog");
    button.onclick=()=>compareInvoice123(form,draft,button);
    return button;
  }
  function invoiceReview123(row,form,index,draft){
    const link=invoiceLink111(form.items[index]);
    if(!link)return;
    const trigger=iconAction("Data · "+link.range+" prüfen","table",()=>compareInvoice123(form,draft,trigger,index));
    trigger.dataset.source111=link.range;
    trigger.setAttribute("aria-haspopup","dialog");
    trigger.setAttribute("aria-label","Position "+(index+1)+" · "+trigger.title);
    row.append(trigger);
  }
  async function compareInvoice123(form,draft,opener,only){
    const single=only!==undefined;
    const dialog=Po("dialog","","compare123");
    dialog.id=single?"invoice-review111":"invoice-compare123";
    const title=single?"Position "+(only+1)+" prüfen":"Data abgleichen";
    dialog.setAttribute("aria-label",title);
    const status=Po("p","Lese verknüpfte Zeilen …"),list=Po("section"),summary=Po("div","","totals123");
    const footer=Po("footer"),close=Po("button",draft?"Abbrechen":"Schließen"),go=Po("button","In Data öffnen");
    const apply=Po("button","Änderungen übernehmen","primary");
    close.prepend(kv("x"));go.prepend(kv("table"));apply.prepend(kv("check"));
    footer.append(close);
    if(single)footer.append(go);
    if(draft)footer.append(apply);
    status.setAttribute("role","status");summary.setAttribute("aria-live","polite");
    apply.disabled=go.disabled=true;
    const description=Po("p",!draft?"Festgeschrieben. Die Originalrechnung bleibt unverändert.":
      "Wähle die Felder aus, die Data im Entwurf aktualisieren darf."+
      (form.smallBusiness?" Die Kleinunternehmerregelung bleibt aktiv.":""));
    dialog.append(Po("h2",title),description,list,summary,status,footer);
    const fingerprint=()=>JSON.stringify([form.items,form.smallBusiness,draft?.entry.revision]);
    const baseline=fingerprint();
    const untouched=()=>dialog.open&&baseline===fingerprint()&&(!draft||
      active===draft.entry.id&&tabs.get(active)===draft.entry&&draft.entry.form===form&&!recordFor(active)?.issue);
    const selected=new Map();
    const controls=[];
    let snapshot,busy=false;
    const value=(key,amount)=>key==="price"&&Number.isInteger(toolkitInvoiceUnits(amount))?
      toolkitInvoiceMoney(toolkitInvoiceUnits(amount)):key==="rate"?String(amount).replace(".",",")+" %":
        key==="quantity"?String(amount).replace(".",","):amount;
    function projection(){
      const items=form.items.slice();
      for(const [row,fields] of selected){
        if(!fields.size)continue;
        const origin=row.item.source102;
        const values=invoiceKeys111.map((key,i)=>fields.has(key)?row.next[key]:origin.values?.[i]??row.item[key]);
        const changed={...row.item,source102:{...origin,...row.next.source102,values}};
        for(const key of fields)if(key!=="link")changed[key]=row.next[key];
        if(fields.has("rate")){
          delete changed.taxMode;delete changed.taxReason;
          if(toolkitInvoiceRate(changed.rate)===0)changed.taxReason=row.reason?.value.trim()||"";
        }
        items[row.index]=changed;
      }
      return items;
    }
    function refresh(){
      const count=controls.filter(input=>input.checked).length;
      const available=controls.length;
      const errors=snapshot.rows.some(row=>row.error);
      status.textContent=!draft?"Festgeschrieben. Änderungen sind gesperrt.":
        available?count+" von "+available+" Änderungen ausgewählt.":
          errors?"Prüfe die betroffenen Quellen in Data.":"Die Werte stimmen überein.";
      apply.disabled=!draft||!count||busy;
      summary.replaceChildren();
      try{
        const projected=toolkitInvoiceTotals({...form,items:projection()});
        let previous;
        try{previous=toolkitInvoiceTotals(form)}catch{}
        for(const [key,name] of [["net","Netto"],["tax","USt."],["gross","Brutto"]]){
          const line=Po("div");
          const before=previous?.[key],after=projected[key];
          line.dataset.sum123=key;
          line.append(Po("small",name),Po("strong",toolkitInvoiceMoney(after)));
          if(before!==undefined&&before!==after)line.append(Po("small","vorher "+toolkitInvoiceMoney(before)));
          summary.append(line);
        }
      }catch(error){
        apply.disabled=true;
        if(draft)status.textContent=error.message;
      }
    }
    function choose(row,key,label){
      const input=Po("input");
      input.type="checkbox";input.dataset.field123=key;
      input.setAttribute("aria-label","Position "+(row.index+1)+" · "+label);
      const fields=selected.get(row);
      input.onchange=()=>{
        if(input.checked)fields.add(key);else fields.delete(key);
        if(key==="rate"&&row.reason)row.reason.hidden=!input.checked;
        refresh();
      };
      controls.push(input);return input;
    }
    function display(result){
      snapshot=result;
      list.replaceChildren();selected.clear();controls.length=0;
      for(const row of snapshot.rows){
        const {item,index,link,next,changes,error,moved}=row;
        if(!single&&!error&&!moved&&!changes.length)continue;
        const article=Po("article");article.dataset.position123=String(index+1);
        const caption=Po("h3",(index+1)+" · "+item.description);
        const destination=next?.source102.link??link;
        article.append(caption,Po("small",link.title+" · "+link.range+(moved?" → "+destination.range:"")+
          (link.key123?" · ID "+link.key123.value:" · Schlüssel „"+(item.source102.values?.[0]||"")+"“")));
        list.append(article);
        if(single){
          go.disabled=false;
          go.onclick=async()=>{dialog.close();await UY.data;await A2(destination.id,undefined,destination.range)};
        }
        if(error){article.append(Po("p",error));continue}
        selected.set(row,new Set());
        if(moved&&!changes.length){
          const label=Po("label");
          if(draft)label.append(choose(row,"link","Neue Zeile verknüpfen"));
          label.append(Po("span",draft?"Neue Zeile verknüpfen":"Die Zeile wurde verschoben."));
          article.append(label);
        }
        if(!single&&!changes.length)continue;
        const table=Po("table"),header=Po("tr");
        header.append(Po("th","Feld"),Po("th",draft?"Entwurf":"Ausgestellt"),Po("th","Data"));
        table.append(header);
        for(const [i,key] of invoiceKeys111.entries()){
          const delta=changes.includes(key);
          if(!single&&!delta)continue;
          if(form.smallBusiness&&key==="rate")continue;
          const tr=Po("tr"),th=Po("th"),label=Po("label");
          th.scope="row";
          if(delta)tr.dataset.changed="";
          if(delta&&draft)label.append(choose(row,key,invoiceLabels111[i]));
          label.append(Po("span",invoiceLabels111[i]));th.append(label);
          tr.append(th,Po("td",value(key,item[key])),Po("td",value(key,next[key])));
          table.append(tr);
        }
        article.append(table);
        if(draft&&changes.includes("rate")&&toolkitInvoiceRate(next.rate)===0){
          const input=row.reason=Po("input");
          input.type="text";input.maxLength=160;input.hidden=true;
          input.placeholder="Grund für 0 % Umsatzsteuer";
          input.setAttribute("aria-label","Steuergrund für Position "+(index+1));
          input.oninput=refresh;article.append(input);
        }
      }
      if(!list.children.length)list.append(Po("p","Alle verknüpften Positionen stimmen überein."));
      if(single&&controls.length===1){controls[0].checked=true;controls[0].onchange()}
      refresh();
    }
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true})};
    document.body.append(dialog);dialog.showModal();
    try{
      const data=await invoiceSources123(form,only);
      if(!untouched()){status.textContent="Rechnung wurde geändert. Öffne den Vergleich erneut.";return}
      display(data);
    }catch{status.textContent="Der Vergleich konnte nicht geladen werden.";return}
    apply.onclick=async()=>{
      if(!dialog.open||!draft||busy||apply.disabled)return;
      busy=apply.disabled=list.inert=true;
      try{
        const [fresh]=await Promise.all([invoiceSources123(form,only),editable111(draft.entry,form)]);
        if(!dialog.open)return;
        if(!untouched())throw Error("Die Rechnung wurde zwischenzeitlich geändert oder ausgestellt. Öffne sie erneut.");
        if(fresh.fingerprint!==snapshot.fingerprint||!fresh.current()){
          busy=list.inert=false;display(fresh);
          status.textContent="Data wurde erneut geändert. Vergleiche die aktuellen Werte.";return;
        }
        const items=projection();
        toolkitInvoiceTotals({...form,items});
        form.items.splice(0,form.items.length,...items);
        draft.refresh();dialog.close();
      }catch(error){
        busy=list.inert=false;status.textContent=error.message;
      }
    };
  }
