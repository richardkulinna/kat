    function invoiceLayerControls101(controls, current, refresh) {
      const group=Po("div","","toolkit-inline-actions");
      const paper=uploadFile(".kdesign,.kulinnadesign,image/png,image/jpeg,image/webp","paper101");
      group.append(paper,tool(current.layers101?"Briefpapier ändern":"Design als Briefpapier","image",()=>paper.click()));
      if(current.layers101){
        group.append(tool("Briefpapier entfernen","trash-2",()=>refresh({layers101:null},true)));
      }
      controls.append(group);
      if(current.layers101){
        controls.append(Po("small",current.layers101.name));
        number(controls,"Deckkraft des Briefpapiers (%)","paper-opacity",current.layers101.opacity,0,100,1,
          opacity=>refresh({layers101:{...current.layers101,opacity}}));
      }
      controls.append(Po("small","Die aktive Zeichenfläche einer .kdesign-Datei oder ein Bild erscheint als Hintergrund jeder Seite. Prüfe den Kontrast vor der Ausgabe."));
      paper.onchange=async()=>{
        const file=paper.files[0];paper.value="";
        if(!file)return;
        const rev=++uploadRevision;
        try{
          const bg=await invoiceReadArt101(file,true);
          if(rev!==uploadRevision||!section.isConnected)return;
          update({layers101:{...bg,opacity:24},editorial:layout.editorial||toolkitInvoiceEditorialStart(layout)},true);
          renderHandles();
        }catch(e){errorMessage(e)}
      };
    }
    function addArt101(type,image){
      const editorial=layout.editorial||toolkitInvoiceEditorialStart(layout);
      if(editorial.decorations.length>=12)return report("Die Vorlage enthält schon zwölf freie Elemente. Entferne zuerst eines.");
      const id=$e(),ratio=image?.ratio||3;
      const item={id,type,x:360,y:235,width:Math.max(24,Math.min(168,100*ratio)),
        height:Math.max(16,Math.min(100,168/ratio)),color:layout.accent,
        ...(image?{src:image.src,keepAspect:true,opacity:100}:{})};
      update({editorial:{...editorial,decorations:[...editorial.decorations,item]}},true);
      select(id,true);
      renderHandles();
    }
    const pic101=uploadFile("image/png,image/jpeg,image/webp,.kdesign,.kulinnadesign","art101");
    pic101.onchange=async()=>{
      const file=pic101.files[0];pic101.value="";
      if(!file)return;
      const rev=++uploadRevision;
      try{
        const image=await invoiceReadArt101(file,false);
        if(rev===uploadRevision&&section.isConnected)addArt101("picture",image);
      }catch(e){errorMessage(e)}
    };
    const addPic101=tool("Bild einfügen","image",()=>pic101.click(),Boolean(options.inspectorHost));
    const addShape101=tool("Farbfläche","square",()=>addArt101("shape"),Boolean(options.inspectorHost));
