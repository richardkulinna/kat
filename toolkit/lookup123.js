function invoiceKey123(value){
  return String(value??"").normalize("NFC").trim().replace(/\s+/gu," ").toLocaleLowerCase("de");
}
// One read per linked sheet and one sparse index per key column. Never
// silently use the previous physical row after a sort, deletion or insert.
async function invoiceSources123(form,only){
  await UY.data;
  const linked=form.items.flatMap((item,index)=>{
    const link=invoiceLink111(item);
    return link&&(only===undefined||index===only)?[{item,index,link}]:[];
  });
  const sheets=new Map(),locals=new Map();
  await Promise.all([...new Set(linked.map(row=>row.link.id))].map(async id=>{
    let source=W8?.state(id);
    if(!source){await XF(id,true);source=Mwt(id)}
    if(source){
      sheets.set(id,{source,keys:new Map()});
      const local=W8?.state(id);
      locals.set(id,local&&[local.sheet,local.revision]);
    }
  }));
  function resolve({item,index,link}){
    const sheet=sheets.get(link.id);
    if(!sheet)throw Error("Tabelle nicht verfügbar. Öffne sie in Data.");
    const {source,keys}=sheet,range=Hh(link.range);
    const id=link.key123,column=id?.column??range.left;
    if(!Number.isInteger(column)||column<0||column>=80||id&&column!==range.left-1)
      throw Error("Der Quellbereich ist ungültig. Verknüpfe die Position neu.");
    const key=invoiceKey123(id?id.value:item.source102.values?.[0]);
    if(!key)throw Error("Es fehlt ein Schlüssel. Verknüpfe die Position neu.");
    if(!keys.has(column)){
      const map=new Map();
      for(const location of source.sheet.cells.keys()){
        if(location%80!==column)continue;
        const y=Math.floor(location/80);
        const value=invoiceKey123(_a(source.calculate(y,column)));
        if(value)map.set(value,map.has(value)?-1:y);
      }
      keys.set(column,map);
    }
    const y=keys.get(column).get(key);
    if(y===undefined)throw Error("Schlüssel wurde nicht gefunden. Prüfe die Zeile in Data.");
    if(y===-1)throw Error("Schlüssel mehrfach vorhanden. Verwende eine eindeutige ID in Data.");
    const cells=[];
    for(let x=range.left;x<=range.right;x++)cells.push(_a(source.calculate(y,x)).trim());
    const nextLink={...link,range:fc({...range,top:y,bottom:y})};
    if(!Hh(nextLink.range))throw Error("Die Zeile liegt außerhalb der verknüpfbaren Tabelle.");
    const next=invoiceRow111(cells,y,nextLink);
    const changes=invoiceKeys111.filter(k=>{
      if(k==="rate"&&form.smallBusiness)return false;
      if(["quantity","price","rate"].includes(k))return toolkitInvoiceUnits(item[k])!==toolkitInvoiceUnits(next[k]);
      return item[k]!==next[k];
    });
    const moved=link.range!==nextLink.range;
    return {item,index,link,next,moved,changes};
  }
  const rows=linked.map(row=>{
    try{return resolve(row)}catch(error){return {...row,error:error.message,changes:[]}}
  });
  const current=()=>[...locals].every(([id,old])=>{
    const now=W8?.state(id);
    return old?now?.sheet===old[0]&&now?.revision===old[1]:!now;
  });
  const fingerprint=JSON.stringify(rows.map(r=>[r.index,r.next,r.error]));
  return {rows,current,fingerprint};
}
