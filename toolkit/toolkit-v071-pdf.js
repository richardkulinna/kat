// The redaction branch builds a new PDF exclusively from rendered, masked pixels.
// No original objects, text, forms, metadata or attachment dictionaries are copied.
const toolkitPdf71=(()=>{
  const full={x:0,y:0,w:1,h:1};
  const kb=n=>Math.ceil(n/1024).toLocaleString("de-DE")+" KB";
  const name=s=>oe.of(s);
  function paint(ctx,boxes){
    const {width:w,height:h}=ctx.canvas;
    ctx.fillStyle="#000";
    for(const box of boxes){
      const x=Math.floor(box.x*w),y=Math.floor(box.y*h);
      ctx.fillRect(x-2,y-2,Math.ceil((box.x+box.w)*w)-x+4,Math.ceil((box.y+box.h)*h)-y+4);
    }
  }
  async function render(reader,page,max){
    const size=pf((await reader.pageInfo(page)).dimensions);
    if(!(size.width>0&&size.height>0)||Math.max(size.height,size.width)>14400)throw Error("Ungültiges Seitenformat.");
    const width=Math.floor(max*Math.min(1,size.width/size.height));
    if(width<12)throw Error("Das Seitenformat ist zu schmal.");
    return {size,canvas:await reader.renderRegion(page,full,width)};
  }
  async function verify(bytes,boxes,widths){
    const doc=await $o.load(bytes,{updateMetadata:false});
    if(doc.getPageCount()!==widths.length||["Metadata","AcroForm","Names","Outlines","OpenAction"].some(k=>doc.catalog.has(name(k))))throw Error("Unerwartete PDF-Inhalte.");
    const reader=new Tc();
    try{
      await reader.open(IY(bytes));
      for(let i=0;i<widths.length;i++){
        if(doc.getPage(i).node.has(name("Annots"))||(await reader.toolkitSpeechPageText(i+1)).trim())throw Error("Text oder Anmerkungen verblieben.");
        const masks=boxes.get(i+1);
        if(!masks?.length)continue;
        const canvas=await reader.renderRegion(i+1,full,widths[i]);
        try{
          const ctx=canvas.getContext("2d",{willReadFrequently:true});
          for(const b of masks){
            const x=Math.ceil(b.x*canvas.width),y=Math.ceil(b.y*canvas.height);
            const w=Math.floor((b.x+b.w)*canvas.width)-x,h=Math.floor((b.y+b.h)*canvas.height)-y;
            if(w<1||h<1)throw Error("Schwärzung zu klein. Vergrößere den Bereich.");
            const pixels=ctx.getImageData(x,y,w,h).data;
            for(let j=0;j<pixels.length;j+=4){
              if(pixels[j]>3||pixels[j+1]>3||pixels[j+2]>3||pixels[j+3]!==255)throw Error("Schwärzung nicht vollständig. Bitte Bereich prüfen.");
            }
          }
        }finally{canvas.width=canvas.height=0;}
      }
    }finally{reader.close();}
  }
  async function raster(reader,boxes,compressed,progress){
    const out=await $o.create({updateMetadata:false}),widths=[];
    let budget=0;
    for(let i=1;i<=reader.pageCount;i++){
      progress("Seite "+i+" von "+reader.pageCount+" …");
      const {size,canvas}=await render(reader,i,compressed?1450:2400);
      try{
        budget+=canvas.width*canvas.height;
        if(budget>220000000)throw Error("Zu viele Bildpunkte für einen Durchlauf. Teile das PDF unter „Seiten“.");
        widths.push(canvas.width);
        paint(canvas.getContext("2d"),boxes.get(i)||[]);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,compressed?"image/jpeg":"image/png",.73));
        if(!blob)throw Error("Seitenbild konnte nicht erstellt werden.");
        const data=await blob.arrayBuffer();
        const img=compressed?await out.embedJpg(data):await out.embedPng(data);
        const sheet=out.addPage([size.width,size.height]);
        sheet.drawImage(img,{x:0,y:0,width:size.width,height:size.height});
        sheet.node.delete(name("Annots"));
      }finally{canvas.width=canvas.height=0;}
    }
    const bytes=await out.save();
    if(!compressed){
      progress("Prüfe Textfreiheit und schwarze Flächen …");
      await verify(bytes,boxes,widths);
    }
    return bytes;
  }
  async function audit(file,progress){
    const reader=new Tc();
    try{
      await reader.open(file);
      const doc=await $o.load(await file.arrayBuffer(),{updateMetadata:false});
      const issues=[];
      if(!doc.getTitle()?.trim())issues.push("Dokumenttitel fehlt.");
      if(!doc.catalog.has(name("Lang")))issues.push("Dokumentsprache fehlt.");
      if(!doc.catalog.has(name("StructTreeRoot")))issues.push("Strukturbaum für Bildschirmleser fehlt.");
      for(let i=1;i<=reader.pageCount;i++){
        progress("Prüfe Seite "+i+" …");
        if(!(await reader.toolkitSpeechPageText(i)).trim())issues.push("Seite "+i+" enthält keinen auslesbaren Text. OCR prüfen.");
        const {annotations}=await reader.pageInfo(i,true);
        for(const a of annotations)if(a.subtype==="Widget"&&!a.alternativeText)issues.push("Seite "+i+" · Feld ohne Alternativbeschreibung: "+(a.fieldName||"ohne Namen"));
      }
      return issues;
    }finally{reader.close();}
  }
  function forms(doc,host,raw){
    const form=doc.getForm();
    const update=[];
    for(const field of form.getFields()){
      const label=document.createElement("label");
      label.textContent=field.getName();
      const input=document.createElement(field.getOptions?"select":"input");
      let write;
      if(field.isReadOnly()||field.isPassword?.()||field.isMultiselect?.())continue;
      if(field.getText){
        input.value=field.getText()||"";
        if(field.getMaxLength())input.maxLength=field.getMaxLength();
        write=target=>target.setText(input.value);
      }else if(field.isChecked){
        input.type="checkbox";input.checked=field.isChecked();
        write=target=>input.checked?target.check():target.uncheck();
      }else if(field.getOptions&&field.select){
        const selected=field.getSelected();
        input.add(new Option("Bitte wählen",""));
        for(const item of field.getOptions())input.add(new Option(item,item));
        input.value=(Array.isArray(selected)?selected[0]:selected)||"";
        write=target=>input.value?target.select(input.value):target.clear();
      }else continue;
      const initial=input.type==="checkbox"?input.checked:input.value;
      update.push(target=>{if(initial!==(input.type==="checkbox"?input.checked:input.value))write(target.getField(field.getName()));});
      label.append(input);host.append(label);
    }
    return {count:update.length,save:async()=>{
      // Each export starts at the same source, including fields reverted to
      // their initial value and retries after a failed appearance update.
      const copy=await $o.load(raw,{updateMetadata:false});
      const target=copy.getForm();
      update.forEach(fn=>fn(target));
      target.updateFieldAppearances();
      return copy.save();
    }};
  }
  function open(){
    if(!Be||nl){Bn("Öffne zuerst ein PDF.");return;}
    const entry=Be,revision=entry.revision;
    const dialog=document.createElement("dialog");
    dialog.id="pdf71";dialog.setAttribute("aria-label","PDF-Werkzeuge");
    dialog.innerHTML=`
      <header><strong>PDF-Werkzeuge</strong><button data-p="close">Schließen</button></header>
      <div class="p71-tools">
        <select data-p="mode" aria-label="PDF-Werkzeug">
          <option value="redact">Dauerhaft schwärzen</option>
          <option value="compare">PDF vergleichen</option>
          <option value="forms">Formular ausfüllen</option>
          <option value="compress">Komprimieren</option>
          <option value="audit">Barrierefreiheit prüfen</option>
          <option value="pages">Seiten und Bearbeitung</option>
        </select>
        <label data-p="nav">Seite <select aria-label="Seite" data-p="page"></select></label>
        <button data-p="undo">Letzten Bereich entfernen</button>
      </div>
      <p data-p="info"></p>
      <div class="p71-content" data-p="content"></div>
      <footer><span role="status" data-p="status"></span><button data-p="run"></button></footer>`;
    document.body.append(dialog);
    const ui=Object.fromEntries(Array.from(dialog.querySelectorAll("[data-p]"),n=>[n.dataset.p,n]));
    let reader,raw,job=0,other,form,busy=false;
    const masks=new Map();
    const status=t=>ui.status.textContent=t;
    const page=()=>Number(ui.page.value);
    const count=()=>[...masks.values()].reduce((s,a)=>s+a.length,0);
    const valid=()=>dialog.open&&Be===entry&&entry.revision===revision;
    const progress=text=>{if(!valid())throw Error("Dokument gewechselt. Öffne die Werkzeuge erneut.");status(text);};
    const fail=e=>status(/WinAnsi|cannot encode/i.test(e.message)?"Die Formularschrift unterstützt eines der Zeichen nicht. Bitte ersetze dieses Zeichen.":e.message||"Aktion nicht möglich.");
    function action(text,fn){
      const button=document.createElement("button");button.textContent=text;button.onclick=fn;
      ui.content.append(button);
    }
    function controls(){
      const redact=ui.mode.value==="redact";
      ui.undo.hidden=!redact;ui.undo.disabled=busy||!masks.get(page())?.length;
      ui.mode.disabled=ui.page.disabled=busy;
      ui.run.disabled=busy||!reader||(redact&&!count())||(ui.mode.value==="forms"&&!form?.count);
    }
    function exit(){
      if(form?.changed&&!confirm("Die Formularänderungen wurden noch nicht exportiert. Wirklich verwerfen?"))return;
      if(count()&&!confirm("Die ausgewählten Schwärzungen sind nur in der Vorschau. Wirklich verwerfen?"))return;
      dialog.close();
    }
    dialog.oncancel=e=>{e.preventDefault();exit();};
    dialog.onclose=()=>{job++;reader?.close();other?.close();dialog.remove();};
    ui.close.onclick=exit;
    ui.undo.onclick=()=>{masks.get(page())?.pop();show();};
    async function show(){
      const token=++job,mode=ui.mode.value,p=page();
      ui.content.replaceChildren();ui.content.dataset.mode=mode;status("");
      ui.nav.hidden=!["redact","compare","pages"].includes(mode);
      ui.run.hidden=!["redact","compress","forms"].includes(mode);
      ui.run.textContent=mode==="redact"?"Schwärzung prüfen und exportieren":mode==="forms"?"Formularkopie exportieren":"Bildkopie exportieren";
      ui.info.textContent={
        redact:"Ziehe schwarze Rechtecke über vertrauliche Inhalte. Prüfe jede Seite. Nur die exportierte Bildkopie ist geschwärzt. Text, Links und Formulare entfallen. Das Original bleibt unverändert.",
        compress:"Alle Seiten werden zu JPEG-Bildern. Textsuche, Links und Formulare entfallen. Die Datei kann größer werden. Das Original bleibt unverändert.",
        compare:"Lege ein zweites PDF fest. Die Vorschau zeigt beide Seiten und markiert abweichende Bildbereiche in Rot.",
        forms:"Ausfüllbare Textfelder, Kontrollkästchen und einfache Auswahlfelder. Signaturen, XFA und Mehrfachauswahl werden nicht unterstützt.",
        audit:"Prüft die geöffnete Quelldatei. Lesereihenfolge, Bildbeschreibungen und Kontrast bitte zusätzlich manuell prüfen. Kein PDF/UA-Nachweis.",
        pages:"Die Werkzeuge öffnen die Bearbeitung im PDF-Editor. Textfelder ergänzen die Seite. Bestehender Fließtext bleibt erhalten."
      }[mode];
      controls();
      const append=text=>{const el=document.createElement("p");el.textContent=text;ui.content.append(el);};
      try{
        if(mode==="pages"){
          for(const [text,tab,selector] of [
            ["Seiten ordnen und drehen","edit"],["Seiten einfügen","edit","#pdf-insert"],["Seiten entnehmen","edit","#pdf-extract"],
            ["Text ergänzen","annotate","[data-pdf-mode=text]"],["Kommentieren","annotate","[data-pdf-mode=note]"],["Bild hinzufügen","media","#pdf-image-add"]]){
            action(text,()=>{
              if(!valid())return status("Öffne die Werkzeuge erneut.");
              if(form?.changed&&!confirm("Nicht exportierte Formularänderungen verwerfen?"))return;
              dialog.close();gv(p-1);
              document.getElementById("pdf-tab-"+tab)?.click();
              if(selector)document.querySelector(selector)?.click();
            });
          }
        }else if(mode==="audit"){
          const issues=await audit(entry.file,text=>{if(token!==job)throw Error();progress(text);});
          if(token!==job)return;
          issues.forEach(append);status(issues.length?issues.length+" Hinweise":"Keine Auffälligkeiten in den geprüften Merkmalen.");
        }else if(mode==="forms"){
          if(!form){
            const pdf=await $o.load(raw,{updateMetadata:false});
            if(token!==job)return;
            const host=document.createElement("div");host.className="p71-fields";
            form={...forms(pdf,host,raw),host};
            host.oninput=()=>{form.changed=true;};
          }
          ui.content.append(form.host);
          status(form.count?form.count+" ausfüllbare Felder":"Keine unterstützten Felder gefunden.");controls();
        }else if(mode==="compress"){
          append("Projekt vor der Kompression · "+kb(raw.length));
        }else if(mode==="compare"){
          const picker=document.createElement("input");picker.type="file";picker.accept="application/pdf,.pdf";picker.setAttribute("aria-label","Vergleichsdatei");
          ui.content.append(picker);
          picker.onchange=async()=>{
            const file=picker.files[0];if(!file)return;
            other?.close();const source=new Tc();
            try{
              await source.open(file);
              if(token!==job){source.close();return;}
              other=source;show();
            }catch(e){source.close();fail(e);}
          };
          if(!other)return;
          if(p>other.pageCount){append("Diese Seite fehlt in der Vergleichsdatei.");return;}
          const a=await render(reader,p,1050),b=await render(other,p,1050);
          if(token!==job)return;
          const diff=document.createElement("canvas");
          diff.width=Math.max(a.canvas.width,b.canvas.width);diff.height=Math.max(a.canvas.height,b.canvas.height);
          const ctx=diff.getContext("2d");
          const pixels=canvas=>canvas.getContext("2d").getImageData(0,0,diff.width,diff.height).data;
          const left=pixels(a.canvas),right=pixels(b.canvas),image=ctx.createImageData(diff.width,diff.height);
          let changed=0;
          for(let k=0;k<left.length;k+=4){
            const delta=Math.max(Math.abs(left[k]-right[k]),Math.abs(left[k+1]-right[k+1]),
              Math.abs(left[k+2]-right[k+2]),Math.abs(left[k+3]-right[k+3]));
            if(delta>18){image.data.set([233,46,74,255],k);changed++;}
            else image.data.set([left[k],left[k+1],left[k+2],120],k);
          }
          ctx.putImageData(image,0,0);
          const row=document.createElement("div");row.className="p71-compare";
          for(const [label,c] of [["Geöffnetes PDF",a.canvas],["Vergleichsdatei",b.canvas],["Unterschiede",diff]]){
            const figure=document.createElement("figure");figure.textContent=label;figure.append(c);row.append(figure);
          }
          ui.content.append(row);status(reader.pageCount+" / "+other.pageCount+" Seiten · "+changed.toLocaleString("de-DE")+" abweichende Bildpunkte auf Seite "+p);
        }else{
          const {canvas}=await render(reader,p,1500);
          if(token!==job)return;
          const boxes=masks.get(p)||[];masks.set(p,boxes);
          const ctx=canvas.getContext("2d");paint(ctx,boxes);
          const base=ctx.getImageData(0,0,canvas.width,canvas.height);
          const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
          let start;
          function draw(e){
            const [x,y]=point(e),[a,b]=start;
            const box={x:Math.min(x,a),y:Math.min(y,b),w:Math.abs(x-a),h:Math.abs(y-b)};
            ctx.putImageData(base,0,0);paint(ctx,[...boxes,box]);return box;
          }
          canvas.onpointerdown=e=>{if(!busy&&e.button===0&&e.isPrimary){canvas.setPointerCapture(e.pointerId);start=point(e);}};
          canvas.onpointermove=e=>{if(start&&e.isPrimary)draw(e);};
          canvas.onpointercancel=()=>{start=null;show();};
          canvas.onpointerup=e=>{
            if(!start||!e.isPrimary)return;
            const box=draw(e);start=null;
            if(box.w*canvas.width>3&&box.h*canvas.height>3)boxes.push(box);
            else{ctx.putImageData(base,0,0);paint(ctx,boxes);}
            controls();status(count()+" Bereiche im Dokument");
          };
          ui.content.append(canvas);status(count()+" Bereiche im Dokument");
        }
      }catch(e){if(token===job)fail(e);}
    }
    ui.page.onchange=show;
    ui.mode.onchange=()=>{
      if(count()&&ui.mode.value!=="redact"){
        if(!confirm("Schwärzungen verwerfen? Andere Werkzeuge arbeiten am ungeschwärzten Original.")){ui.mode.value="redact";return;}
        masks.clear();
      }
      show();
    };
    ui.run.onclick=async()=>{
      if(!valid()||busy)return;
      const mode=ui.mode.value;
      busy=true;controls();ui.content.inert=true;
      try{
        const bytes=mode==="forms"?await form.save():await raster(reader,masks,mode==="compress",progress);
        progress((mode==="redact"?"Schwärzung geprüft. ":"")+kb(raw.length)+" → "+kb(bytes.length));
        if(mode==="compress"&&bytes.length>=raw.length&&!confirm("Die Bildkopie ist größer als das Original. Trotzdem exportieren?"))return;
        const title=mode==="redact"?"Geschwärzte Kopie":mode==="forms"?"Ausgefülltes Formular":"Komprimierte Kopie";
        const result=await toolkitExportDocument({workspace:"pdf",title,formats:{pdf:{label:title,write:()=>IY(bytes)}},defaultFormat:"pdf"});
        if(result&&mode==="forms")form.changed=false;
      }catch(e){fail(e);}
      finally{ui.content.inert=false;busy=false;controls();}
    };
    dialog.showModal();busy=true;controls();status("PDF wird vorbereitet …");
    (async()=>{
      raw=await toolkitWritePdfOutput({...entry,project:NY(entry.project)},{appendSources:false});
      if(!dialog.open)return;
      reader=new Tc();
      const pages=await reader.open(IY(raw));
      if(!valid())return;
      for(let i=1;i<=pages;i++)ui.page.add(new Option(String(i),String(i)));
      ui.page.value=String(entry.page+1);busy=false;await show();
    })().catch(fail);
  }
  queueMicrotask(()=>registerToolkitAdvancedPanel("pdf",{key:"pdf-tools71",title:"PDF-Werkzeuge",mount(host){
    const button=document.createElement("button");button.id="pdf71-open";button.textContent="Vergleichen, schwärzen und bearbeiten";
    button.onclick=open;host.append(button);
  }}));
  return {open,raster,verify,audit,forms};
})();
