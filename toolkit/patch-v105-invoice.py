"""Always expose design choices and keep seller, template and draft distinct."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f'Invoice 105 anchor {bundle.count(key)}: {key[:88]}')
        bundle = bundle.replace(key, replacement)

    # A draft previously hid the entire inspector until a paper object was
    # selected. Keep the global disclosure available, drop only selection fields.
    edit('          inspector.hidden = !key;', '''          inspector.toggleAttribute("data-invoice-box105", Boolean(key));
          if(!key) controls.querySelector(".invoice-editorial-box-fields")?.remove();''')
    edit('      inspector.hidden = true;\n      controls.replaceChildren();',
         '''      inspector.hidden = false;
      inspector.removeAttribute("data-invoice-box105");
      controls.replaceChildren();''')
    edit('      master.append(Po("summary", "Farben, Schrift und Logo"), controls);',
         '''      const design105=Po("summary","","invoice-summary105");
      design105.append(kv("palette","invoice-action-glyph"),
        Po("span","Farben, Schriften und Logo"));
      master.append(design105,controls);''')
    edit('      const profiles=aE();\n      choice(controls,"Designstandard anwenden","standard102","",',
         '''      const profiles=aE();
      const saved105=layout.standard;
      const profileInput105=choice(controls,"Designstandard anwenden","standard102","",''')
    edit('        [["","Farben und Schriften auswählen …"],...profiles.map(p=>[p.id,p.name])],id=>{',
         '''        [["",saved105?saved105.name+" · Basis":"Standard auswählen …"],...profiles.map(p=>[p.id,p.name])],id=>{''')
    edit('      const standardBase=layout.standard;', '''      profileInput105.options[0].disabled=true;
      if(options.inspectorHost||!saved105)controls.append(Po("small",options.inspectorHost?
        "Änderungen gelten nur für diese Rechnung.":"Der Standard liefert die Farben und Schriften der Vorlage.","invoice-base102"));
      const standardBase=layout.standard;''')
    edit('        const note=Po("small","Basis · "+standardBase.name+" · Titel "+faceName(title)+" · Text "+faceName(layout.font),"invoice-base102");',
         '''        const note=Po("small","Titel · "+faceName(title)+"\\nText · "+faceName(layout.font),"invoice-base102 invoice-fonts105");''')
    edit('      choice(controls, "Dokumentschrift", "font", layout.font, fonts, font => update({font}));',
         '''      choice(controls, "Dokumentschrift", "font", layout.font, fonts, font => {
        update({font});
        const note=controls.querySelector(".invoice-fonts105");
        if(note){
          const face=key=>key==="Custom"?layout.customFont?.name:key;
          note.textContent="Titel · "+face(layout.editorial?.blocks.title.font||font)+"\\nText · "+face(font);
        }
      });''')

    # Some standards only define indexed colors. Include all of those plus
    # the original template palette even when a draft has local overrides.
    edit('function invoicePalette102(layout) {','function invoicePalette102(layout,original) {')
    edit('  add("Akzent",layout.accent);','''  for(const [index,color] of (layout.standard?.colors||[]).entries())add("Standard "+(index+1),color);
  add("Akzent",layout.accent);''')
    edit('  return palette;\n}\n\nfunction invoiceColorField102(wrap,input,caption,current) {',
         '''  if(original && original!==layout)for(const [color,name] of invoicePalette102(original))add("Vorlage · "+name,color);
  return palette;
}

function invoiceColorField102(wrap,input,caption,current,original) {''')
    edit('for(const [color,name] of invoicePalette102(current()))','for(const [color,name] of invoicePalette102(current(),original))')
    edit('    function field(parent, label, name, input, value, change) {',
         '''    const paletteOrigin105=layout;
    function field(parent, label, name, input, value, change) {''')
    edit('invoiceColorField102(wrap,input,label,()=>layout);','invoiceColorField102(wrap,input,label,()=>layout,paletteOrigin105);')
    edit('  const open=Po("button","Palette","invoice-open102");',
         '''  const open=Po("button","","invoice-open102");
  open.append(kv("palette","invoice-action-glyph"));
  open.title="Vorlagenfarben für "+caption;
  input.title="Eigene Farbe für "+caption;
  const tint105=()=>input.style.setProperty("--invoice-chip105",input.value);
  input.addEventListener("input",tint105);
  tint105();''')
    edit('    open.textContent="Palette";','''    open.title="Vorlagenfarben für "+caption;
    open.replaceChildren(kv("palette","invoice-action-glyph"));
    open.setAttribute("aria-label","Palette für "+caption);''')
    edit('    open.textContent="Schließen";','''    open.title="Palette schließen";
    open.replaceChildren(kv("x","invoice-action-glyph"));
    open.setAttribute("aria-label","Palette für "+caption+" schließen");''')
    edit('    if(!colors.hidden){close();return}\n    colors.replaceChildren();',
         '''    if(!colors.hidden){close();return}
    const previous=unit.closest(".invoice-editorial-inspector")?.querySelector(".invoice-open102[aria-expanded=true]");
    if(previous && previous!==open)previous.click();
    colors.replaceChildren();''')
    edit('      colors.append(swatch);','''      colors.append(swatch);
      if(input.value===color)swatch.dataset.chosen105="";''')
    edit('    colors.hidden=false;\n  };\n}', '''    colors.hidden=false;
    (colors.querySelector("[data-chosen105]")||colors.firstElementChild)?.focus({preventScroll:true});
  };
}''')
    edit('  add("Tabellenkopf",layout.headerFill || "#fed143");',
         '''  add("Tabellenkopf",layout.headerFill || invoiceHeaderColor105(layout));''')
    edit('function invoicePalette102(layout,original) {',
         '''function invoiceHeaderColor105(layout){
  const style=toolkitTableDefaultStyle("invoice-template",layout.standard);
  const fill=toolkitResolveTableCell(style,"invoice-template",0,true).fill;
  return validInk101(fill)?fill:layout.pageFill||"#ffffff";
}
function invoicePalette102(layout,original) {''')
    edit('["headerFill","Tabellenkopf","#fed143"]','["headerFill","Tabellenkopf",invoiceHeaderColor105(layout)]')

    # Keep historical invoice notices intact. Seller details stay in the
    # issuing business, local changes in the draft and new styles tax-free.
    edit('case "companies": return short([record.city, record.vatId || record.taxNumber]);',
         '''case "companies": return short([record.defaultTaxMode==="small-business"?"Kleinunternehmerregelung (§ 19 UStG)":"Umsatzsteuer je Position",record.city,record.vatId||record.taxNumber]);''')
    edit('["project", "Projekt"], ["template", "Layout"],','["project", "Projekt"], ["template", "Rechnungsvorlage"],')
    edit('    taxBox101.append(tax,taxBase,smallBusinessInput.parentElement,taxReset);',
         '''    const taxTitle105=Po("h4","Umsatzsteuer dieser Rechnung");
    taxBase.id="invoice-tax-source105";
    smallBusiness.setAttribute("aria-describedby",taxBase.id);
    taxBox101.append(taxTitle105,tax,taxBase,smallBusinessInput.parentElement,taxReset);''')
    edit('    taxReset.onclick=()=>{', '''    taxReset.prepend(kv("undo","invoice-action-glyph"));
    taxReset.onclick=()=>{''')
    edit('      mode.parentElement.append(Po("small","Gilt für neue Rechnungen. Bestehende Belege bleiben unverändert.","invoice-base102"));',
         '''      mode.parentElement.append(Po("small","Du kannst die Vorgabe pro Rechnung ändern. Bestehende Belege bleiben unverändert.","invoice-base102"));''')
    edit('      mode.addEventListener("change",sync);', '''      mode.addEventListener("change",sync);
      const showOutput105=()=>{
        const rendered=toolkitInvoiceSmallBusinessNotice({smallBusinessText:notice.value});
        output105.hidden=rendered===notice.value.trim();
        output105.textContent=output105.hidden?"":"Auf der Rechnung steht zusätzlich der gesetzliche Hinweis. "+toolkitInvoiceSmallBusinessText;
      };
      const output105=Po("small","","invoice-base102");
      output105.setAttribute("role","status");
      wrap.append(output105);
      notice.addEventListener("input",showOutput105);
      showOutput105();''')
    edit('    navigation.append(bar, overview);', '''    overview.setAttribute("aria-label","Übersicht");
    overview.title="Übersicht";
    navigation.append(bar, overview);''')
    css=(root/"invoice105.css").read_text()
    return header.replace('</head>',f'<style id="invoice105">{css}</style></head>'),bundle
