from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement,count=1):
        nonlocal bundle
        if bundle.count(key)!=count:raise ValueError((key,bundle.count(key)))
        bundle=bundle.replace(key,replacement)
    anchor='function toolkitInvoiceLayout(layout = {}) {'
    edit(anchor,(root/'invoice-art-101.js').read_text()+'\n'+anchor)
    anchor='    const addRule = tool("Trennlinie"'
    edit(anchor,(root/'invoice-tools-101.js').read_text()+'\n'+anchor)
    edit('!["rule", "text"].includes(decoration.type)', '!["rule", "text", "picture", "shape"].includes(decoration.type)')
    edit('    ids.add(decoration.id);','''    if(decoration.type==="picture"&&!invoicePng101(decoration.src))continue;
    ids.add(decoration.id);''')
    edit('id: decoration.id, type: decoration.type, text:', '''id: decoration.id, type: decoration.type,
      ...(decoration.type==="picture"?{src:decoration.src,opacity:toolkitInvoiceBound(decoration.opacity,0,100,100)}:{}), text:''')
    edit('    toolkitInvoicePaintPlan(pdf, plan, faces, companyLogo, logo, rgb, degrees);','''    await invoicePrepareArt101(pdf,plan);
    toolkitInvoicePaintPlan(pdf, plan, faces, companyLogo, logo, rgb, degrees);''')
    anchor='        if (operation.kind === "rule") return yr("line"'
    edit(anchor,'''        if(operation.kind==="art")return yr("image",{x,y,width,height,...rotation,href:operation.src,opacity:operation.opacity,preserveAspectRatio:"none"});
'''+anchor)
    edit('addRule, addText, fitPage, gridTools','addRule, addText, addPic101, pic101, addShape101, fitPage, gridTools',2)
    edit('return toolkitInvoiceEditorialBlocks[key] ?? (editableBox(key)?.type === "rule" ? "Trennlinie" : "Freitext");',
         '''return toolkitInvoiceEditorialBlocks[key] ?? ({rule:"Trennlinie",picture:"Bild",shape:"Farbfläche"}[editableBox(key)?.type]||"Freitext");''')
    edit('      if (box.type !== "rule" && selected !== "logo") {','      if ((!box.type||box.type==="text") && selected !== "logo") {')
    edit('      if (selected !== "logo" && box.type !== "rule") {','      if (selected !== "logo" && (!box.type||box.type==="text")) {')
    edit('      if (box.type !== "rule") {\n        choice(primary, "Ausrichtung"', '      if (!box.type||box.type==="text") {\n        choice(primary, "Ausrichtung"')
    edit('      if (selected !== "logo") {\n        const ink = Po("input");','''      if(box.type==="picture"){
        number(primary,"Deckkraft (%)","art-opacity",box.opacity,0,100,1,opacity=>updateBox(selected,{opacity}));
        const swap=uploadFile("image/png,image/jpeg,image/webp,.kdesign,.kulinnadesign","swap101");
        const key=selected;
        swap.onchange=async()=>{
          if(!swap.files[0])return;
          const rev=++uploadRevision;
          try{
            const art=await invoiceReadArt101(swap.files[0],false);
            if(rev===uploadRevision&&section.isConnected&&editableBox(key))updateBox(key,{src:art.src},true);
          }catch(e){errorMessage(e)}
        };
        primary.append(swap,tool("Bild ersetzen","image",()=>swap.click()));
      }
      if (selected !== "logo" && box.type!=="picture") {
        const ink = Po("input");''')
    return header,bundle
