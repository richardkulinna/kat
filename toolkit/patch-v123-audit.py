"""Explain VAT rounding without changing invoice arithmetic or issued files."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('const sums=new Map(),individual111=new Map(),money=toolkitInvoiceMoney;', '''const sums=new Map(),individual111=new Map(),money=toolkitInvoiceMoney;
  const explanation123=[];''')
    edit('    const delta=vat-individual111.get(rate);','''    const delta=vat-individual111.get(rate);
    const count=total.lines.filter(row=>Math.round(row.rate*100)===rate).length;
    const label=toolkitInvoiceRateLabel(rate/100);
    const detail=rate===0?"Für diese Positionen fällt keine Umsatzsteuer an. Die Gründe stehen bei den Positionen.":
      delta===0n?"Die Einzelrundung ergibt denselben Betrag.":
      "Einzeln gerundet wären es "+money(Number(individual111.get(rate)))+". Die Steuer auf die Nettosumme ist "+
      (delta<0n?-delta:delta)+" Cent "+(delta>0n?"höher.":"niedriger.");
    explanation123.push({rate,label,count,detail,amount:money(Number(vat)),base:money(Number(base))});''')
    edit('return {rows,groups};\n}\nfunction toolkitValidateInvoice', 'return {rows,groups,explanation123};\n}\nfunction toolkitValidateInvoice')
    edit('''const {rows,groups}=auditInvoice93(form,total);
      body93.append(Po("p","Netto je Position auf Cent gerundet. Ab einem halben Cent wird aufgerundet."));''','''const {rows,explanation123}=auditInvoice93(form,total);
      if(!form.smallBusiness){
        body93.append(Po("p","Die Umsatzsteuer wird je Steuersatz einmal auf die Nettosumme berechnet und auf Cent gerundet."));
        for(const group of explanation123){
          const line=Po("section","","rounding123");
          const title=Po("strong",group.label+" · "+group.count+(group.count===1?" Position":" Positionen"));
          const amount=Po("span",group.base+" × "+group.label+" = "+group.amount);
          line.append(title,amount,Po("p",group.detail));
          body93.append(line);
        }
      }else body93.append(Po("p","Kleinunternehmerregelung · keine Umsatzsteuer"));
      body93.append(Po("p","Netto je Position auf Cent gerundet. Ab einem halben Cent wird aufgerundet."));''')
    start=bundle.index('      body93.append(Po("p",form.smallBusiness?"Kleinunternehmerregelung')
    end=bundle.index('    }\n    check93.ontoggle',start)
    bundle=bundle[:start]+bundle[end:]
    edit('''    function renderTotals(calculated) {
      const amounts = Object.entries''','''    function renderTotals(calculated) {
      // Text-only edits need no repeated aria-live announcement.
      const id=[form.smallBusiness,calculated.net,calculated.tax,calculated.gross].join("/");
      if(totals.dataset.sum123===id && totals.childElementCount)return;
      totals.dataset.sum123=id;
      const amounts = Object.entries''')
    # Preserve the page and its unchanged text elements while typing. Replicate
    # only plain, immutable draw operations. Images and font changes are repainted.
    edit('''    function paint(target, operations, logo) {
      target.replaceChildren(...operations.map(operation => {''','''    const painted123=new WeakMap();
    function paint(target, operations, logo) {
      const previous=options.preview&&painted123.get(target);
      function render123(operation){''')
    edit('''      }));
    }

    async function prepareFonts(current)''','''      }
      if(!previous||target.childElementCount!==previous.length){
        target.replaceChildren(...operations.map(render123));
      }else{
        const original=Array.from(target.children);
        const fragment=document.createDocumentFragment();
        for(let index=0;index<operations.length;index++){
          const op=operations[index],old=previous[index];
          if(old&&["text","rule","cell-fill"].includes(op.kind)&&
            (!op.font||cssFont(op.font)===original[index].getAttribute("font-family"))&&
            JSON.stringify(op)===JSON.stringify(old))continue;
          const el=render123(op);
          if(original[index])original[index].replaceWith(el);else fragment.append(el);
        }
        for(const extra of original.slice(operations.length))extra.remove();
        if(fragment.childElementCount)target.append(fragment);
      }
      if(options.preview)painted123.set(target,operations);
    }

    async function prepareFonts(current)''')
    edit('''        nextPages.replaceChildren(...plan.pages.slice(1).map((operations, index) => {
          const page = yr("svg",''','''        const pages123=plan.pages.slice(1);
        while(nextPages.childElementCount>pages123.length)nextPages.lastElementChild.remove();
        pages123.forEach((operations, index) => {
          const page = nextPages.children[index]||yr("svg",''')
    edit('''          return page;
        }));
        status.textContent = plan.errors[0]''','''          if(page.parentNode!==nextPages)nextPages.append(page);
        });
        status.textContent = plan.errors[0]''')
    return header.replace('</head>','''<style>
.invoice-check93 .rounding123{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:.45em 1em;text-align:left;border-top:1px solid color-mix(in srgb,currentColor 16%,transparent);padding:.7em 0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.invoice-check93 .rounding123 p{margin:0;flex:1 0 100%;text-wrap:pretty}
</style></head>''',1),bundle
