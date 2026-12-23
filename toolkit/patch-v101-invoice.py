"""Invoice editing, seller details and appearance on the shared preview/PDF plan."""
from pathlib import Path


def apply(header, bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(f'Invoice anchor {bundle.count(key)}: {key[:88]}')
        bundle=bundle.replace(key,replacement)
    def before(key,insert):
        edit(key,insert+'\n'+key)
    def after(key,insert):
        edit(key,key+'\n'+insert)
    before('const toolkitInvoiceKey = "invoice-register-v1";',(root/'invoice-101.js').read_text())
    edit('const toolkitInvoiceSmallBusinessText = "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.";',
         'const toolkitInvoiceSmallBusinessText = "Gemäß § 19 Abs. 1 UStG gilt die Steuerbefreiung für Kleinunternehmer. Umsatzsteuer wird nicht ausgewiesen.";')
    edit('["owner", "Inhaber oder Geschäftsführung", "Mara Beispiel", 130],',
         '''["seat", "Sitz / Niederlassung", "Berlin", 110],
      ["owner", "Inhaber, Geschäftsführung oder Vorstand", "Mara Beispiel", 350],
      ["chair", "Aufsichtsratsvorsitz, falls vorhanden", "Vor- und Nachname", 160],
      ["extraLegal", "Weitere Pflichtangaben", "z. B. Komplementärin einer GmbH & Co. KG", 350],''')
    edit('  return [record.name, record.legalForm].filter(Boolean).join(" ");',
         '''  const legal=record.legalForm?.trim();
  return legal && (record.name||"").trim().toLowerCase().endsWith(" "+legal.toLowerCase()) ?
    record.name : [record.name,legal].filter(Boolean).join(" ");''')
    edit('  const legalName = [linkedName, legalForm].filter(Boolean).join(" ");',
         '  const legalName = toolkitInvoiceJoinName({name:linkedName,legalForm});')
    edit('const isSelect = Array.isArray(type) || Object.hasOwn(toolkitInvoiceMasterTabs, type);',
         'const isSelect = key==="legalForm" || Array.isArray(type) || Object.hasOwn(toolkitInvoiceMasterTabs, type);')
    edit('      if (isSelect) {\n        const options = Array.isArray(type)',
         '''      if (key==="legalForm") legalSelect101(input,defaultValue);
      else if (isSelect) {
        const options = Array.isArray(type)''')
    after('      field.append(Po("span", label), input);\n      parent.append(field);',
         '      if(key==="legalForm")legalField101(field,input);')
    edit('company: ["name", "legalForm", ...toolkitInvoiceAddressFields',
         'company: ["name", "legalForm", "seat", "chair", "extraLegal", ...toolkitInvoiceAddressFields')
    edit('''          const input = Po(Array.isArray(type) ? "select" : "input");
          if (Array.isArray(type)) {''','''          const input = Po(key==="legalForm" || Array.isArray(type) ? "select" : "input");
          if(key==="legalForm")legalSelect101(input,linked[key]);
          else if (Array.isArray(type)) {''')
    after('          input.dataset.invoiceDraftOverride = relation + "." + key;',
          '''          label.append(Po("span", name), input);
          editorFields.append(label);
          if(key==="legalForm")legalField101(label,input);''')
    edit('''            change();
          });
          label.append(Po("span", name), input);
          editorFields.append(label);''','''            change();
          });''')
    edit('      ...[company?.owner, company?.registry, company?.email, company?.phone].filter(Boolean)],',
         '      ...companyLines101(company)],')
    edit('["taxNumber", "Steuernummer oder USt-IdNr.", 36]', '["taxNumber", "Steuernummer, USt-IdNr. oder KU-IdNr.", 36]')
    edit('show("taxNumber", "Steuernummer / USt-IdNr.: " + form.taxNumber)',
         'show("taxNumber", (form.smallBusiness?"Steuernummer / USt-IdNr. / KU-IdNr.: ":"Steuernummer / USt-IdNr.: ") + form.taxNumber)')
    after('function toolkitValidateInvoice(form, today) {',
          '''  const problems=legalChecks101(form);
  if(problems.length)throw Error(problems[0].text);''')
    before('  return {missing, items, total};',
           '  for(const issue of legalChecks101(form))mark(issue.key,issue.label,issue.text);')
    edit('''        editor.querySelector('[data-invoice-field="' + CSS.escape(field) + '"]');''',
         '''        editor.querySelector('[data-invoice-field="' + CSS.escape(field) + '"]') ??
        editor.querySelector('[data-invoice-draft-override="company.' + CSS.escape(field) + '"]');
      if(current)for(let node=current.parentElement;node;node=node.parentElement)if(node.tagName==="DETAILS")node.open=true;''')
    edit('    for(const message of auditInvoice93(form,total).groups) confirmation.push({message});',
         '''    if(!form.smallBusiness)for(const message of auditInvoice93(form,total).groups)confirmation.push({message});
    else confirmation.push({message:toolkitInvoiceSmallBusinessNotice(form)});
    const advice=invoiceAdvice101(form);
    if(advice)confirmation.push({message:advice});
    confirmation.push({message:"Bitte Namen, Anschriften, steuerliche Voraussetzungen und etwaige weitere Pflichtangaben selbst prüfen."});''')
    edit('''  return {title: "Rechnungsentwurf", sections: toolkitInvoiceSections(form, issue, total, draft),''',
         '''  return {title: draftTitle101(form), sections: toolkitInvoiceSections(form, issue, total, draft),''')
    edit('const pdfTitle = structured ? "XRechnung · Lesefassung" : "Rechnung " + number;',
         '''const pdfTitle = structured ? (form.invoiceType?.trim()?subject101(form)+" · ":"")+"XRechnung · Lesefassung" : subject101(form)+" "+number;''')
    edit('    const heading = Po("h2", "Rechnung " + issue.number);',
         '    const heading = Po("h2",subject101(record.form)+" "+issue.number);')
    edit('  const title = snapshot.number ? `Rechnung ${snapshot.number}` : "Rechnungsentwurf";',
         '  const title = snapshot.number ? subject101(form)+" "+snapshot.number : draftTitle101(form);')
    before('      (form.notes !== undefined && (typeof form.notes !== "string" || form.notes.length > 500)) ||',
           '      (form.invoiceType !== undefined && (typeof form.invoiceType!=="string"||form.invoiceType.length>90)) ||')
    after('  const invoiceNote = [',
          '''    form.invoiceType?.trim() && "Rechnungsart: "+subject101(form),
    ...companyLines101(form.links?.company),''')
    edit('    const title = recipient ? "Rechnungsentwurf – " + recipient : "Rechnungsentwurf";',
         '    const title = draftTitle101(snapshot)+(recipient?" – "+recipient:"");')
    edit('        workspace: "pdf", filename: "Rechnungsentwurf.pdf", title: "Rechnungsentwurf", blob: pdf,',
         '        workspace: "pdf", filename: "Rechnungsentwurf.pdf", title: draftTitle101(form), blob: pdf,')
    edit('''      category.append(new Option("Eigene Begründung", ""), new Option("Photovoltaik (§ 12 Abs. 3 UStG)", "solar"));''',
         '''      category.append(new Option("Eigene Begründung", ""), new Option("Kleinunternehmerregelung (§ 19 UStG) · ganze Rechnung","small"),new Option("Photovoltaik (§ 12 Abs. 3 UStG)", "solar"));
      category.dataset.taxReason101="";''')
    edit('      category.addEventListener("change", () => { item.taxMode = category.value; syncTaxFields(); change(); });',
         '''      category.addEventListener("change", () => {
        if(category.value==="small"){
          smallBusiness.checked=true;
          smallBusiness.dispatchEvent(new Event("change",{bubbles:true}));
          smallBusinessInput.focus();
          return;
        }
        item.taxMode=category.value;
        syncTaxFields();change();
      });''')
    edit('      smallBusinessInput.value = form.smallBusinessText ?? layout.smallBusinessText;',
         '''      smallBusinessInput.value = form.smallBusinessText ?? (layout.smallBusinessText||toolkitInvoiceSmallBusinessText);
      taxBox101.dataset.exempt=String(!!form.smallBusiness);''')
    edit('      for(const text of groups)body93.append(Po("strong",text));','      if(!form.smallBusiness)for(const text of groups)body93.append(Po("strong",text));')
    edit('const amounts = Object.entries({net: "Netto", tax: "Umsatzsteuer", gross: "Gesamt"}).map',
         'const amounts = Object.entries(form.smallBusiness?{gross:"Gesamt"}:{net: "Netto", tax: "Umsatzsteuer", gross: "Gesamt"}).map')
    edit('    const smallBusinessInput = noticeField("smallBusinessText", "Kleinunternehmerhinweis", toolkitInvoiceSmallBusinessText, 230);',
         '''    const smallBusinessInput = noticeField("smallBusinessText", "Kleinunternehmerhinweis · gilt für alle Positionen", toolkitInvoiceSmallBusinessText, 230);
    smallBusinessInput.rows=4;
    const taxBox101=Po("div","","tax101");
    taxBox101.append(tax,smallBusinessInput.parentElement);''')
    edit('lineSection.append(lineHead, items, totals,check93);','lineSection.append(lineHead, items, taxBox101, totals,check93);')
    edit('notices.append(noticesTitle, tax, noticeFields);','notices.append(noticesTitle,noticeFields);')
    edit('Po("h3", "Steuer und Hinweise")','Po("h3", "Hinweise")')

    # Custom labels are content. Keep commercial IDs and document structure independent.
    after('    defaultNotes: toolkitInvoiceTextInput(layout?.defaultNotes, 500),',
          '''    ...(typeof invoiceLayers101 === "function" ? {layers101:invoiceLayers101(layout?.layers101)} : {}),
    ...Object.fromEntries(["headerFill","pageFill","textInk"].filter(k=>validInk101(layout?.[k])).map(k=>[k,layout[k]])),''')
    edit('  const paperInk = "#192630";',
         '''  const background101=layout.pageFill||"#ffffff";
  const paperInk=readableInk101(layout.textInk||"#192630",background101);''')
    edit('const color = options.color ?? (box.color ? toolkitInvoiceReadableAccent(box.color) : options.accent ? accent : paperInk);',
         '''const color = options.color ?? readableInk101(box.color || (options.accent ? layout.accent : paperInk),background101);''')
    edit('    if (key === "title") add(title, {bold: true, accent: true});',
         '''    if (key === "title"){
      const font=style(box,{bold:true}).face;
      const span=font.widthOfTextAtSize(title,1);
      const size=Math.max(9,Math.min(box.fontSize,area.width/Math.max(1,span)));
      add(title,{size,bold:true,accent:true});
    }''')
    edit('      const formattedCell = toolkitResolveTableCell(tableStyle, "invoice-template", row, true);',
         '''      const source101=toolkitResolveTableCell(tableStyle, "invoice-template", row, true);
      const fill=header&&layout.headerFill?layout.headerFill:source101.fill;
      const foreground101=!header&&layout.textInk?layout.textInk:source101.text;
      const formattedCell={...source101,fill,text:readableInk101(foreground101||paperInk,fill||background101)};''')
    after('  for (const [index, operations] of pages.entries()) {',
          '''    if(typeof invoiceArtwork101 === "function")invoiceArtwork101(operations,layout,index);
    if(layout.pageFill)operations.unshift({kind:"cell-fill",x:0,y:0,width:pageWidth,height:pageHeight,color:background101});''')
    edit('color: "#575f70", font: "Helvetica", bold: false});',
         'color: readableInk101("#575f70",background101), font: "Helvetica", bold: false});')
    edit('      master.open = inspector.querySelector(".invoice-editorial-global")?.open ?? false;',
         '      master.open = inspector.querySelector(".invoice-editorial-global")?.open ?? !options.inspectorHost;')
    after('      field(controls, "Akzentfarbe", "accent", color, layout.accent, accent => update({accent}));',
          '''      if (layout.editorial) {
        for(const [name,title,base] of [["textInk","Textfarbe","#192630"],["headerFill","Tabellenkopf","#fed143"],["pageFill","Papierfarbe","#ffffff"]]){
          const ink101=Po("input");
          ink101.type="color";
          field(controls,title,name,ink101,layout[name]||base,v=>update({[name]:v}));
        }
        const sizes=Po("input");
        Object.assign(sizes,{type:"number",min:"7",max:"28",step:"0.5"});
        field(controls,"Textgröße (pt)","bodySize101",sizes,layout.editorial.blocks.issuer.fontSize,size=>{
          if(!Number.isFinite(size)||size<7||size>28){
            sizes.value=layout.editorial.blocks.issuer.fontSize;
            return;
          }
          const blocks=Object.fromEntries(Object.entries(layout.editorial.blocks).map(([k,b])=>
            [k,["title","logo"].includes(k)?b:{...b,fontSize:size}]));
          update({editorial:{...layout.editorial,blocks}},true);
        });
        controls.append(tool("Vorlagenfarben zurücksetzen","rotate-ccw",()=>update({accent:toolkitInvoiceDefaultLayout.accent,textInk:null,pageFill:null,headerFill:null},true)));
      }
      if(typeof invoiceLayerControls101 === "function")invoiceLayerControls101(controls, layout, update);''')
    edit('    const partiesTitle = Po("h3", "Stammdaten");\n    parties.append(partiesTitle, relations.selectors, relations.drawer);',
         '''    const partiesTitle=Po("h3","Rechnungsdaten");
    const typeLabel101=Po("label");
    const type101=Po("input");
    type101.dataset.invoiceField="invoiceType";
    Object.assign(type101,{type:"text",maxLength:90,placeholder:"Rechnung",value:form.invoiceType??""});
    typeLabel101.append(Po("span","Rechnungsart"),type101);
    const advice101=Po("p","","invoice-advice101");
    function title101(){
      advice101.textContent=invoiceAdvice101(form);
      header.querySelector("h2").textContent=form.correctsId?"Rechnungsberichtigung":draftTitle101(form);
    }
    type101.addEventListener("input",()=>{
      form.invoiceType=type101.value;
      title101();change();
    });
    title101();
    const basics101=Po("div","","invoice-basics101");
    const customer101=relations.selectors.querySelector('[data-invoice-relation="customer"]').parentElement;
    basics101.append(typeLabel101,customer101,edits.get("recipientName").label,edits.get("recipientAddress").label);
    parties.append(partiesTitle,basics101,advice101);
    const profiles101=Po("section","","invoice-profiles101");
    const profilesTitle101=Po("h3","Unternehmen, Projekt und Vorlage");
    const help101=Po("p","Änderungen an diesen Angaben gelten nur für diese Rechnung.","invoice-hint101");
    profiles101.append(profilesTitle101,relations.selectors,help101,relations.drawer);
    const problem101=Po("div","","invoice-checks101");
    profiles101.append(problem101);
    let last101="";
    function profileCheck101(){
      const issues=legalChecks101(form);
      const key=issues.map(i=>i.text).join("/");
      if(key===last101)return;
      last101=key;
      problem101.replaceChildren(...issues.map(issue=>{
        const item=Po("button",issue.text);
        item.type="button";
        item.onclick=()=>jumpToDraftRequirement(entry.id,issue.key);
        return item;
      }));
    }''')
    after('      if(check93.open)review93();\n      let gross;', '      profileCheck101();')
    edit('      [noticesTitle, "Hinweise", "file-text"],',
         '''      [noticesTitle, "Hinweise", "file-text"],
      [profilesTitle101, "Mehr", "sliders-horizontal"],''')
    edit('body.append(sectionNav, layoutControls, parties, lineSection, delivery, notices, choices);',
         'body.append(sectionNav,layoutControls,parties,lineSection,delivery,notices,profiles101,choices);')
    edit('Po("strong", "Erweiterte Angaben für diese Rechnung")','Po("strong", "Aussteller und weitere Angaben")')
    edit('      company: ["issuerName", "issuerAddress", "taxNumber"], customer: ["recipientName", "recipientAddress"], bank: ["iban"],',
         '      company: ["issuerName", "issuerAddress", "taxNumber"], customer: [], bank: ["iban"],')
    edit('        controls.hidden = !linked;\n        if (relation === "project") controls.parentElement.hidden = !linked;',
         '''        controls.hidden = !linked;
        if (relation === "project"||relation==="customer") controls.parentElement.hidden = !linked;''')
    edit('    const order = ["invoices", "customers", "projects", "companies", "banks", "templates"];',
         '    const order = ["invoices", "customers", "templates", "banks", "projects", "companies"];')
    edit('      tab.append(kv(icon), Po("span", label));',
         '''      tab.append(kv(icon), Po("span",({customers:"Kunden",companies:"Unternehmen",projects:"Projekte",banks:"Konten",templates:"Vorlagen"})[kind]||label));
      tab.title=label;''')
    edit('    let selected = options.inspectorHost ? "" : "recipient";','    let selected = "";')
    edit('    paper.append(gridDefinitions, gridLayer, artwork, handles);',
         '    paper.append(gridDefinitions, artwork, gridLayer, handles);')
    edit('master.append(Po("summary", "Schrift, Farbe und Logo"), controls);',
         'master.append(Po("summary", "Farben, Schrift und Logo"), controls);')
    edit('    if (label) button.append(Po("span", label, "invoice-action-label"));',
         '''    if (label) {
      button.append(Po("span", label, "invoice-action-label"));
      button.title=label;
    }''')
    style=(root/'invoice-101.css').read_text()
    return header.replace('</head>','<style id="invoice101">'+style+'</style></head>'),bundle
