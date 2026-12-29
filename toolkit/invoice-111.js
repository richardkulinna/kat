// Reuse Data's existing linked-source registry. Opening a dialog never persists a sheet.
// Native windows exchange the selection only within the same Toolkit profile.
const invoiceKeys111=["description","quantity","unit","price","rate"];
const invoiceLabels111=["Leistung","Menge","Einheit","Preis netto (€)","USt. (%)"];
const invoiceHeader111=cells=>/^(leistung|beschreibung|artikel)$/i.test(cells?.[0])&&/^menge$/i.test(cells?.[1]);
function invoiceLink111(item){
  const link=item.source102?.link;
  const range=typeof link?.range==="string"&&Hh(link.range);
  return xE(link?.id)&&range&&range.top===range.bottom&&range.right-range.left>=2&&range.right-range.left<=4?link:null;
}
function invoiceRow111(cells,i,link){
  const [description,quantity]=cells;
  // Four columns are either [unit, price] or [price, rate].
  const noUnit=cells.length===3||(cells.length===4&&/^[+–−-]?[\d.,\s]+€?$/.test(cells[2]));
  const unit=noUnit?"Stk.":cells[2];
  const price=(cells[noUnit?2:3]||"").replace(/\s*€$/,"");
  const rate=(cells[noUnit?3:4]||"19").replace(/\s*%$/,"");
  if(cells.length<3||cells.length>5||!description||description.length>260||!unit||unit.length>24||!(toolkitInvoiceUnits(quantity)>0)||!(toolkitInvoiceUnits(price)>=0)||!Number.isInteger(toolkitInvoiceRate(rate))||rate.length>6)
    throw Error("Zeile "+(i+1)+" prüfen. Nutze drei bis fünf Spalten und Zahlen ohne Tausendertrennzeichen.");
  const row={description,quantity,unit,price,rate};
  row.source102=invoiceOrigin102(row,"data",link?link.title+" · "+link.range:"Importposition "+(i+1));
  if(link)row.source102.link=link;
  return row;
}
function invoiceSelection111(){
  const text=selectedInvoiceRows93?.();
  if(!text||!ve||!xE(ve.linkId))return null;
  const {left,right,top}=toolkitDataSelection(ve).bounds;
  return {id:ve.linkId,title:ve.title,text,left,right,top};
}
function invoiceColumns111(source){
  if(!source)return [];
  const offsets=[];
  source.text.split("\n").forEach((line,i)=>{
    if(line.trim())offsets.push(i);
  });
  return offsets;
}
async function invoiceCommitSource111(source){
  if(JSON.stringify(source)!==JSON.stringify(invoiceSelection111()))throw Error("Die Auswahl in Data hat sich geändert. Öffne den Import erneut.");
  const sheet=ve;
  await Kye(sheet);
  if(JSON.stringify(source)!==JSON.stringify(invoiceSelection111()))throw Error("Bitte prüfe die geänderte Auswahl in Data erneut.");
}
const invoiceRequests111=new Map();
const invoiceOffers111=new Map();
function invoiceRequest111(action,token,receive){
  const request=$e();
  const end=()=>invoiceRequests111.delete(request);
  invoiceRequests111.set(request,receive);
  hre?.postMessage({invoice111:action,request,token});
  return end;
}
hre?.addEventListener("message",async({data})=>{
  const {invoice111,request,token}=data??{};
  if(!invoice111||!xE(request))return;
  if(invoice111==="reply"){invoiceRequests111.get(request)?.(data);return}
  if(invoice111==="query"){
    const selection=invoiceSelection111();
    if(!selection)return;
    const token=$e();
    invoiceOffers111.set(token,selection);
    setTimeout(()=>invoiceOffers111.delete(token),120000);
    hre.postMessage({invoice111:"reply",request,token,selection});
  }else if(invoice111==="commit"&&invoiceOffers111.has(token)){
    let error;
    try{await invoiceCommitSource111(invoiceOffers111.get(token))}
    catch(e){error=e.message}
    hre.postMessage({invoice111:"reply",request,error});
  }
});
function invoiceConnect111(source,token){
  if(!token)return invoiceCommitSource111(source);
  return new Promise((resolve,reject)=>{
    const stop=invoiceRequest111("commit",token,result=>{
      clearTimeout(timer);stop();
      if(result.error)reject(Error(result.error));else resolve();
    });
    const timer=setTimeout(()=>{stop();reject(Error("Data antwortet nicht. Öffne die Tabelle und starte den Import erneut."))},5000);
  });
}
async function invoiceRead111(link){
  await UY.data;
  const local=W8?.state(link.id);
  if(!local)await XF(link.id,true);
  const source=local||Mwt(link.id);
  if(!source)throw Error("Die verknüpfte Tabelle ist nicht verfügbar. Die Rechnung bleibt unverändert.");
  const {top,left,right}=Hh(link.range),cells=[];
  for(let col=left;col<=right;col++)cells.push(_a(source.calculate(top,col)).trim());
  return invoiceRow111(cells,top,link);
}
