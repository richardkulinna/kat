(() => {
  const specs = [
    ["writer","Flora","kwrite"], ["slides","Form","kpresent"],
    ["data","Finanzplan","kdata"], ["design","Plakat","kdesign"]
  ];
  async function flora(model) {
    const rows = [];
    const svg = window.atCovers?.[0];
    if (svg) {
      try {
        const image=new Image();
        image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
        await image.decode();
        const canvas=document.createElement("canvas");
        canvas.width=1020; canvas.height=750;
        canvas.getContext("2d").drawImage(image,0,0,1020,750);
        rows.push({type:"image",attrs:{src:canvas.toDataURL(),width:476,height:350,alt:"Flora · Klatschmohn"}});
      } catch { /* The report also works without its illustration. */ }
    }
    rows.push(hc(1,"Klatschmohn am Feldrand"),
      Mi("An der südlichen Böschung beginnt die Blüte im Mai. Zwischen den Gräsern stehen die ersten roten Blüten einzeln, am offenen Wegrand bilden sie dichte Gruppen."),
      hc(2,"Blüten und Bestäubung"),
      Mi("Am frühen Morgen streifen Bienen durch die dunklen Staubblätter. Der Klatschmohn bietet ihnen reichlich Pollen. Die vier hauchdünnen Kronblätter fallen schon nach wenigen Tagen ab."),
      hc(2,"Samen im Wind"),
      Mi("Unter der flachen Scheibe der reifen Kapsel öffnen sich kleine Poren. Bewegt der Wind den Stängel, streut die Pflanze ihre Samen aus."),
      {type:"pageBreak"},hc(1,"Beobachtungsprotokoll"),
      Mi("Für den Vergleich markieren wir drei gleich große Flächen und zählen jede Woche zur selben Uhrzeit die geöffneten Blüten."),
      lE(["Standort","Licht","Blüten"],[["Feldrand","Sonne","24"],["Graben","Halbschatten","8"],["Böschung","Sonne","17"]],[230,184,110]),
      hc(2,"Nächster Rundgang"),Mi("Die Kapseln der markierten Pflanzen fotografieren und den Zeitpunkt der ersten Samenreife festhalten."));
    model.content.content=rows;
  }
  function form({deck}) {
    deck.title="Form";
    const ink="#240e13", pale="#fff1d9", red="#ff6255", mid="#ff8e27", deep="#7a1028";
    const first=deck.slides[0], base=first.objects[0];
    function item(type,x,y,w,h,fill,props={}) {
      return {...base,id:crypto.randomUUID(),type,x,y,w,h,fill,stroke:fill,text:"",role:"body",
        color:ink,font:"Inter",size:28,templateStyle:null,shapeStyle:"solid",...props};
    }
    function text(t,x,y,w,h,size,color=ink,bold=true) {return item("text",x,y,w,h,color,{text:t,size,color,bold});}
    function slide(background,objects) {return {...first,id:crypto.randomUUID(),notes:"",background,templateBackground:null,objects};}
    deck.slides=[
      slide(red,[text("Form",47,32,710,216,148),text("Architektur\nObjekt\nRaum",908,58,248,170,29),
        item("rectangle",45,384,600,285,mid),item("rectangle",646,251,509,418,deep),
        item("rectangle",45,516,690,153,ink),item("rectangle",458,572,450,97,red)]),
      slide(pale,[text("Licht und Tiefe",54,54,1020,140,80),
        text("Dieselbe Fassade wirkt morgens flach und abends plastisch. Erst die Schatten zeigen, wie tief ihre Öffnungen sind.",59,280,490,320,34,ink,false),
        ...[0,1,2].flatMap(i=>[item("rectangle",606+i*185,260,184,382,red),item("rectangle",606+i*185,260,36+i*53,382,deep)])]),
      slide(deep,[text("Vom Objekt zum Raum",54,54,1090,150,70,pale),
        item("rectangle",57,244,526,405,red),item("rectangle",151,335,338,314,mid),item("rectangle",237,429,166,220,ink),
        text("Drei versetzte Flächen bilden einen Eingang. Mit jeder Stufe verändert sich der Maßstab.",660,291,500,304,35,pale,false)])
    ];
  }
  function plan(model) {
    const rows=[["Monat","Umsatz €","Kosten €","Ergebnis €"],...["Januar","Februar","März","April","Mai","Juni","Juli","August","September"].map((m,i)=>[m,[4200,6150,7800,7100,9800,12300,11400,13900,16400][i],[3200,3850,4600,4150,5620,6350,6200,7340,8510][i],"=B"+(i+2)+"-C"+(i+2)]),["Gesamt","=SUMME(B2:B10)","=SUMME(C2:C10)","=B11-C11"]];
    model.cells=rows.flatMap((row,i)=>row.map((v,j)=>["ABCD"[j]+(i+1),String(v)]));
    model.chart={title:"Umsatz und Kosten in Euro",range:"A1:C10",type:"line",header:true,categories:true};
  }
  function poster({document:d}) {
    const paper="#e8c1fc",ink="#1b101f";
    const line=(text,x,y,width,height,size,bold)=>({type:"text",title:text,text,x,y,width,height,font:"Inter",size,fill:ink,bold});
    d.title="Plakat";d.background=paper;
    d.layers=[line("Plakat",30,20,605,190,154,true),
      line("Typografie",666,46,220,42,29,false),line("Plakatgestaltung",666,84,230,42,25,false),
      line("Visuelle Systeme",666,122,230,42,25,false)];
    for(let i=0;i<24;i++) {
      const t=i/24;
      d.layers.push({type:"ellipse",title:"Ellipse "+(i+1),x:20+t*92,y:234+t*600,width:860-t*635,height:864-t*690,fill:i%2?paper:ink,strokeWidth:0});
    }
  }
  // The covers must preview the same generated document that opening creates.
  // Only an actual open may claim a name, navigate or enter the session.
  async function coverFile(index, opening) {
    const [area,title,ext]=specs[index];
    await UY[area];
    const sample=toolkitWebsiteSamples[area];
    const template=DV[area].find(item=>item.id===sample.template);
    const source=await template.create(null);
    const model=JSON.parse(await source.text());
    await [flora,form,plan,poster][index](model);
    let name=title;
    if(opening){
      const names=new Set(Ls[area].documents().flatMap(d=>[d.title,d.name,d.filename]).filter(Boolean).map(n=>n.split(".")[0]));
      for(let i=2;names.has(name);i++)name=title+" "+i;
    }
    (model.deck||model.document||model).title=name;
    return new File([JSON.stringify(model)],name+"."+ext,{type:source.type});
  }
  window.ktCoverPeek84=(button, delay)=>{
    if(delay===null) return toolkitStopDocumentPeek(button);
    const workspace=button.dataset.featuredApp;
    const library=workspace==="references";
    const index=specs.findIndex(row=>row[0]===workspace);
    if(!library && index<0) return;
    const filename=library?"Quellen.kref":specs[index].slice(1).join(".");
    const record={workspace,title:filename,filename};
    // Only the built-in templates are immutable. Re-read the library on each hover.
    if(!library) Object.assign(record,{snapshotId:"cover84:"+workspace,updated:1});
    toolkitShowDocumentPeek(button,record,async()=>{
      if(!library) return coverFile(index,false);
      await UY.references;
      const sources=kye().slice(0,20);
      // Feed CSL to the References renderer, bypassing the generic .json text viewer.
      const source=sources.length
        ? JSON.stringify(sources.map(({csl})=>({title:csl.title,URL:csl.URL,id:csl.id})))
        : await toolkitWebsiteTemplateFile(workspace,toolkitWebsiteSamples.references);
      return new File([source],filename,{type:"application/json"});
    },delay);
  };
  let busy=false;
  window.atLaunch=async index=>{
    if(busy||!specs[index])return false;
    const navigation=toolkitNewNavigation77();
    busy=true;
    try {
      const area=specs[index][0];
      const sample=toolkitWebsiteSamples[area];
      const file=await coverFile(index,true);
      if(navigation!==toolkitNavigation77)return false;
      if(await Ls[area].openFile(file,{recoveredDirty:false})===false) throw new Error();
      if(navigation!==toolkitNavigation77)return false;
      us(area,{focus:false});
      document.getElementById(sample.start)?.click();
      return true;
    } catch {e4("Die Vorlage konnte nicht geöffnet werden.");return false;}
    finally {busy=false;}
  };
})();
