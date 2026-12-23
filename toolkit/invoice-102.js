// Take one snapshot per draft. Reopening or restoring it never re-reads tax defaults.
function invoiceCompanyTax102(company) {
  return {
    smallBusiness: company?.defaultTaxMode === "small-business",
    smallBusinessText: company?.smallBusinessText?.trim() || toolkitInvoiceSmallBusinessText,
  };
}

function invoiceNewTemplate102(source) {
  // Before 0.102 legacy templates carried tax settings. Their saved drafts keep
  // their own historical layout, while selecting one now copies only its design.
  const {defaultTaxMode, smallBusinessText, ...layout} = source || {};
  return layout;
}

function invoiceOrigin102(row, kind, label) {
  const values = ["description","quantity","unit","price","rate"].map(k=>row[k] || "");
  return {kind, label:toolkitInvoiceTextInput(label,130), values};
}
function invoiceOriginName102(row) {
  const origin=row.source102;
  if(!origin || !["data","project"].includes(origin.kind) || !Array.isArray(origin.values))
    return "Eigene Eingabe oder Altbestand";
  const name=origin.kind==="data"?"Data":"Projekt";
  const changed=invoiceOrigin102(row,origin.kind,"").values.some((v,i)=>v!==origin.values[i]);
  return name+" · "+toolkitInvoiceTextInput(origin.label,130)+(changed?" · geändert":" · übernommen");
}

// The stored profile is a snapshot. All further changes stay in this template.
function invoicePalette102(layout) {
  const palette=new Map();
  function add(name,color) {
    if(!validInk101(color))return;
    color=color.toLowerCase();
    if(!palette.has(color))palette.set(color,name);
  }
  for(const s of layout.standard?.swatches || [])add(s.name,s.color);
  add("Akzent",layout.accent);
  add("Schrift",layout.textInk || "#192630");
  add("Tabellenkopf",layout.headerFill || "#fed143");
  add("Papier",layout.pageFill || "#ffffff");
  for(const box of Object.values(layout.editorial?.blocks || {})) add("Textblock",box.color);
  for(const d of layout.editorial?.decorations || []) add("Element",d.color);
  return palette;
}

function invoiceColorField102(wrap,input,caption,current) {
  const unit=Po("div","","invoice-color102");
  wrap.replaceWith(unit);
  const open=Po("button","Palette","invoice-open102");
  open.type="button";
  open.setAttribute("aria-label","Palette für "+caption);
  open.setAttribute("aria-expanded","false");
  const colors=Po("div","","invoice-swatches102");
  colors.hidden=true;
  colors.id="invoice-colors-"+$e();
  colors.setAttribute("role","group");
  colors.setAttribute("aria-label","Vorlagenfarben für "+caption);
  open.setAttribute("aria-controls",colors.id);
  unit.append(wrap,open,colors);
  function close(){
    colors.hidden=true;
    open.setAttribute("aria-expanded","false");
    open.textContent="Palette";
  }
  unit.addEventListener("keydown",event=>{
    if(event.key!=="Escape"||colors.hidden)return;
    event.preventDefault();
    event.stopPropagation();
    close();open.focus();
  });
  open.onclick=()=>{
    if(!colors.hidden){close();return}
    colors.replaceChildren();
    for(const [color,name] of invoicePalette102(current())){
      const swatch=Po("button","","invoice-swatch102");
      swatch.type="button";
      swatch.style.setProperty("--invoice-swatch102",color);
      swatch.title=name+" · "+color;
      swatch.setAttribute("aria-label",swatch.title);
      swatch.setAttribute("aria-pressed",String(input.value===color));
      swatch.onclick=()=>{
        input.value=color;
        input.dispatchEvent(new Event("input",{bubbles:true}));
        input.dispatchEvent(new Event("change",{bubbles:true}));
        close();open.focus({preventScroll:true});
      };
      colors.append(swatch);
    }
    open.textContent="Schließen";
    open.setAttribute("aria-expanded","true");
    colors.hidden=false;
  };
}
