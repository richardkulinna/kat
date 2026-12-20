"""Read the current Data rectangle, or paste TSV across isolated Windows views."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    key='function tst({current:t,bounds:e,read:n,commit:r}){'
    edit(key,'var selectedInvoiceRows93;'+key+'''
    selectedInvoiceRows93=()=>{
      const sheet=t();
      if(!sheet||toolkitDataSelection(sheet).disjoint)return "";
      const {top,bottom,left,right}=e();
      if(bottom-top>=51||right-left<2||right-left>4)return "";
      const read=n(),rows=[];
      for(let y=top;y<=bottom;y++){
        const cells=[];
        for(let x=left;x<=right;x++){
          const value=_a(read(y,x));
          if(/[\\t\\r\\n]/.test(value))return "";
          cells.push(value);
        }
        rows.push(cells.join("\\t"));
      }
      return rows.join("\\n");
    };
    ''')
    edit('    lineHead.append(linesTitle, add);',ROWS)
    return header,bundle

ROWS=r"""
    const fromData93=Po("button","Aus Data");
    fromData93.type="button";fromData93.dataset.rows93="";
    lineHead.append(linesTitle,fromData93,add);
    fromData93.onclick=()=>{
      const d=Po("dialog"),title=Po("h2","Positionen aus Data");
      d.id="invoice-rows93";d.setAttribute("aria-label",title.textContent);
      d.style.cssText="box-sizing:border-box;width:min(34rem,92vw);max-height:86vh;overflow:auto;padding:1.25rem;border-radius:.6vmin";
      const field=Po("textarea"),status=Po("p"),accept=Po("button","Übernehmen"),cancel=Po("button","Abbrechen");
      const actions=Po("div","","toolkit-inline-actions");
      field.setAttribute("aria-label","Markierte Zeilen aus Data");
      field.style.cssText="width:100%;height:8rem;white-space:pre;overflow:auto;box-sizing:border-box;padding:.6rem;font:inherit";
      field.placeholder="Gestaltung\t2\tStd.\t85,00\t19";
      status.setAttribute("role","status");
      accept.type=cancel.type="button";
      actions.append(cancel,accept);
      d.append(title,Po("p","Markiere in Data die Spalten Leistung, Menge und Nettopreis. Optional sind Einheit vor dem Preis und USt. in Prozent danach. Ohne Steuersatz gelten "+(form.smallBusiness?"die Kleinunternehmerregeln.":"19 %. ")),Po("p","Wenn das Feld leer ist, kopiere die Auswahl mit Strg+C und füge sie hier mit Strg+V ein. Die Werte werden einmalig übernommen."),field,status,actions);
      function parse(){
        if(field.value.length>40000)throw Error("Bitte höchstens 50 Positionen einfügen.");
        const lines=field.value.split(/\r?\n/).filter(v=>v.trim()).map(v=>v.split("\t").map(c=>c.trim()));
        if(/^(leistung|beschreibung|artikel)$/i.test(lines[0]?.[0])&&/^menge$/i.test(lines[0]?.[1]))lines.shift();
        if(!lines.length)throw Error("Noch keine Positionen ausgewählt.");
        const replace=form.items.length===1&&JSON.stringify(form.items[0])===JSON.stringify(toolkitInvoiceEmptyRow());
        if(lines.length+(replace?0:form.items.length)>50)throw Error("Die Rechnung darf insgesamt höchstens 50 Positionen enthalten.");
        const rows=lines.map((cells,i)=>{
          const [description,quantity]=cells;
          const unit=cells.length===3?"Stk.":cells[2];
          const price=(cells[cells.length===3?2:3]||"").replace(/\s*€$/,"");
          const rate=(cells[4]||"19").replace(/\s*%$/,"");
          if(cells.length<3||cells.length>5||!description||description.length>260||!unit||unit.length>24||!(toolkitInvoiceUnits(quantity)>0)||!(toolkitInvoiceUnits(price)>=0)||!Number.isInteger(toolkitInvoiceRate(rate))||rate.length>6)throw Error("Zeile "+(i+1)+" prüfen. Nutze drei bis fünf Spalten und Zahlen ohne Tausendertrennzeichen.");
          return {description,quantity,unit,price,rate};
        });
        return {rows,replace};
      }
      function inspect(){
        accept.disabled=true;
        try{
          const {rows}=parse();
          status.textContent=rows.length+" Positionen · "+toolkitInvoiceMoney(toolkitInvoiceTotals({...form,items:rows}).gross)+" brutto";
          accept.disabled=false;
        }catch(error){status.textContent=error.message}
      }
      cancel.onclick=()=>d.close();
      accept.onclick=()=>{
        const {rows,replace}=parse();
        form.items.splice(replace?0:form.items.length,replace?1:0,...rows);
        renderLines();change();d.close();
        items.children[form.items.length-rows.length]?.querySelector("input").focus();
      };
      field.oninput=inspect;
      d.addEventListener("close",()=>d.remove(),{once:true});
      document.body.append(d);d.showModal();field.focus();
      try{field.value=selectedInvoiceRows93?.()||""}catch{}
      inspect();
    };
"""
