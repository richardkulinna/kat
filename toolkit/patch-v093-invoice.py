"""Cent-accurate invoice review, shared by draft, print and issuance."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    edit('function toolkitValidateInvoice(form, today) {',r'''
// Rebuild group totals from the original decimal inputs, independently of
// the formatted invoice. VAT is rounded once per rate, never per row.
function auditInvoice93(form,total) {
  const sums=new Map(),money=toolkitInvoiceMoney;
  let net=0n,tax=0n;
  const rows=form.items.map((row,i)=>{
    const exact=BigInt(toolkitInvoiceUnits(row.price))*BigInt(toolkitInvoiceUnits(row.quantity));
    const rate=form.smallBusiness?0:toolkitInvoiceRate(row.rate);
    const cents=exact/100n+(exact%100n>=50n?1n:0n);
    if(cents!==BigInt(total.lines[i].net)||rate!==Math.round(total.lines[i].rate*100))
      throw Error("Position "+(i+1)+" ist nicht konsistent. Bitte prüfe Menge, Preis und Steuersatz.");
    sums.set(rate,(sums.get(rate)||0n)+cents);
    net+=cents;
    const precise=exact/10000n+","+String(exact%10000n).padStart(4,"0")+" €";
    return row.quantity+" × "+row.price+" € = "+(exact%100n?precise+" → ":"")+money(Number(cents));
  });
  const groups=[];
  for(const [rate,base] of sums){
    const unrounded=base*BigInt(rate);
    const vat=unrounded/10000n+(unrounded%10000n>=5000n?1n:0n);
    const group=total.groups.find(g=>Math.round(g.rate*100)===rate);
    if(!group||BigInt(group.tax)!==vat||BigInt(group.net)!==base)throw Error("Summen der Steuergruppe prüfen.");
    tax+=vat;
    groups.push(money(Number(base))+" × "+String(rate/100).replace(".",",")+" % = "+money(Number(vat))+" USt.");
  }
  if(total.groups.length!==sums.size||total.lines.length!==rows.length||net!==BigInt(total.net)||tax!==BigInt(total.tax)||net+tax!==BigInt(total.gross))
    throw Error("Netto, Umsatzsteuer und Brutto stimmen nicht überein.");
  return {rows,groups};
}
function toolkitValidateInvoice(form, today) {''')
    edit('  if (total.gross <= 0) throw new Error("Der Rechnungsbetrag muss größer als 0 € sein.");',
         '  auditInvoice93(form,total);\n  if (total.gross <= 0) throw new Error("Der Rechnungsbetrag muss größer als 0 € sein.");')
    edit('    if (deadline) confirmation.push(','''    for(const message of auditInvoice93(form,total).groups) confirmation.push({message});
    if (deadline) confirmation.push(''')
    edit('    function refreshTotals() {\n      let gross;',r'''
    const check93=Po("details","","invoice-check93");
    const title93=Po("summary","Rundung und Steuer prüfen");
    const body93=Po("div");
    check93.append(title93,body93);
    function review93(){
      body93.replaceChildren();
      function link(label,i,key){
        const button=Po("button",label);
        button.type="button";
        button.onclick=()=>{
          preview.deselect();
          const selector=key==="rate"?".invoice-line-tax-custom:not([hidden]) input, [data-invoice-tax-rate]":
            key==="taxReason"?".invoice-line-tax-reason input":'[data-toolkit-comment-invoice-column="'+key+'"]';
          const row=items.children[i];
          const target=key==="rate"?row.querySelector(".invoice-line-tax-custom:not([hidden]) input")||row.querySelector("[data-invoice-tax-rate]"):row.querySelector(selector);
          target?.focus({preventScroll:true});
          target?.scrollIntoView({block:"center"});
        };
        body93.append(button);
      }
      const {missing,total}=toolkitInvoiceDraftReview(form);
      for(const field of Object.values(missing)){
        const [,index,key]=field.field.split(".");
        if(field.field.startsWith("items."))link(field.label+" · "+field.text,Number(index),key);
      }
      if(!total||!total.gross){
        if(!body93.childElementCount)link(missing.gross?.text||"Positionen prüfen",0,"price");
        return;
      }
      const {rows,groups}=auditInvoice93(form,total);
      body93.append(Po("p","Netto je Position auf Cent gerundet. Ab einem halben Cent wird aufgerundet."));
      rows.forEach((text,i)=>link((i+1)+" · "+text,i,"price"));
      body93.append(Po("p",form.smallBusiness?"Kleinunternehmerregelung · keine Umsatzsteuer":"Die Steuer wird je Steuersatz auf die Summe der Nettobeträge gerundet."));
      for(const text of groups)body93.append(Po("strong",text));
    }
    check93.ontoggle=()=>{if(check93.open)review93()};
    function refreshTotals() {
      if(check93.open)review93();
      let gross;''')
    edit('    lineSection.append(lineHead, items, totals);','    lineSection.append(lineHead, items, totals,check93);')
    edit('        renderTotals(calculated);','        renderTotals(calculated);\n        title93.textContent="Rundung und Steuer prüfen";')
    edit('catch { totals.textContent = "Ergänze die Positionen, um den Gesamtbetrag zu berechnen."; }',
         'catch { title93.textContent="Positionen prüfen"; totals.textContent = "Ergänze die Positionen, um den Gesamtbetrag zu berechnen."; }')
    edit('    function exportDraft() {','''    function checkDraft93(){
      const review=toolkitInvoiceDraftReview(form);
      if(review.total)auditInvoice93(form,review.total);
      else check93.open=true;
    }
    function exportDraft() {
      checkDraft93();''')
    edit('    function printDraft() {','    function printDraft() {\n      checkDraft93();')
    edit('      iconAction("Rechnung ausstellen", "receipt-text", () => issue(entry, exportDraft), "primary"));',
         '''      iconAction("Rechnung ausstellen", "receipt-text", () => {
        checkDraft93();
        if(check93.open)check93.scrollIntoView({block:"center"});
        return issue(entry, exportDraft);
      }, "primary"));''')
    header=header.replace("</head>",'''<style>
.invoice-check93{grid-column:1/-1;min-width:0;font-size:.88rem;line-height:1.4}
.invoice-check93 summary{cursor:pointer;padding:.6em 0;font-weight:600}
.invoice-check93>div{display:grid;gap:.45em}
.invoice-check93 p{margin:.25em 0}
html body .invoice-check93 button{justify-content:flex-start;white-space:normal;height:auto;text-align:left;background:transparent;overflow-wrap:anywhere;line-height:1.4;padding:.45em .6em}
.invoice-check93 button:is(:hover,:focus-visible){outline:1px solid currentColor}
</style></head>''')
    return header,bundle
