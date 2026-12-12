function toolkitCodeExtra73({mode,add,button,content,go,files,nameOf}){
  const file=nt;
  const source=()=>file.state.doc.toString();
  const field=(title,type="text")=>{
    const label=add("label");
    label.className="kt-code-floating";
    const input=add("input","",label);
    input.type=type;input.placeholder=" ";input.setAttribute("aria-label",title);
    add("span",title,label);
    return input;
  };
  if(mode==="terminal"){
    add("small","Nur offene Projektdateien. Keine System-Shell oder Netzwerkbefehle.");
    const help="ls · pwd · cat [Datei] · wc [Datei] · grep Text · open Datei · git status · git log · clear";
    const output=add("pre",help);
    output.className="kt-terminal73";
    output.setAttribute("role","log");
    const input=field("Befehl");
    input.autocomplete="off";input.spellcheck=false;
    const history=[];
    let cursor=0;
    async function run(command){
      const [,cmd,arg=""]=command.match(/^(\S+)(?:\s+(.+))?$/)||[];
      const project=files();
      if(cmd==="help")return help;
      if(cmd==="pwd")return file.project?.title||"Offene Dateien";
      if(cmd==="ls")return project.map(nameOf).join("\n");
      if(cmd==="git"&&arg==="status")return toolkitCodeGit73.status(file);
      if(cmd==="git"&&arg==="log")return (await toolkitCodeGit73.read(file)).reverse().map(c=>c.id.slice(0,8)+" "+c.message).join("\n")||"Noch keine Commits.";
      if(cmd==="grep"&&arg){
        const hits=[];
        for(const entry of project){
          let number=0;
          for(const line of entry.state.doc.iterLines()){
            number++;
            if(line.includes(arg))hits.push(nameOf(entry)+":"+number+" "+line.slice(0,200));
            if(hits.length===100)return hits.join("\n")+"\nErste 100 Treffer.";
          }
        }
        return hits.join("\n")||"Keine Treffer.";
      }
      if(!["open","wc","cat"].includes(cmd))return "Nicht verfügbar. "+help;
      const matches=arg?project.filter(item=>nameOf(item)===arg):[file];
      if(matches.length!==1)return "Dateiname fehlt oder ist nicht eindeutig.";
      const target=matches[0],doc=target.state.doc;
      if(cmd==="open"){go(target,target.state.selection.main.head);return nameOf(target);}
      if(cmd==="wc")return doc.lines+" Zeilen · "+doc.length+" UTF-16-Einheiten";
      return doc.sliceString(0,16000)+(doc.length>16000?"\nAusgabe gekürzt.":"");
    }
    const execute=async()=>{
      const text=input.value.trim();
      if(!text)return;
      input.value="";history.push(text);cursor=history.length;
      if(text==="clear"){output.textContent="";return;}
      let result;
      try{result=await run(text);}catch(error){result=error.message;}
      output.textContent=(output.textContent+"\n› "+text+"\n"+result).slice(-60000);
      output.scrollTop=output.scrollHeight;
    };
    input.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==="Enter"){e.preventDefault();execute();}
      if(["ArrowUp","ArrowDown"].includes(e.key)){
        e.preventDefault();cursor=Math.min(history.length,Math.max(0,cursor+(e.key==="ArrowUp"?-1:1)));input.value=history[cursor]||"";
      }
    };
    button("Ausführen",()=>{execute();input.focus();});
    input.focus();
  }
  if(mode==="repository"){
    add("small","Lokaler Git-Verlauf für diese Datei auf main. Commits bleiben auf diesem Gerät. Keine Synchronisation mit einem Server.");
    add("small","Grenze für den lokalen Verlauf je Datei: 32 MiB. Lade das Bundle vor dem Schließen oder Gerätewechsel herunter.");
    const message=field("Änderung beschreiben");message.maxLength=240;
    const status=add("small");status.setAttribute("role","status");
    const list=add("div");
    let busy=false;
    async function action(fn){
      if(busy)return;
      busy=true;
      try {
        if(fn)await fn();
        status.textContent=await toolkitCodeGit73.status(file);
        list.replaceChildren();
        for(const item of (await toolkitCodeGit73.read(file)).reverse())
          add("p",item.id.slice(0,8)+" · "+item.message,list);
      }catch(error){status.textContent=error.message;}
      finally{busy=false;}
    }
    const commit=button("Commit erstellen",()=>action(async()=>{await toolkitCodeGit73.commit(file,message.value);message.value="";}));
    const download=button("Git-Bundle laden",()=>action(()=>toolkitCodeGit73.bundle(file)));
    list.before(commit,download,status);
    add("small","Für eine lokale Kopie mit Git verwende git clone code.bundle.");
    return {refresh:()=>action()};
  }
  if(mode==="language"){
    add("small","Lokaler Language Server · JSON-Syntax und Deklarationen in JavaScript, TypeScript und Python. Keine Typprüfung.");
    const status=add("small","Starte …"),list=add("div");
    const url=URL.createObjectURL(new Blob(["("+toolkitCodeServer73.toString()+")()"],{type:"text/javascript"}));
    let worker;
    try{worker=new Worker(url);}catch{status.textContent="Der Browser erlaubt keinen lokalen Worker.";return;}
    finally{URL.revokeObjectURL(url);}
    let version=0,doc,ready=false,opened=false;
    const uri="untitled:"+encodeURIComponent(file.id);
    const send=(method,params,id)=>worker.postMessage({jsonrpc:"2.0",method,params,...id!==undefined&&{id}});
    function refresh(){
      if(!ready)return;
      const text=source();
      doc=file.state.doc;
      version++;
      list.replaceChildren();
      if(text.length>1500000){status.textContent="Die Analyse ist auf 1,5 Millionen Zeichen begrenzt.";return;}
      const textDocument={uri,version};
      if(opened)send("textDocument/didChange",{textDocument,contentChanges:[{text}]});
      else {
        send("textDocument/didOpen",{textDocument:{...textDocument,text,languageId:zs(file)}});
        opened=true;
      }
      send("textDocument/documentSymbol",{textDocument},version*2);
      send("textDocument/diagnostic",{textDocument},version*2+1);
    }
    worker.onerror=()=>{status.textContent="Der lokale Language Server ist nicht verfügbar.";};
    worker.onmessage=({data:{id,result}})=>{
      if(id===0){ready=true;send("initialized",{});refresh();return;}
      if(Math.floor(id/2)!==version||doc!==file.state.doc)return;
      if(id%2===0)status.textContent=result.length+" Deklarationen · maximal 300";
      else if(result.checked)status.textContent+=result.items.length?" · JSON-Syntaxfehler":" · JSON-Syntax gültig";
      for(const row of result.items||result){
        const {start,end}=row.selectionRange||row.range;
        const line=doc.line(start.line+1);
        button("Zeile "+(start.line+1)+" · "+(row.message||row.name),()=>{
          if(doc===file.state.doc)go(file,line.from+start.character,line.from+end.character);
        },list);
      }
    };
    send("initialize",{processId:null,rootUri:null,capabilities:{}},0);
    return {refresh,dispose:()=>worker.terminate()};
  }
  if(mode==="format73"){
    add("small","Bearbeitet die Auswahl oder die ganze Datei. Strg oder ⌘ und Z macht die Änderung rückgängig.");
    const size=add("select");size.setAttribute("aria-label","Einrückung");
    for(const n of [2,4,8])size.add(new Option(n+" Leerzeichen",String(n)));
    const apply=transform=>{
      if(zn.state.readOnly||file!==nt)return;
      const selection=zn.state.selection.main;
      if(zn.state.selection.ranges.length>1)return e4("Wähle einen zusammenhängenden Bereich.");
      const from=selection.empty?0:selection.from,to=selection.empty?zn.state.doc.length:selection.to;
      const old=zn.state.doc.sliceString(from,to);
      try {
        const insert=transform(old);
        if(insert!==old)zn.dispatch({changes:{from,to,insert},userEvent:"input.format"});
        zn.focus();
      }catch(error){e4(error.message);}
    };
    button("JSON formatieren",()=>apply(text=>toolkitPrettyJson73(text,+size.value)));
    button("Leerzeichen am Zeilenende entfernen",()=>apply(text=>text.replace(/[ \t]+$/gm,"")));
    button("Führende Tabs in Leerzeichen umwandeln",()=>apply(text=>text.replace(/^\t+/gm,t=>" ".repeat(t.length*Number(size.value)))));
  }
  if(mode==="device"){
    const preset=add("select");preset.setAttribute("aria-label","Gerät");
    for(const [title,size] of [["Smartphone","390x844"],["Tablet","768x1024"],["Desktop","1440x900"]])preset.add(new Option(title,size));
    let landscape=false;
    button("Ansicht drehen",()=>{landscape=!landscape;layout();});
    const label=add("small");
    const viewport=add("div");viewport.className="kt-device73";
    const frame=add("iframe","",viewport);frame.title="Gerätevorschau";frame.setAttribute("sandbox","");frame.referrerPolicy="no-referrer";
    function layout(){
      let [w,h]=preset.value.split("x").map(Number);
      if(landscape)[w,h]=[h,w];
      const scale=Math.min(1,viewport.clientWidth/w,Math.max(160,innerHeight*.55)/h);
      Object.assign(frame.style,{width:w+"px",height:h+"px",transform:"scale("+scale+")"});
      viewport.style.height=Math.ceil(h*scale)+"px";
      label.textContent=w+" × "+h+" px · "+Math.round(scale*100)+" % · ohne Skripte oder externe Ressourcen";
    }
    const observer=new ResizeObserver(layout);observer.observe(content);
    preset.onchange=layout;layout();
    return {dispose:()=>observer.disconnect(),refresh:()=>{
      const text=source();
      const detected=zs(file);
      const mode=detected==="plain" && /^\s*<(?:!doctype|html|[a-z])/i.test(text)?"html":detected;
      const {markup}=V_(text,mode,path=>Mnt(file,path,"css"),document.documentElement.dataset.theme);
      if(frame.srcdoc!==markup)frame.srcdoc=markup;
    }};
  }
  if(mode==="keys73"){
    for(const [key,[name]] of Object.entries(toolkitCodeModes73))add("p","Alt + Umschalt + "+key+" · "+name);
    add("small","Esc schließt die Code-Werkzeuge. Pfeil auf und ab blättern im Terminalverlauf.");
  }
}

function toolkitPrettyJson73(text,size){
  JSON.parse(text);
  // Preserve duplicate keys, escapes, numeric precision and literal order.
  const tokens=text.match(/"(?:\\.|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g);
  let result="",depth=0;
  const newline=()=>"\n"+" ".repeat(depth*size);
  for(const [i,t] of tokens.entries()){
    if(t==="{"||t==="["){
      result+=t;
      if(tokens[i+1]!=="}"&&tokens[i+1]!=="]"){depth++;result+=newline();}
    }else if(t==="}"||t==="]"){
      if(tokens[i-1]!=="{"&&tokens[i-1]!=="["){depth--;result+=newline();}
      result+=t;
    }else result+=t===","?","+newline():t===":"?": ":t;
    if(result.length>8000000)throw new Error("Die formatierte Ausgabe ist zu groß.");
  }
  return result+(text.endsWith("\n")?"\n":"");
}
const toolkitCodeModes73={T:["Terminal","terminal"],G:["Git · lokaler Verlauf","repository"],L:["Language Server","language"],F:["Formatierung","format73"],P:["Gerätevorschau","device"],K:["Tastenkürzel","keys73"]};
