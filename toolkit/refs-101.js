// Matching and enrichment for RIS and BibTeX use one shared batch index.
// A provider can add absent fields, never overwrite a local value or a deletion.
function fields101(record) {
  return Array.isArray(record?.manual101) ? record.manual101.filter(k =>
    typeof k==="string" && (Bat.includes(k)||k==="author"||k==="issued")) : [];
}
function protect101(record,previous) {
  const keys=new Set(fields101(previous));
  for (const key of [...Bat,"author","issued"]) {
    if (JSON.stringify(record.csl[key])!==JSON.stringify(previous?.csl?.[key])) keys.add(key);
  }
  if(keys.size)record.manual101=[...keys];
  return record;
}
function enrich101(record,incoming) {
  const local=record.csl, locked=new Set(fields101(record)), next={...local};
  for (const [k,v] of Object.entries(ZE(incoming,record.id))) {
    if (k==="id" || locked.has(k)) continue;
    if (!local[k] || (k==="type" && local.type==="document" && v!=="document") ||
        (k==="title" && v!==incoming.URL && (local.title===local.URL ||
          local.title===local.ISBN || (fb(local)&&p6(local.title)===fb(local))))) next[k]=v;
  }
  return next;
}
function isbnKey101(c) {
  const isbn=toolkitReferenceVerifyIsbn(c.ISBN);
  return isbn&&toolkitReferenceVerifyIsbnKey(isbn);
}
// Only retain edits across updates of the same publication, never transfer
// a previous work's page numbers or metadata into a different work.
function keepEdits101(record,merged) {
  const old=record.csl;
  const sameDOI=fb(old)&&fb(old)===fb(merged);
  const sameISBN=isbnKey101(old)&&isbnKey101(old)===isbnKey101(merged);
  if((fb(old)&&fb(merged)&&!sameDOI) ||
      (isbnKey101(old)&&isbnKey101(merged)&&!sameISBN))return false;
  if(!sameDOI&&!sameISBN&&(!old.title||p6(old.title)!==p6(merged.title)))return false;
  for(const field of fields101(record)){
    if(old[field]===undefined)delete merged[field];
    else merged[field]=old[field];
  }
  return true;
}
function sourceKeys101(c) {
  const doi=toolkitReferenceVerifyDoi(c.DOI),isbn=isbnKey101(c);
  const names=(c.author||[]).map(a=>[p6(a.literal||a.family),p6(a.given)]);
  const keys=[];
  if(doi)keys.push(["DOI",doi]);
  if(c.type==="book"&&isbn)keys.push(["ISBN",isbn]);
  if(names.length&&names.every(a=>a[0])&&Bl(c)&&p6(c.title).length>=5)
    keys.push(["Titel, Autor und Jahr",JSON.stringify([p6(c.title),names,Bl(c)])]);
  return keys;
}
function sourceIndex101() {
  const byKey=new Map(), reasons=new Set();
  function add(record) {
    for(const pair of sourceKeys101(record.csl)){
      const key=JSON.stringify(pair);
      if(!byKey.has(key))byKey.set(key,new Set());
      byKey.get(key).add(record.id);
    }
  }
  for(const record of fa())add(record);
  function match(c,changes) {
    for (const pair of sourceKeys101(c)) {
      const ids=byKey.get(JSON.stringify(pair));
      if(!ids)continue;
      if(ids.size!==1)return null;
      const id=ids.values().next().value;
      const record=changes.get(id)?.item||ou.get(id);
      const old=record?.csl;
      if(!old)return null;
      if(fb(c)&&fb(old)&&fb(c)!==fb(old))return null;
      const isbn=x=>isbnKey101(x)||p6(x.ISBN).replace(/[-\s]/g,"");
      if(isbn(c)&&isbn(old)&&isbn(c)!==isbn(old))return null;
      if(pair[0]!=="DOI"){
        if(c.type!==old.type&&![c.type,old.type].includes("document"))return null;
        for(const field of ["edition","page","volume","issue","container-title","URL"])
          if(c[field]&&old[field]&&p6(c[field])!==p6(old[field]))return null;
        if(Bl(c)&&Bl(old)&&Bl(c)!==Bl(old))return null;
      }
      reasons.add(pair[0]);
      return record;
    }
  }
  return {match,add,reasons};
}
