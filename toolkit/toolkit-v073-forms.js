;(() => {
  // Runs in both the author preview and the standalone, offline questionnaire.
  function questionnaire(root,model,collect){
    const add=(parent,tag,text="")=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
    add(root,"h2",model.title);
    add(root,"p",collect?"Vorschau · Deine Testantwort wird nicht gespeichert.":"Alle Felder sind erforderlich. Es wird nichts automatisch versendet. Speichere deine Antwort und gib die Datei über den vereinbarten Weg zurück. Eine E-Mail zeigt deine Absenderadresse.");
    const form=add(root,"form");
    const inputs=model.questions.map(q=>{
      const label=add(form,"label",q.text);
      const control=add(label,q.type==="text"?"textarea":q.type==="number"?"input":"select");
      if(q.type==="number"){control.type="number";control.step="any"}
      else if(q.type==="text"){control.rows=3;control.maxLength=2000}
      else {
        control.add(new Option("Bitte auswählen",""));
        for(const value of q.options)control.add(new Option(value,value));
      }
      control.required=true;
      return control;
    });
    const save=add(form,"button",collect?"Eingaben prüfen":"Antwortdatei speichern");
    save.type="submit";save.className="main";save.dataset.toolkitNoIcon="";
    const feedback=add(form,"p");feedback.setAttribute("role","status");
    let id;
    form.oninput=()=>{id=null;feedback.textContent=""};
    form.onsubmit=e=>{
      e.preventDefault();
      const values=inputs.map(field=>field.value.trim());
      const gap=values.findIndex(v=>!v);
      if(gap>=0){inputs[gap].focus();feedback.textContent="Fülle das Feld aus.";return}
      id??=crypto.randomUUID();
      const answer={format:"kulinna-answer",version:1,form:model.id,id,answers:model.questions.map((q,i)=>[q.id,values[i]])};
      if(collect){collect(answer);return}
      const url=URL.createObjectURL(new Blob([JSON.stringify(answer)],{type:"application/json"}));
      const link=add(form,"a");link.href=url;link.download="Antwort-"+id.slice(0,8)+".json";
      link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
      feedback.textContent="Gib die gespeicherte JSON-Datei an die Person zurück, von der du den Fragebogen erhalten hast.";
    };
  }
  function offline({title,id,questions}){
    const data=JSON.stringify({title,id,questions}).replaceAll("<","\\u003c");
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
    <title>Fragebogen · Kulinna Forms</title>
    <style>body{margin:auto;max-width:620px;padding:4vw;font:17px/1.5 system-ui;color:#222431;background:#fbfaf8;overflow-wrap:anywhere}h2{font-size:clamp(24px,5vw,36px);line-height:1.15}p{color:#4d5264}label{display:grid;gap:6px;margin:22px 0;font-weight:600}textarea,input,select,button{box-sizing:border-box;font:inherit;width:100%;min-width:0;padding:12px;border:1px solid #9899ac;border-radius:12px;background:white}button{background:#ac004f;color:white;cursor:pointer;border:none}button:hover{background:#870039}</style></head>
    <body><main></main><script>(${questionnaire.toString()})(document.querySelector("main"),${data})<\/script></body></html>`;
  }
  toolkitHub70.register("forms",host=>{
    const key="kulinna.forms.v1";
    const uuid=()=>crypto.randomUUID();
    const question=()=>({id:uuid(),type:"text",text:"",options:[]});
    const fresh=()=>({id:uuid(),title:"",questions:[question()],responses:[]});
    let raw,store,dirty=false,mode="edit",form;
    try{
      raw=localStorage.getItem(key);store=JSON.parse(raw||"[]");
      if(!Array.isArray(store))throw Error();
    }catch{host.textContent="Formulare konnten nicht geladen werden. Prüfe deinen lokalen Speicher.";return}
    form=structuredClone(store[0]||fresh());
    const root=Po("div","","kf73");host.append(root);
    const add=(parent,tag,text="")=>{const el=Po(tag,text);parent.append(el);return el};
    const btn=(p,label,run)=>{
      const b=add(p,"button",label);b.type="button";b.dataset.toolkitNoIcon="";
      b.onclick=async()=>{status.textContent="";try{await run()}catch(e){status.textContent=e.message||"Bitte versuche es erneut."}};
      return b;
    };
    const header=add(root,"header"),picker=add(header,"select");
    picker.setAttribute("aria-label","Formular auswählen");
    const status=add(root,"output");status.setAttribute("role","status");
    const content=add(root,"section"),footer=add(root,"footer");
    function leave(){return !dirty||confirm("Ungespeicherte Eingaben verwerfen?")}
    function select(next){
      if(!leave()){picker.value=form.id;return}
      form=structuredClone(next);dirty=false;mode="edit";status.textContent="";render();
    }
    picker.onchange=()=>select(store.find(f=>f.id===picker.value));
    btn(header,"Neues Formular",()=>select(fresh()));
    btn(header,"Als Kopie bearbeiten",()=>{
      const next=structuredClone(form);
      next.id=uuid();next.title=(next.title+" · Kopie").slice(0,100);
      next.responses=[];next.locked=false;
      if(leave()){form=next;mode="edit";dirty=true;render()}
    });
    function commit(next){
      if(raw!==localStorage.getItem(key))throw Error("Anderes Fenster aktiv. Öffne Forms erneut, bevor du Änderungen speicherst.");
      const list=[next,...store.filter(f=>f.id!==next.id)];
      const value=JSON.stringify(list);
      try{localStorage.setItem(key,value)}catch{throw Error("Speicher voll. Bestehende Antworten bleiben erhalten.")}
      form=structuredClone(next);store=list;raw=value;dirty=false;
    }
    function validate(){
      if(!form.title.trim()||form.questions.some(q=>!q.text.trim()))throw Error("Gib einen Titel und alle Fragen ein.");
      if(form.questions.some(q=>q.type==="choice"&&(q.options.length<2||new Set(q.options).size!==q.options.length)))throw Error("Gib mindestens zwei verschiedene Auswahlmöglichkeiten ein.");
    }
    function field(parent,text,obj,key,limit){
      const input=add(add(parent,"label",text),"input");
      input.value=obj[key];input.maxLength=limit;input.disabled=!!form.locked;
      input.oninput=()=>{obj[key]=input.value;changed()};
      return input;
    }
    function changed(){dirty=true;status.textContent="Ungespeicherte Änderungen"}
    function edit(){
      if(form.locked)add(content,"p","Dieser Fragebogen ist für Antworten freigegeben. Zum Ändern erstelle eine Kopie. Bestehende Antworten bleiben beim Original.");
      field(content,"Titel",form,"title",100).placeholder="Zum Beispiel Termin für das Sommerfest";
      form.questions.forEach((q,i)=>{
        const card=add(content,"article");
        field(card,"Frage "+(i+1),q,"text",200);
        const row=add(card,"div");row.className="kf73-row";
        const type=add(row,"select");type.setAttribute("aria-label","Antworttyp "+(i+1));
        for(const [id,title] of Object.entries({text:"Freitext",number:"Zahl",choice:"Einfachauswahl"}))type.add(new Option(title,id));
        type.value=q.type;type.disabled=!!form.locked;
        type.onchange=()=>{q.type=type.value;changed();render()};
        if(!form.locked&&form.questions.length>1)btn(row,"Frage entfernen",()=>{form.questions.splice(i,1);changed();render()});
        if(q.type==="choice"){
          const list=add(add(card,"label","Optionen · eine pro Zeile"),"textarea");
          list.value=q.options.join("\n");list.maxLength=1000;list.disabled=!!form.locked;
          list.oninput=()=>{q.options=list.value.split("\n").map(v=>v.trim()).filter(Boolean);changed()};
        }
      });
      if(!form.locked){
        btn(content,"Frage hinzufügen",()=>{form.questions.push(question());changed();render();content.querySelector("article:last-of-type input")?.focus()}).disabled=form.questions.length>=24;
        btn(footer,"Lokal speichern",()=>{validate();commit(form);render();status.textContent="Lokal gespeichert."});
      }
      btn(footer,"Vorschau",()=>{validate();mode="preview";render()});
      btn(footer,"Fragebogen herunterladen",()=>{
        validate();commit({...form,locked:true});
        const link=add(root,"a");link.download="Fragebogen-"+form.id.slice(0,8)+".html";
        link.href=URL.createObjectURL(new Blob([offline(form)],{type:"text/html;charset=utf-8"}));
        link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        mode="results";render();status.textContent="Teile nur die HTML-Datei. Sie enthält keine Antworten.";
      }).className="main";
      btn(footer,"Antworten ("+form.responses.length+")",()=>{mode="results";render()}).disabled=!form.locked;
    }
    function valid(answer){
      return answer?.format==="kulinna-answer"&&answer.version===1&&answer.form===form.id&&
        typeof answer.id==="string"&&/^[a-f0-9-]{36}$/i.test(answer.id)&&
        Array.isArray(answer.answers)&&answer.answers.length===form.questions.length&&form.questions.every((q,i)=>{
          const pair=answer.answers[i],value=pair?.[1];
          return Array.isArray(pair)&&pair[0]===q.id&&typeof value==="string"&&value.trim()&&value.length<=2000&&
            (q.type==="choice"?q.options.includes(value):q.type==="number"?Number.isFinite(Number(value)):true);
        });
    }
    function collect(rows){
      const seen=new Set(form.responses.map(r=>r.id)),responses=form.responses.slice();
      let skipped=0,invalid=0;
      for(const row of rows){
        if(!valid(row)){invalid++;continue}
        if(seen.has(row.id)){skipped++;continue}
        seen.add(row.id);
        responses.push({id:row.id,values:row.answers.map(pair=>pair[1])});
      }
      if(responses.length>999)throw Error("Maximal 999 Antworten pro Fragebogen. Import nicht übernommen.");
      const count=responses.length-form.responses.length;
      if(count)commit({...form,responses,locked:true});
      mode="results";render();
      status.textContent=count+" übernommen · "+skipped+" bereits vorhanden · "+invalid+" ungültig oder anderes Formular";
    }
    function results(){
      add(content,"h2",form.title);
      add(content,"p","Öffne die zurückgegebenen JSON-Dateien gemeinsam. Alle Antworten bleiben in diesem Browserprofil. Absender werden nicht geprüft.");
      add(content,"strong",form.responses.length+(form.responses.length===1?" Antwort":" Antworten"));
      for(const [i,q] of form.questions.entries()){
        const block=add(content,"article");add(block,"strong",q.text);
        const values=form.responses.map(r=>r.values[i]);
        if(q.type==="choice"){
          for(const option of q.options)add(block,"p",option+" · "+values.filter(x=>x===option).length);
        }else for(const value of values.slice(-3))add(block,"p",value);
      }
      const input=add(footer,"input");input.type="file";input.multiple=true;input.hidden=true;input.accept=".json";
      input.onchange=async()=>{
        try{
          const source=form,files=[...input.files];input.value="";
          if(files.length>999||files.reduce((sum,f)=>sum+f.size,0)>8e6)throw Error("Wähle höchstens 999 Dateien und zusammen 8 MB.");
          const rows=await Promise.all(files.map(async f=>{try{return JSON.parse(await f.text())}catch{return null}}));
          if(root.isConnected&&form===source)collect(rows);
        }catch(e){status.textContent=e.message}
      };
      btn(footer,"Antworten einlesen",()=>input.click()).className="main";
      btn(footer,"In Data öffnen",async()=>{
        const cells=[];
        const safe=v=>/^[\s\uFEFF]*[=+@-]/.test(v)?"'"+v:v;
        form.questions.forEach((q,i)=>{
          const column=String.fromCharCode(65+i);
          cells.push([column+"1",safe(q.text)]);
          form.responses.forEach((r,j)=>cells.push([column+(j+2),q.type==="number"?r.values[i]:safe(r.values[i])]));
        });
        const title="Antworten "+form.title.slice(0,55).replace(/[^\p{L}\p{N} -]/gu," ")+ " "+uuid().slice(0,6);
        const file=new File([JSON.stringify({format:"kulinna-data",version:1,title,frozenTop:true,cells})],title+".kdata",{type:"application/json"});
        await toolkitKeepTourDraft({area:"data",file});toolkitHub70.close();
      }).disabled=!form.responses.length;
      btn(footer,"Formular löschen",()=>{
        if(!confirm("Formular und "+form.responses.length+" Antworten endgültig löschen?"))return;
        if(raw!==localStorage.getItem(key))throw Error("Forms wurde in einem anderen Fenster geändert.");
        const list=store.filter(f=>f.id!==form.id),data=JSON.stringify(list);
        localStorage.setItem(key,data);raw=data;store=list;select(list[0]||fresh());
      });
    }
    function render(){
      content.replaceChildren();footer.replaceChildren();picker.replaceChildren();
      for(const entry of [form,...store.filter(f=>f.id!==form.id)])picker.add(new Option(entry.title||"Neues Formular",entry.id));
      if(mode!=="edit")btn(footer,"Zum Fragebogen",()=>{mode="edit";render()});
      if(mode==="edit")edit();
      if(mode==="preview")questionnaire(content,form,()=>{status.textContent="Vorschau geprüft. Testdaten werden nicht gespeichert."});
      if(mode==="results")results();
    }
    render();return leave;
  });
})();
