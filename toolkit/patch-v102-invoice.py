"""Company VAT, template swatches and per-line source/rounding information."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError((key,bundle.count(key)))
        bundle=bundle.replace(key,replacement)
    def before(key,extra):
        edit(key,extra+key)
    def after(key,extra):
        edit(key,key+extra)

    before('const toolkitInvoiceKey = "invoice-register-v1";',(root/'invoice-102.js').read_text())
    # The master schema also validates register backups and draft link snapshots.
    before('    ["Steuern und Register", [','''    ["Umsatzsteuer für neue Rechnungen", [
      ["defaultTaxMode", "Besteuerung", "", 16, [
        ["regular","Umsatzsteuer je Position"], ["small-business","Kleinunternehmerregelung (§ 19 UStG)"],
      ]],
      ["smallBusinessText","Hinweis auf der Rechnung","",230],
    ]],
''')
    edit('const input = Po(isSelect ? "select" : "input");\n      let defaultValue = source?.[key];',
         '''const input = Po(isSelect ? "select" : key==="smallBusinessText" ? "textarea" : "input");
      let defaultValue = source?.[key];''')
    edit('''        input.type = type ?? "text";
        input.placeholder = placeholder;
        input.maxLength = limit;''','''        if(key==="smallBusinessText"){
          input.rows=4;
          defaultValue ||= toolkitInvoiceSmallBusinessText;
        }else input.type = type ?? "text";
        input.placeholder = placeholder;
        input.maxLength = limit;''')
    before('      const logoGroup = group("Firmenlogo");','''      const mode=controls.get("defaultTaxMode");
      const notice=controls.get("smallBusinessText");
      const wrap=notice.parentElement;
      const sync=()=>{wrap.hidden=mode.value!=="small-business"};
      mode.addEventListener("change",sync);
      sync();
      // Earlier versions stored text in layouts. Only copy it on explicit choice.
      const legacy=available("templates").filter(t=>t.layout?.smallBusinessText?.trim() &&
        t.layout.smallBusinessText!==toolkitInvoiceSmallBusinessText);
      if(legacy.length){
        const copy=Po("select");
        copy.setAttribute("aria-label","Hinweis aus früherer Vorlage übernehmen");
        copy.append(new Option("Früheren Hinweis übernehmen …",""));
        for(const t of legacy)copy.append(new Option(t.name,t.id));
        copy.onchange=()=>{
          const old=legacy.find(t=>t.id===copy.value);
          copy.value="";
          if(!old)return;
          notice.value=old.layout.smallBusinessText;
          notice.dispatchEvent(new Event("input",{bubbles:true}));
          notice.focus();
        };
        wrap.after(copy);
        copy.hidden=wrap.hidden;
        mode.addEventListener("change",()=>{copy.hidden=wrap.hidden});
      }
      mode.parentElement.append(Po("small","Gilt für neue Rechnungen. Bestehende Belege bleiben unverändert.","invoice-base102"));
''')
    edit('    const last = [...register.records].sort((a, b) => b.modified - a.modified)[0]?.form ?? {};\n','')
    edit('      smallBusiness: last.smallBusiness ?? false, correctsId: "",',
         '      ...invoiceCompanyTax102(company), correctsId: "",')
    edit('      const form = {...sample, smallBusiness: current.defaultTaxMode === "small-business", links: {company, template: {layout: current}}};',
         '      const form = {...sample, ...invoiceCompanyTax102(company), links: {company, template: {layout: current}}};')
    edit('''        choice(textControls, "Umsatzsteuer der Vorlage", "defaultTaxMode", layout.defaultTaxMode,
          [["", "Einstellung der Rechnung übernehmen"], ["regular", "Einzelne Positionen versteuern"], ["small-business", "Kleinunternehmerregelung (§ 19 UStG)"]],
          defaultTaxMode => update({defaultTaxMode}));
''','')
    edit('          ["smallBusinessText", "Kleinunternehmerhinweis", toolkitInvoiceSmallBusinessText, 230],\n','')
    edit('''    defaultTaxMode: ["regular", "small-business"].includes(layout?.defaultTaxMode) ? layout.defaultTaxMode : "",
    smallBusinessText: toolkitInvoiceTextInput(layout?.smallBusinessText, 230),''','''    ...(layout?.smallBusinessText && {smallBusinessText:toolkitInvoiceTextInput(layout.smallBusinessText,230)}),''')
    before('          delete form.invoiceLayout;\n          delete form.invoiceOriginalGeometry;', '''          // Freeze a previous invoice's note before changing its appearance.
          form.smallBusinessText ??= toolkitInvoiceDraftLayout(form).smallBusinessText ||
            invoiceCompanyTax102(links.company).smallBusinessText;
''')
    edit('''        if (relation === "template" && detail.layout?.defaultTaxMode) {
          form.smallBusiness = detail.layout.defaultTaxMode === "small-business";
          smallBusiness.checked = form.smallBusiness;
          renderLines();
        }''','''        if (relation === "template") links.template.layout=invoiceNewTemplate102(detail.layout);
        if (relation === "company") restoreCompanyTax102(detail);''')
    edit('''    taxBox101.append(tax,smallBusinessInput.parentElement);''','''    const taxBase=Po("small","","invoice-base102");
    const taxReset=Po("button","Unternehmensvorgabe übernehmen");
    taxReset.type="button";
    function restoreCompanyTax102(company){
      Object.assign(form,invoiceCompanyTax102(company));
      smallBusiness.checked=form.smallBusiness;
      renderLines();
    }
    function showTaxSource102(){
      const company=form.links?.company;
      const defaults=invoiceCompanyTax102(company);
      const changed=Boolean(form.smallBusiness)!==defaults.smallBusiness ||
        !!form.smallBusiness && smallBusinessInput.value!==defaults.smallBusinessText;
      taxBase.textContent=company?
        "Vorgabe von "+company.name+" · "+(defaults.smallBusiness?"§ 19 UStG":"Umsatzsteuer je Position")+
          (changed?" · für diese Rechnung geändert":""):
        "Diese Auswahl gilt nur für diese Rechnung.";
      taxReset.hidden=!company||!changed;
    }
    taxReset.onclick=()=>{
      restoreCompanyTax102(form.links?.company);
      syncNoticeFields();change();smallBusiness.focus();
    };
    smallBusinessInput.addEventListener("input",showTaxSource102);
    taxBox101.append(tax,taxBase,smallBusinessInput.parentElement,taxReset);''')
    after('      smallBusinessInput.parentElement.hidden = !form.smallBusiness;', '\n      showTaxSource102();')
    # Same notice in XML and PDF, with the older independent XML engine fallback.
    edit('''  const hasCustomExemption = form.smallBusinessText?.trim() ||
    typeof toolkitInvoiceDraftLayout === "function" && toolkitInvoiceDraftLayout(form).smallBusinessText?.trim();
  const exempt = form.smallBusiness ? (hasCustomExemption && typeof toolkitInvoiceSmallBusinessNotice === "function" ?''',
         '''  const exempt = form.smallBusiness ? (typeof toolkitInvoiceSmallBusinessNotice === "function" ?''')

    # Share the invoice format converter with the existing Standards dialog.
    before('      field(controls, "Akzentfarbe", "accent", color, layout.accent, accent => update({accent}));','''      const profiles=aE();
      choice(controls,"Designstandard anwenden","standard102","",
        [["","Farben und Schriften auswählen …"],...profiles.map(p=>[p.id,p.name])],id=>{
          const profile=profiles.find(p=>p.id===id);
          if(!profile)return;
          setLayout(toolkitInvoiceApplyStandard(layout,profile),true);
          inspector.querySelector('[name="standard102"]')?.focus({preventScroll:true});
        });
      const standardBase=layout.standard;
      if(standardBase){
        const faceName=key=>key==="Custom"?layout.customFont?.name:key;
        const title=layout.editorial?.blocks.title.font || layout.font;
        const note=Po("small","Basis · "+standardBase.name+" · Titel "+faceName(title)+" · Text "+faceName(layout.font),"invoice-base102");
        note.setAttribute("role","status");
        controls.append(note);
      }
''')
    edit('''      wrap.append(Po("span", label), input);
      parent.append(wrap);
      return input;''','''      wrap.append(Po("span", label), input);
      parent.append(wrap);
      if(input.type==="color")invoiceColorField102(wrap,input,label,()=>layout);
      return input;''')
    after('''function toolkitInvoiceApplyStandard(layout, profile) {
  const standard = Xr(profile);
  if (!standard) return layout;''','''
  layout=toolkitInvoiceDefaultEditorialLayout(layout);''')
    edit('''    standard,
    accent,
    font,
    density: standard.leading''','''    standard,
    accent,
    font,
    headerFill:accent, textInk:ink, pageFill:standard.colors[7],
    density: standard.leading''')
    edit('''        font: toolkitInvoiceStandardFont(heading, layout),
        fontSize: Math.min(42, standard.bodySize * (title ? standard.headingScale : 1)),
        color: title ? accent : ink,
        lineHeight: standard.leading,''','''        font: title ? toolkitInvoiceStandardFont(heading, layout) : "",
        color: "",''')
    # Keep physical dimensions and font sizes of the invoice. Updating standards
    # affects the typefaces and palette, not the fit of financial rows.
    edit('    result.editorial = {...layout.editorial, blocks};','''    result.editorial = {...layout.editorial, blocks,
      decorations:layout.editorial.decorations.map(d=>d.type==="text"?{...d,font:"",color:""}:d)};
''')
    # Store only local provenance for each imported line, never link mutable live data.
    after('            Object.assign(row, {description: detail.description, unit: detail.unit, price: detail.rate});',
          '\n            row.source102=invoiceOrigin102(row,"project",detail.name);')
    edit('          return {description,quantity,unit,price,rate};',
         '''          const row={description,quantity,unit,price,rate};
          row.source102=invoiceOrigin102(row,"data","Importposition "+(i+1));
          return row;''')
    edit('''    return row.quantity+" × "+row.price+" € = "+(exact%100n?precise+" → ":"")+money(Number(cents));''',
         r'''    // Allocate the rounded VAT total by consecutive differences. The
    // displayed shares always add up to the exact group total, even for 1-cent rows.
    const vat=base=>(base*BigInt(rate)+5000n)/10000n;
    const share=vat(sums.get(rate))-vat(sums.get(rate)-cents);
    const reason=form.smallBusiness?"§ 19 UStG":rate===0?toolkitInvoiceTaxReason(row):
      toolkitInvoiceRateLabel(rate/100)+" USt. · Anteil "+money(Number(share));
    return invoiceOriginName102(row)+" · "+row.description+"\n"+
      row.quantity+" × "+row.price+" € = "+(exact%100n?precise+" → ":"")+money(Number(cents))+" netto · "+reason;''')
    edit('Die Steuer wird je Steuersatz auf die Summe der Nettobeträge gerundet.',
         'Je Steuersatz zählt die gerundete Steuer der Nettosumme. Der Anteil jeder Position zeigt, wie viel Steuer zu den vorherigen Positionen hinzukommt.')
    header=header.replace('</head>','<style id="invoice102">'+(root/'invoice-102.css').read_text()+'</style></head>')
    return header,bundle
