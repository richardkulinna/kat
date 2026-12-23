// German business-letter details stay on the linked snapshot of the seller.
// A change to a profile must never alter a previously issued document.
const legalForms101 = [
  "Einzelunternehmen","Freiberufler","e.K.","GbR","eGbR","OHG","KG","GmbH & Co. KG",
  "UG (haftungsbeschränkt)","GmbH","gGmbH","AG","KGaA","SE","eG","e.V.","PartG","PartG mbB"
];
function legalSelect101(input, value) {
  input.append(new Option("Rechtsform wählen", ""));
  for (const form of new Set([...legalForms101,...value ? [value] : []])) input.append(new Option(form,form));
  input.value=value;
}
// Keep custom legal forms and historical records editable.
function legalField101(label,input){
  const custom = Po("input");
  custom.type="text";
  custom.maxLength=29;
  custom.placeholder="Rechtsform eintragen";
  custom.setAttribute("aria-label","Eigene Rechtsform");
  custom.hidden=true;
  const other=new Option("Andere eingeben …","__other");
  input.append(other);
  let customOption;
  const sync=()=>{
    if(!customOption){customOption=new Option();input.add(customOption,other)}
    customOption.text=custom.value||"Eigene Rechtsform";
    customOption.value=custom.value;
    customOption.selected=true;
  };
  input.addEventListener("input",()=>{
    if(input.value===other.value){sync();custom.hidden=false;custom.focus()}
    else custom.hidden=input.selectedOptions[0]!==customOption;
  });
  custom.oninput=()=>{sync();input.dispatchEvent(new Event("input",{bubbles:true}))};
  label.after(custom);
}
function subject101(form) {
  return toolkitInvoiceTextInput(form.invoiceType,90).trim() || "Rechnung";
}
function draftTitle101(form){
  return subject101(form)==="Rechnung"?"Rechnungsentwurf":subject101(form)+" · Entwurf";
}
function companyLines101(c) {
  if(!c)return [];
  const label=/^(AG|SE|KGaA)$/i.test(c.legalForm)?"Vorstand":/GmbH|^UG\b/i.test(c.legalForm)?"Geschäftsführung":"Inhaber / Vertretung";
  return [
    [c.seat&&"Sitz: "+c.seat,c.registry].filter(Boolean).join(" · "),
    c.owner&&label+": "+c.owner,
    c.chair&&"Aufsichtsratsvorsitz: "+c.chair,
    c.extraLegal,
    [c.email,c.phone].filter(Boolean).join(" · "),
  ].filter(Boolean);
}
function legalChecks101(form){
  const c=form.links?.company;
  const legal=c?.legalForm?.trim()||"";
  const warnings=[];
  const need=(key,label,text)=>warnings.push({key,label,text});
  if(c && !legal)need("legalForm","Rechtsform","Rechtsform des Unternehmens auswählen.");
  if(c && legal && form.issuerName?.trim()!==toolkitInvoiceJoinName(c).trim())
    need("name","Firmenname","Aussteller und Unternehmensname einschließlich Rechtsform abgleichen.");
  if(c && /^(?:g?GmbH|UG\b.*|AG|SE|KGaA|e\.K\.|eGbR|OHG|KG|GmbH & Co\. KG|PartG.*|eG)$/iu.test(legal)){
    if(!c.seat?.trim())need("seat","Sitz","Sitz oder Niederlassung eintragen.");
    if(!c.registry?.trim()||!/\d/u.test(c.registry))need("registry","Register","Registergericht und Registernummer eintragen.");
  }
  if(c && /GmbH|^UG\b|^(?:AG|SE|KGaA|eG|Einzelunternehmen|Freiberufler)$/iu.test(legal) && !c.owner?.trim())
    need("owner","Vertretung","Vollständige Namen der vertretungsberechtigten Personen eintragen.");
  if(c && /^(AG|SE|KGaA)$/iu.test(legal) && !c.chair?.trim())
    need("chair","Aufsichtsratsvorsitz","Vorsitz des Aufsichtsrats prüfen und eintragen.");
  if(c && legal==="GmbH & Co. KG" && !c.extraLegal?.trim())
    need("extraLegal","Komplementärin","Pflichtangaben zur persönlich haftenden Gesellschaft ergänzen.");
  if(!form.smallBusiness && (/EX$/iu.test(form.taxNumber.trim())||form.items.some(row=>toolkitInvoiceRate(row.rate)===0 && /kleinunternehm|§\s*19\b/iu.test(row.taxReason||"") && row.taxMode!=="solar")))
    need("taxNumber","Steuerbefreiung","Für § 19 die Kleinunternehmerregelung für die ganze Rechnung auswählen.");
  if(form.delivery==="xrechnung" && /abschlag|anzahlung|vorauszahlung|gutschrift|schlussrechnung|endrechnung/iu.test(subject101(form)))
    need("delivery","Rechnungsart","Für diese Sonderart muss die elektronische Rechnung gesondert kodiert werden. Der Standard-XML-Export unterstützt sie nicht.");
  return warnings;
}
function invoiceAdvice101(form){
  const type=subject101(form);
  if(/abschlag|anzahlung|vorauszahlung/iu.test(type))return "Geplante Leistung, Zeitraum und Abschlag genau angeben. Bereits erhaltene Zahlungen mit Datum berücksichtigen.";
  if(/schlussrechnung|endrechnung/iu.test(type))return "Bereits vereinnahmte Teilentgelte und darauf entfallende Steuer gesondert absetzen. Eine Freitextüberschrift erledigt die Verrechnung nicht.";
  if(/gutschrift/iu.test(type))return "Bei einer Gutschrift durch den Leistungsempfänger gelten eigene Voraussetzungen. Abrechnungsvereinbarung und Beteiligte gesondert prüfen.";
  return "";
}
const validInk101=value=>typeof value==="string"&&/^#[a-f0-9]{6}$/i.test(value);
function readableInk101(foreground,background){
  function light(hex){
    return hex.slice(1).match(/../gu).reduce((sum,pair,i)=>{
      const x=parseInt(pair,16)/255;
      return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0);
  }
  if(!validInk101(background)||!validInk101(foreground))return foreground;
  const a=light(foreground),b=light(background);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5?foreground:b>.179?"#000000":"#ffffff";
}
