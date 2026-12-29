"""One selective Data comparison for editable, single-line and issued invoices."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError(f'Invoice comparison hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    edit('if(bottom-top>=101||right-left<2||right-left>4)return "";',
         'if(bottom-top>=101||right-left<2||right-left>5)return "";')
    edit('Markiere in Data die Spalten Leistung, Menge und Nettopreis.',
         'Markiere in Data die Spalten Leistung, Menge und Nettopreis. Für wiederkehrende Leistungen stelle eine eindeutige ID voran und markiere die Kopfzeile mit. Ohne ID dient die ursprüngliche Leistung als Schlüssel.')
    edit('const skip=invoiceHeader111(lines[0]);if(skip)lines.shift();','''const keyed123=/^(id|schlüssel|artikel[- ]?nr\\.?|positions[- ]?id|sku)$/iu.test(lines[0]?.[0])&&invoiceHeader111(lines[0].slice(1));
        const skip=keyed123||invoiceHeader111(lines[0]);if(skip)lines.shift();''')
    edit('const rows=linkedRows(lines,skip);','const rows=linkedRows(lines,skip,keyed123);')
    edit('function linkedRows(lines,skip){','''function linkedRows(lines,skip,keyed123){
        const stable=new Set();
        for(const row of form.items){
          const link=invoiceLink111(row);
          if(link?.key123)stable.add(JSON.stringify([link.id,link.key123.column,link.key123.value]));
        }''')
    edit('const link=source?{id:source.id,title:source.title,range:fc({...source,top:y,bottom:y})}:null;',
         '''let key123;
          if(keyed123){
            const value=invoiceKey123(cells.shift());
            if(!value||value.length>240)throw Error("Prüfe die ID in Zeile "+(i+1)+".");
            key123={column:source?.left??0,value};
            const key=JSON.stringify([source?.id,key123.column,value]);
            if(stable.has(key))throw Error("Diese ID ist bereits enthalten. Verwende eindeutige IDs.");
            stable.add(key);
          }
          const link=source?{id:source.id,title:source.title,range:fc({...source,left:source.left+Number(keyed123),top:y,bottom:y}),...(key123&&{key123})}:null;''')
    edit('if(link?duplicates.has(identity(link)):values.has(key(row)))',
         'if(link?!keyed123&&duplicates.has(identity(link)):values.has(key(row)))')
    start=bundle.index('async function invoiceRead111(link){')
    end=bundle.index('function invoiceOrigin102(',start)
    bundle=bundle[:start]+(root/'lookup123.js').read_text()+'\n'+bundle[end:]
    start=bundle.index('  function invoiceReview111(row,item,index,apply){')
    end=bundle.index('  function renderIssued(record) {',start)
    bundle=bundle[:start]+(root/'compare123.js').read_text()+'\n'+bundle[end:]
    edit('record.form.items.forEach((item,index)=>invoiceReview111(sources111,item,index,null));',
         'record.form.items.forEach((item,index)=>invoiceReview123(sources111,record.form,index,null));')
    edit('sources111.prepend(Po("h3","Data-Quellen"));',
         'sources111.prepend(Po("h3","Data-Quellen"),compareButton123(record.form,null));')
    edit('lineHead.append(linesTitle,fromData93,add);',
         '''const linked123=compareButton123(form,{entry,refresh(){renderLines();change()}});
    lineHead.append(linesTitle,fromData93,linked123,add);''')
    edit('function renderLines() {\n      items.replaceChildren(...form.items.map((item, index) => {',
         '''function renderLines() {
      linked123.hidden=!form.items.some(invoiceLink111);
      items.replaceChildren(...form.items.map((item, index) => {''')
    start=bundle.index('        invoiceReview111(row,item,index,async (next,d)=>{')
    end=bundle.index('        if (form.items.length > 1)',start)
    bundle=bundle[:start]+'''        invoiceReview123(row,form,index,{entry,refresh(){renderLines();change()}});
'''+bundle[end:]
    return header.replace('</head>','<style>'+(root/'compare123.css').read_text()+'</style></head>',1),bundle
