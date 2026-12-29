"""Linked source rows in editable drafts. Issued invoices expose a read-only comparison."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def read(name):return (root/name).read_text(encoding="utf-8")
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError((key,bundle.count(key)))
        bundle=bundle.replace(key,replacement)

    hook="function invoiceOrigin102(row, kind, label) {"
    edit(hook,read("invoice-111.js")+"\n"+hook)
    hook="  function renderIssued(record) {"
    edit(hook,read("invoice-111-editor.js")+"\n"+hook)
    edit("    sidebar.append(metadata, history);",'''    sidebar.append(metadata);
    const sources111=Po("section","","invoice-issued-sources111");
    record.form.items.forEach((item,index)=>invoiceReview111(sources111,item,index,null));
    if(sources111.children.length){
      sources111.prepend(Po("h3","Data-Quellen"));
      sidebar.append(sources111);
    }
    sidebar.append(history);''')
    hook="        row.dataset.invoiceDraftLine = String(index + 1);"
    edit(hook,hook+'''
        invoiceReview111(row,item,index,async (next,d)=>{
          await editable111(entry,form);
          if(!d.open||form.items[index]!==item)return;
          if(toolkitInvoiceRate(next.rate)!==toolkitInvoiceRate(item.rate)){
            delete item.taxMode;delete item.taxReason;
          }
          Object.assign(item,next);renderLines();change();
          items.children[index]?.querySelector("[data-source111]")?.focus();
        });''')
    edit('  const sums=new Map(),money=toolkitInvoiceMoney;', '  const sums=new Map(),individual111=new Map(),money=toolkitInvoiceMoney;')
    hook='    const share=vat(sums.get(rate))-vat(sums.get(rate)-cents);'
    edit(hook,hook+'\n    individual111.set(rate,(individual111.get(rate)||0n)+vat(cents));')
    hook='    groups.push(money(Number(base))+" × "+String(rate/100).replace(".",",")+" % = "+money(Number(vat))+" USt.");'
    edit(hook,'''    const delta=vat-individual111.get(rate);
    groups.push(money(Number(base))+" × "+String(rate/100).replace(".",",")+" % = "+money(Number(vat))+" USt. · Rundungsdifferenz zur Einzelsteuer "+(delta>0n?"+":"")+money(Number(delta)));''')
    edit('Optional sind Einheit vor dem Preis und USt. in Prozent danach.', 'Optional sind Einheit vor dem Preis und USt. in Prozent danach. Bei vier Spalten ist ein Zahlenwert in der dritten Spalte der Preis, Text ist die Einheit.')
    edit('rows.length+" Positionen · "+toolkitInvoiceMoney(toolkitInvoiceTotals({...form,items:rows}).gross)', 'rows.length+(rows.length===1?" Position · ":" Positionen · ")+toolkitInvoiceMoney(toolkitInvoiceTotals({...form,items:rows}).gross)')
    edit('Die Werte werden einmalig übernommen.', 'Eingefügte Werte werden einmalig übernommen. Verknüpfte Zeilen kannst du vor jeder Änderung prüfen.')
    edit('if(/^(leistung|beschreibung|artikel)$/i.test(lines[0]?.[0])&&/^menge$/i.test(lines[0]?.[1]))lines.shift();',
         'const skip=invoiceHeader111(lines[0]);if(skip)lines.shift();')
    start=bundle.index('        const rows=lines.map((cells,i)=>{',bundle.index('const fromData93='))
    end=bundle.index('        return {rows,replace};',start)
    bundle=bundle[:start]+'        const rows=linkedRows(lines,skip);\n'+bundle[end:]
    start=bundle.index('      cancel.onclick=()=>d.close();',bundle.index('const fromData93='))
    end=bundle.index('      inspect();\n    };',start)+len('      inspect();\n')
    bundle=bundle[:start]+read("invoice-111-import.js")+bundle[end:]
    return header.replace("</head>","<style>\n"+read("invoice-111.css")+"\n</style></head>",1),bundle
