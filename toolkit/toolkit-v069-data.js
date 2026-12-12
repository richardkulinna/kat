// Only the source name and rectangle travel with a .kdata file. Refresh always requires a user-picked file.
function data69Meta(input) {
  const meta = {};
  const valid = s => typeof s?.name==="string" && s.name.length<=255 && typeof s.range==="string" && Hh(s.range);
  if(valid(input?.source)) meta.source={name:input.source.name, range:input.source.range};
  if(Array.isArray(input?.cases)) meta.cases=input.cases.slice(0,20).filter(s=>{
    if(!valid(s)) return false;
    const b=Hh(s.range);
    return Array.isArray(s.rows)&&s.rows.length===b.bottom-b.top+1&&s.rows.every(r=>Array.isArray(r)&&r.length===b.right-b.left+1&&r.every(x=>typeof x==="string"));
  }).map(({name,range,rows})=>({name,range,rows}));
  return meta;
}

async function data69Read(file) {
  if(file.size>8*1024*1024) throw Error("Wähle eine Datei bis 8 MB.");
  const text=(await file.text()).replace(/^\uFEFF/,"");
  let rows;
  if(/\.json$/i.test(file.name)) {
    rows=JSON.parse(text);
    if(!Array.isArray(rows)) throw Error("JSON benötigt eine Liste aus Objekten oder Zeilen.");
    if(rows.length>1000) throw Error("Bis zu 1.000 Zeilen möglich.");
    if(rows.length&&rows.every(r=>r&&typeof r==="object"&&!Array.isArray(r))){
      const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
      if(keys.length>80) throw Error("Bis zu 80 Spalten möglich.");
      rows=[keys,...rows.map(r=>keys.map(k=>Object.hasOwn(r,k)?r[k]:null))];
    }
  } else {
    const result=Hqe.default.parse(text,{skipEmptyLines:true,preview:1001});
    if(result.errors.some(e=>e.type==="Quotes")) throw Error("Prüfe die Anführungszeichen in der CSV-Datei.");
    rows=result.data;
  }
  if(!rows.length||rows.length>1000||rows.some(r=>!Array.isArray(r)||!r.length||r.length>80)) throw Error("Erwartet werden 1 bis 1.000 Zeilen mit bis zu 80 Spalten.");
  return rows.map(r=>r.map(value=>{
    const v=n7(typeof value==="object"&&value!==null?JSON.stringify(value):String(value??""));
    return /^\s*=/.test(v)?"'"+v:v;
  }));
}

function data69Explain(raw,read) {
  if(!raw.startsWith("=")) return "Wähle zuerst eine Zelle mit einer Formel.";
  const ops={"+":"Addiere","-":"Subtrahiere","*":"Multipliziere","/":"Dividiere","^":"Potenziere","&":"Verbinde"};
  const calls={SUM:"Summe",AVERAGE:"Mittelwert",IF:"Falls die Bedingung erfüllt ist, verwende den zweiten Wert, sonst den dritten",COUNT:"Anzahl der Zahlen",COUNTA:"Anzahl belegter Zellen",MAX:"Größter Wert",MIN:"Kleinster Wert",ROUND:"Runde auf die angegebene Anzahl Stellen",PRODUCT:"Produkt",IFERROR:"Verwende bei Fehlern den Ersatzwert",ABS:"Betrag",SQRT:"Quadratwurzel",SUMIF:"Summe der Werte, die die Bedingung erfüllen"};
  function describe(n){
    switch(n.kind){
      case "binary":return (ops[n.operator]||"Vergleiche mit "+n.operator)+" ("+describe(n.left)+" "+n.operator+" "+describe(n.right)+")";
      case "call":return (calls[n.fn]||("Funktion "+n.fn))+" ("+n.args.map(describe).join(" · ")+")";
      case "cell":return n.sheet?n.sheet+"!"+Ma(n.row,n.column):Ma(n.row,n.column)+" ["+_a(read(n.row,n.column))+"]";
      case "range":return "Bereich "+(n.sheet?n.sheet+"!":"")+fc(n.range);
      case "unary":return n.operator+describe(n.operand);
      case "percent":return describe(n.operand)+" geteilt durch 100";
      default:return n.value??"Fehlender Bezug oder Wert";
    }
  }
  try{return describe(LOe(raw.slice(1)))}catch{return "Prüfe Funktionsnamen, Klammern und Zellbezüge."}
}

function data69Open(initial) {
  if(!ve)return;
  N0(true);
  const sheet=ve, version=sheet.version, meta=sheet.analysis, read=Hc(sheet);
  const selected=N1(), active=sheet.selected, raw=(r,c)=>sheet.cells.get(tr(r,c))??"";
  let box=selected.top===selected.bottom&&selected.left===selected.right?NV(sheet.cells):selected;
  const el=(parent,tag,text)=>{
    const node=document.createElement(tag);parent.append(node);
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const dialog=el(document.body,"dialog");
  dialog.id="data-analysis-dialog";
  dialog.setAttribute("aria-label","Datenanalyse");
  dialog.onclose=()=>dialog.remove();
  const header=el(dialog,"header");
  el(header,"h2","Datenanalyse");
  const button=(parent,text,action,primary=false)=>{
    const node=el(parent,"button",text);
    if(primary)node.className="primary";
    node.onclick=async()=>{error.textContent="";try{await action()}catch(e){error.textContent=e.message}};
    return node;
  };
  button(header,"Schließen",()=>dialog.close());
  function field(parent,title,options,value=0){
    const label=el(parent,"label",title), node=el(label,options?"select":"input");
    options?.forEach((text,i)=>node.add(new Option(text,i)));
    node.value=value;return node;
  }
  const bar=el(dialog,"section");
  const mode=field(bar,"Werkzeug",["Dashboard","Pivot-Tabelle","Formel erklären","Daten bereinigen","Szenarien","Diagramm empfehlen","CSV / JSON aktualisieren"],initial);
  const range=field(bar,"Bereich",null,fc(box));
  const content=el(dialog,"main"),error=el(dialog,"p");
  error.setAttribute("role","alert");
  function save(changes,newMeta){
    if(ve!==sheet||version!==sheet.version)throw Error("Die Tabelle hat sich geändert. Öffne die Analyse erneut.");
    const cells=changes.filter(c=>c.value!==c.old);
    if(cells.some(c=>sheet.references.has(c.key)||sheet.media.has(c.key)))throw Error("Der Bereich enthält verknüpfte Inhalte oder Medien. Wähle einen anderen Bereich.");
    if(cells.length||newMeta)Fu(sheet,{cells,...newMeta&&{analysis:{old:meta,value:newMeta}}});
    dialog.close();$r(cells.length+" Zellen geändert.");
  }
  function table(parent,heads,rows){
    const t=el(el(parent,"aside"),"table"),head=el(t,"tr");
    heads.forEach(h=>el(head,"th",h));
    for(const row of rows.slice(0,100)){
      const line=el(t,"tr");
      for(const value of row){
        const td=el(line,"td");
        if(value instanceof Node)td.append(value);else td.textContent=String(value).slice(0,500);
      }
    }
    if(rows.length>100)el(parent,"p","Die Vorschau zeigt 100 von "+rows.length+" Zeilen.");
  }
  function preview(parent,rows,start,previous,importName){
    const width=Math.max(...rows.map(r=>r.length)), bottom=start.row+rows.length-1,right=start.column+width-1;
    if(bottom>=1000||right>=80)throw Error("Das Ziel liegt außerhalb der Tabelle.");
    const target=fc({top:start.row,left:start.column,bottom,right});
    const changes=new Map();
    function add(row,column,value){
      const key=tr(row,column);changes.set(key,{key,value,old:raw(row,column)});
    }
    if(previous)for(let r=previous.top;r<=previous.bottom;r++)for(let c=previous.left;c<=previous.right;c++)add(r,c,"");
    rows.forEach((row,i)=>{for(let j=0;j<width;j++)add(start.row+i,start.column+j,String(row[j]??""))});
    const diff=[...changes.values()].filter(c=>c.old!==c.value);
    el(parent,"p",target+" · "+diff.length+" Änderungen, davon "+diff.filter(c=>c.old).length+" belegte Zellen. Leere Zielwerte löschen vorhandene Inhalte.");
    table(parent,["Zelle","Bisher","Neu"],diff.map(c=>[Ma(Math.floor(c.key/80),c.key%80),c.old,c.value]));
    if(diff.length||importName)button(parent,"Änderungen übernehmen",()=>save(diff,importName?{...meta,source:{name:importName,range:target}}:null),true);
  }
  function render(){
    error.textContent="";content.replaceChildren();
    const m=+mode.value;
    range.parentNode.hidden=m===2||m===6;
    if(m===2){
      const {row:r,column:c}=active;
      el(content,"h3",Ma(r,c)+" · "+raw(r,c));el(content,"p",data69Explain(raw(r,c),read));
      el(content,"strong","Ergebnis "+_a(read(r,c)));return;
    }
    if(m===6){
      const source=meta.source;
      el(content,"p",source?"Letzter Import · "+source.name+" in "+source.range+". Zum Aktualisieren die Datei erneut wählen. Überzählige alte Zellen im Importbereich werden geleert.":"Wähle eine CSV-Datei oder eine JSON-Liste. Formeln werden als Text eingefügt.");
      const at=field(content,"Startzelle",null,Ma(active.row,active.column));
      const input=field(content,"Datei auswählen",null,"");input.type="file";input.accept=".csv,.json";
      const out=el(content,"div");
      let generation=0;
      at.oninput=input.onchange=()=>{generation++;out.replaceChildren()};
      async function load(refresh){
        const request=++generation;
        out.replaceChildren();
        const file=input.files[0];if(!file)throw Error("Wähle eine Datei.");
        const prev=refresh?Hh(source.range):null;
        const start=prev?{row:prev.top,column:prev.left}:zh(at.value);
        if(!start)throw Error("Prüfe die Startzelle.");
        const rows=await data69Read(file);
        if(request!==generation||file!==input.files[0])return;
        out.replaceChildren();preview(out,rows,start,prev,file.name.slice(0,255));
      }
      if(source)button(content,"Aktualisierung prüfen",()=>load(true),true);
      button(content,"Neuen Import prüfen",()=>load(false),!source);content.append(out);return;
    }
    box=Hh(range.value);
    if(!box){error.textContent="Gib einen Bereich wie A1:C20 ein.";return}
    const {top,left,right,bottom}=box;
    const matrix=(from,get)=>Array.from({length:bottom-from+1},(_,r)=>Array.from({length:right-left+1},(_,c)=>get(from+r,left+c)));
    if(m===3){
      const data=matrix(top,raw);
      const clean=data.map(row=>row.map(v=>v.trimStart().startsWith("=")?v:v.trim().replace(/[ \t]+/g," ")));
      el(content,"p","Entfernt Leerzeichen am Rand und fasst mehrfache Leerzeichen zusammen. Formeln bleiben erhalten.");
      preview(content,clean,{row:top,column:left});return;
    }
    if(m===4){
      const cases=meta.cases||[];
      el(content,"p","Speichere die Eingabewerte und Formeln im Bereich als Variante in der Data-Datei.");
      const name=field(content,"Name",null,"Szenario "+(cases.length+1));name.maxLength=80;
      button(content,"Variante sichern",()=>{
        if(!name.value.trim()||cases.some(s=>s.name===name.value.trim())||cases.length>=20)throw Error("Nutze einen eindeutigen Namen. Bis zu 20 Varianten sind möglich.");
        save([],{...meta,cases:[...cases,{name:name.value.trim(),range:fc(box),rows:matrix(top,raw)}]});
      },true);
      if(cases.length){
        const pick=field(content,"Gespeicherte Varianten",cases.map(s=>s.name+" · "+s.range));
        const out=el(content,"div");
        pick.onchange=()=>{out.replaceChildren();const s=cases[+pick.value],b=Hh(s.range);preview(out,s.rows,{row:b.top,column:b.left})};
        pick.onchange();
        button(content,"Variante löschen",()=>save([],{...meta,cases:cases.filter((_,i)=>i!==+pick.value)}));
      }
      return;
    }
    const chart=HOe(box,read,fc(box));
    if(m===5){
      const trend=/datum|tag|monat|jahr|zeit|woche|quartal/i.test(raw(top,left));
      const scatter=!chart.categories&&right-left===1;
      const type=trend?"line":scatter?"scatter":"bar";
      el(content,"h3",zOe[type]);
      el(content,"p",trend?"Eine Linie zeigt den Verlauf über die Zeit.":scatter?"Die Punktwolke zeigt den Zusammenhang der zwei Zahlenreihen.":"Säulen vergleichen die Werte einzelner Kategorien.");
      chart.type=type;
      const issue=fE(chart,read).message;
      if(issue)el(content,"p",issue);
      else button(content,sheet.chart?"Diagramm ersetzen":"Diagramm erstellen",()=>{
        if(sheet!==ve||version!==sheet.version)throw Error("Öffne die Analyse erneut.");
        sheet.chartOpen=true;Fu(sheet,{chart:{old:sheet.chart,value:data69Chart(sheet,chart)}});dialog.close();
      },true);
      return;
    }
    if(bottom===top){el(content,"p","Wähle mindestens eine Überschrift und eine Datenzeile.");return}
    const data=matrix(top+1,read), names=data[0].map((_,i)=>raw(top,left+i)||Rm(left+i));
    el(content,"p","Überschriften aus Zeile "+(top+1)+" · "+data.length+" Datenzeilen");
    const options=el(content,"section");
    const group=field(options,"Zeilen",names);
    const col=m?field(options,"Spalten",["Ohne",...names]):null;
    const value=field(options,"Werte",names,Math.max(0,names.findIndex((_,i)=>data.some(r=>Number.isFinite(r[i])))));
    const fn=field(options,"Berechnung",["Summe","Belegte Felder","Mittelwert","Minimum","Maximum"]);
    const out=el(content,"div");
    function refresh(){
      out.replaceChildren();
      const groups=new Map(),columns=new Set();
      for(const row of data){
        const label=_a(row[+group.value])||null, key=+col?.value?_a(row[+col.value-1])||null:names[+value.value];
        columns.add(key);
        if(!groups.has(label))groups.set(label,new Map());
        const bucket=groups.get(label);
        if(!bucket.has(key))bucket.set(key,[]);
        bucket.get(key).push(row[+value.value]);
      }
      if(columns.size>79){el(out,"p","Wähle eine Spalte mit höchstens 79 Gruppen.");return}
      function calc(values=[],method=+fn.value){
        const nums=values.filter(Number.isFinite),sum=nums.reduce((a,b)=>a+b,0);
        if(method===1)return values.filter(v=>v!==""&&v!=null).length;
        return nums.length?[sum,0,sum/nums.length,Math.min(...nums),Math.max(...nums)][method]:"";
      }
      // Missing categories must stay distinct from literal labels, even after export.
      function missingLabel(keys){
        let label="(ohne Wert)",suffix=1;
        while(keys.has(label))label="(ohne Wert "+(++suffix)+")";
        return label;
      }
      const blankGroup=missingLabel(groups),blankColumn=missingLabel(columns);
      const heads=[names[+group.value],...[...columns].map(k=>k??blankColumn)];
      const rows=[...groups].map(([label,buckets])=>[label??blankGroup,...[...columns].map(k=>calc(buckets.get(k)))]);
      if(m){
        table(out,heads,rows);
        const target=field(out,"Pivot als Werte ab Zelle",null,right<78?Ma(top,right+2):"");
        const diff=el(out,"div");target.oninput=()=>diff.replaceChildren();
        button(out,"Einfügen prüfen",()=>{
          const start=zh(target.value);if(!start)throw Error("Gib eine gültige Startzelle ein.");
          diff.replaceChildren();preview(diff,[heads,...rows].map(row=>row.map(v=>String(v).startsWith("=")?"'"+v:v)),start);
        });out.append(diff);
      }else{
        const cards=el(out,"article"),values=data.map(r=>r[+value.value]);
        ["Summe","Belegte Felder","Mittelwert","Minimum","Maximum"].forEach((label,i)=>el(el(cards,"div",label),"strong",_a(calc(values,i))||"–"));
        el(out,"p",values.filter(Number.isFinite).length+" Zahlen für Summe, Mittelwert, Minimum und Maximum. Belegte Felder enthalten auch Text.");
        const max=Math.max(1,...rows.map(r=>Math.abs(r[1])));
        table(out,[...heads,"Betrag"],rows.map(([label,n])=>{
          const bar=document.createElement("progress");bar.max=max;bar.value=Math.abs(n);
          return [label,_a(n),bar];
        }));
      }
    }
    options.onchange=refresh;refresh();
  }
  mode.onchange=range.onchange=render;
  render();dialog.showModal();
}

function data69Chart(sheet,chart) {
  const prior=sheet.chart;
  return qV(prior?.range===chart.range?{...chart,id:prior.id,title:prior.title}:{...chart,id:$e()});
}
