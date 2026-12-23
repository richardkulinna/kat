function workerCSV93(){
  let records,column=-1,text=[],units=[],numbers=[],scale=0;
  const collator=new Intl.Collator('de',{numeric:true});
  // Sum integer decimal coefficients exactly, including values above MAX_SAFE_INTEGER.
  // Cache one column. Ordinary prices use the fast safe-integer path.
  function index(i){
    const value=records[i][column].trim().toLowerCase();
    text[i]=value;
    if(!value||value.length>256||!/^[+-]?\d+(?:[.,]\d+)?$/.test(value)){
      units[i]=null;numbers[i]=NaN;return;
    }
    const mark=value.search(/[.,]/);
    const depth=mark<0?0:value.length-mark-1;
    const raw=mark<0?value:value.slice(0,mark)+value.slice(mark+1);
    const amount=Number(raw);
    numbers[i]=Number.isSafeInteger(amount)?amount:BigInt(raw);
    units[i]=depth;
    scale=Math.max(scale,depth);
  }
  function display(value){
    const neg=value<0n;
    let digits=(neg?-value:value).toString().padStart(scale+1,'0');
    const before=digits.slice(0,digits.length-scale);
    const fraction=digits.slice(digits.length-scale).replace(/0+$/,'');
    return (neg?'-':'')+BigInt(before).toLocaleString('de-DE')+(fraction?','+fraction:'');
  }
  self.onmessage=({data:{rows,col,id,query,direction,change}})=>{
    if(rows){records=rows;column=-1}
    if(change)records[change.row][change.col]=change.value;
    if(column!==col){
      column=col;scale=0;
      for(let i=0;i<records.length;i++)index(i);
    }else if(change?.col===col)index(change.row);
    const needle=query.trim().toLowerCase(),indexes=new Uint32Array(records.length);
    // Aggregate each decimal place separately to avoid per-row conversions.
    const parts=Array(scale+1).fill(0);
    let used=0,count=0;
    for(let i=0;i<records.length;i++){
      if(needle&&!text[i].includes(needle))continue;
      indexes[used++]=i;
      const slot=units[i];
      if(slot===null)continue;
      const a=parts[slot],b=numbers[i];
      parts[slot]=(typeof a==='number'&&typeof b==='number'&&Number.isSafeInteger(a+b))?a+b:BigInt(a)+BigInt(b);
      count++;
    }
    const sum=parts.reduce((acc,val)=>acc*10n+BigInt(val),0n);
    const result=indexes.subarray(0,used);
    if(direction){
      const amounts=new Map;
      function exact(i){
        if(!amounts.has(i))amounts.set(i,BigInt(numbers[i])*10n**BigInt(scale-units[i]));
        return amounts.get(i);
      }
      result.sort((a,b)=>{
        if(!text[a]||!text[b])return Number(!text[a])-Number(!text[b]);
        const x=units[a],y=units[b];
        if(x===null||y===null)return direction*(x===y?collator.compare(text[a],text[b]):x===null?1:-1);
        const left=x===y?numbers[a]:exact(a),right=x===y?numbers[b]:exact(b);
        return direction*(left<right?-1:left>right?1:0);
      });
    }
    self.postMessage({id,indexes:result,count,total:display(sum)},[indexes.buffer]);
  };
}

// Preserve the source byte-for-byte outside edited fields, even after filtering,
// sorting, or editing quoted fields with embedded newlines.
function csvOutput102(source,sep,edits,rows,lines){
  const chunks=[];
  let previous=0,start=0,record=0,line=-1,col=0,quoted=false,applied=0;
  for(let i=0;i<=source.length;i++){
    const c=source[i];
    if(c==='"'&&(quoted||i===start)){
      if(quoted&&source[i+1]==='"')i++;
      else quoted=!quoted;
      continue;
    }
    if(quoted||!(c===sep||c==='\n'||c==='\r'||c===undefined))continue;
    const key=lines[line+1]===record?line*80+col:-1;
    if(line>=0&&edits.has(key)){
      const value=rows[line][col];
      chunks.push(source.slice(previous,start),'"'+value.replace(/"/g,'""')+'"');
      previous=i;applied++;
    }
    if(c===sep)col++;
    else{
      if(c==='\r'&&source[i+1]==='\n')i++;
      record++;if(lines[line+2]===record)line++;col=0;
    }
    start=i+1;
  }
  if(applied!==edits.size)throw Error('CSV-Struktur abweichend. Die Originaldatei bleibt unverändert.');
  chunks.push(source.slice(previous));
  const result=chunks.join('');
  const verified=Hqe.default.parse(result,{delimiter:sep});
  if(verified.errors.some(e=>e.type==='Quotes')||rows.some((row,i)=>{
    const next=verified.data[lines[i+1]];
    return !next||row.length!==next.length||row.some((cell,j)=>cell!==next[j]);
  }))throw Error('Der Vergleich mit der CSV-Datei ist fehlgeschlagen. Die Originaldatei bleibt unverändert.');
  return result;
}
function csv93(){
  const dialog=document.createElement('dialog');
  dialog.id='csv93';
  dialog.setAttribute('aria-label','Große CSV bearbeiten');
  dialog.innerHTML=`
    <header><h2>Große CSV</h2><button type="button" data-do="close">Schließen</button></header>
    <div data-pane="choose"><p>Bearbeite eine lokale Arbeitskopie mit bis zu 100.000 Zeilen. Du vergleichst alle Änderungen vor dem Speichern.</p>
    <input aria-label="CSV-Datei" type="file" accept=".csv,text/csv"></div>
    <div data-pane="sheet" hidden>
      <section><label>Spalte<select></select></label><label>Enthält<input type="search" placeholder="Spalte filtern"></label><label>Reihenfolge<select><option value="0">Original</option><option value="1">Aufsteigend</option><option value="-1">Absteigend</option></select></label></section>
      <div role="status"></div>
      <div role="table" tabindex="0" aria-label="Arbeitskopie" hidden><div></div></div>
      <form hidden>
        <label><span data-address></span><textarea rows="1" aria-label="Zellinhalt"></textarea></label>
        <label>Zeilenhöhe<input type="number" min="32" max="192" required></label>
        <label>Spaltenbreite<input type="number" min="72" max="640" required></label>
        <button type="submit" class="accent102">Übernehmen</button><button type="button" data-do="cancel">Abbrechen</button>
      </form>
      <footer><span data-info>Zelle zum Bearbeiten auswählen. Größen gelten für diese Ansicht.</span>
        <button type="button" data-do="undo" disabled>Rückgängig</button><button type="button" data-do="redo" disabled>Wiederholen</button>
        <button type="button" class="accent102" data-do="review" disabled>Vergleichen</button>
      </footer>
    </div>
    <div data-pane="diff" hidden>
      <h3>Änderungen vergleichen</h3><p data-name></p><div data-list></div>
      <section><button data-do="prev">Zurück</button><span data-page></span><button data-do="next">Weiter</button></section>
      <footer><button data-do="back">Weiter bearbeiten</button><button data-do="download">Kopie herunterladen</button>
        <button class="accent102" data-do="write">Original aktualisieren…</button></footer>
    </div>
    <div data-pane="leave" hidden><p>Die Arbeitskopie enthält ungespeicherte Eingaben.</p>
      <footer><button data-do="keep">Weiter bearbeiten</button><button data-do="discard">Änderungen verwerfen</button></footer>
    </div>
    <div role="alert"></div>`;
  const find=s=>dialog.querySelector(s),btn=name=>find('[data-do="'+name+'"]');
  const [col,order]=dialog.querySelectorAll('select'),[file,filter,height,width]=dialog.querySelectorAll('input');
  const grid=find('[role=table]'),canvas=grid.firstChild,status=find('[role=status]'),controls=find('section'),message=find('[role=alert]');
  const editor=find('form'),value=find('textarea'),title=find('h2'),heading=find('[data-address]');
  const edits=new Map,undo=[],redo=[],heights=new Map;
  let source,original,bom,delimiter,worker,headers,rows,columns,lines,offsets,indexes=[],job=0,frame,editing,selected,
      pane='choose',previousPane,page=0,writing=false,focusKey=0;
  const name=(key)=>Rm(key%80)+(Math.floor(key/80)+2);
  const number=n=>n.toLocaleString('de-DE');
  function show(next){
    pane=next;
    for(const node of dialog.querySelectorAll('[data-pane]'))node.hidden=node.dataset.pane!==next;
    message.textContent='';
  }
  function warn(error){message.textContent=error.message||String(error)}
  function reset(){
    btn('review').disabled=!edits.size;
    btn('review').textContent=edits.size?'Vergleichen ('+number(edits.size)+')':'Vergleichen';
    btn('undo').disabled=!undo.length;btn('redo').disabled=!redo.length;
  }
  function layout(){
    offsets=null;
    if(!heights.size)return;
    offsets=new Uint32Array(indexes.length+1);
    for(let i=0;i<indexes.length;i++)offsets[i+1]=offsets[i]+(heights.get(indexes[i])||32);
  }
  const topAt=i=>offsets?offsets[i]:i*32;
  function paint(){
    if(!headers||grid.hidden)return;
    const pos=grid.scrollTop;
    let lo=0,hi=indexes.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(topAt(mid+1)<=pos)lo=mid+1;else hi=mid}
    const start=Math.max(0,lo-2);
    const first=indexes[start]*80;
    const prior=document.activeElement,wasFocused=canvas.contains(prior);
    function line(fields,n,rowID){
      const row=document.createElement('div');
      row.setAttribute('role','row');row.setAttribute('aria-rowindex',n);
      if(heights.has(rowID))row.style.height=heights.get(rowID)+'px';
      for(let j=0;j<fields.length;j++){
        const cell=document.createElement('span');
        cell.setAttribute('role',n===1?'columnheader':'cell');
        cell.textContent=fields[j];cell.title=fields[j];cell.style.width=columns[j]+'px';
        if(n!==1){
          const key=rowID*80+j;
          cell.dataset.key=String(key);cell.setAttribute('aria-label',name(key)+' '+fields[j]);
          cell.tabIndex=-1;
          if(edits.has(key))cell.classList.add('changed102');
          if(key===selected)cell.classList.add('selected102');
        }
        row.append(cell);
      }
      return row;
    }
    const space=document.createElement('div');space.style.height=topAt(start)+'px';
    const nodes=[line(headers,1),space];
    for(let i=start;i<Math.min(indexes.length,start+22);i++)nodes.push(line(rows[indexes[i]],i+2,indexes[i]));
    canvas.style.height=(topAt(indexes.length)+32)+'px';
    canvas.style.width=columns.reduce((a,b)=>a+b,0)+'px';
    grid.setAttribute('aria-rowcount',indexes.length+1);
    canvas.replaceChildren(...nodes);
    const target=canvas.querySelector('[data-key="'+focusKey+'"]')||canvas.querySelector('[data-key="'+first+'"]');
    if(target)target.tabIndex=0;
    if(wasFocused)(target||grid).focus({preventScroll:true});
  }
  grid.onscroll=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)};
  function query(records,change,maintain=false){
    grid.setAttribute('aria-busy','true');
    if(!maintain)grid.scrollTop=0;
    worker.postMessage({rows:records,id:++job,col:+col.value,query:filter.value,direction:+order.value,change});
  }
  controls.oninput=()=>query();
  function openCell(cell){
    if(editing||!cell)return;
    const key=selected=focusKey=+cell.dataset.key,row=Math.floor(key/80),column=key%80;
    editing={row,col:column,key};
    heading.textContent=name(key)+' · '+(headers[column]||'Zelle');
    value.value=rows[row][column];height.value=heights.get(row)||32;width.value=columns[column];
    editor.hidden=false;find('footer').hidden=true;message.textContent='';
    controls.inert=true;grid.inert=true;
    paint();value.focus();value.select();
  }
  grid.onclick=e=>openCell(e.target.closest('[data-key]'));
  grid.onkeydown=e=>{
    const cell=e.target.closest('[data-key]');if(!cell)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();openCell(cell);return}
    const step={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(!step)return;
    e.preventDefault();
    const row=+cell.parentElement.getAttribute('aria-rowindex')-2+step[0],column=+cell.dataset.key%80+step[1];
    if(row<0||row>=indexes.length||column<0||column>=headers.length)return;
    focusKey=indexes[row]*80+column;
    if(topAt(row)<grid.scrollTop)grid.scrollTop=topAt(row);
    else if(topAt(row+1)+32>grid.scrollTop+grid.clientHeight)grid.scrollTop=topAt(row+1)+32-grid.clientHeight;
    paint();canvas.querySelector('[data-key="'+focusKey+'"]')?.focus();
  };
  function hideEditor(){
    editing=null;editor.hidden=true;find('footer').hidden=false;controls.inert=false;grid.inert=false;
    (canvas.querySelector('[data-key="'+focusKey+'"]')||grid).focus({preventScroll:true});
  }
  btn('cancel').onclick=hideEditor;
  function changeCell(edit,back){
    const {row,col,key}=edit,after=back?edit.before:edit.after;
    const [next,h,w]=after;
    if(h===32)heights.delete(row);else heights.set(row,h);
    columns[col]=w;
    const previous=rows[row][col];
    if(previous!==next){
      if(!edits.has(key))edits.set(key,previous);
      if(edits.get(key)===next)edits.delete(key);
      rows[row][col]=next;query(null,{row,col,value:next},true);
    }
    layout();paint();reset();
  }
  editor.onsubmit=e=>{
    e.preventDefault();
    const {row,col}=editing,before=[rows[row][col],heights.get(row)||32,columns[col]];
    const after=[value.value,+height.value,+width.value];
    if(after[0]===before[0].replace(/\r\n?/g,'\n'))after[0]=before[0];
    const edit={...editing,before,after};hideEditor();
    if(after.every((v,i)=>v===before[i]))return;
    undo.push(edit);redo.length=0;changeCell(edit,false);
  };
  value.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();editor.requestSubmit()}};
  btn('undo').onclick=()=>{const edit=undo.pop();redo.push(edit);changeCell(edit,true)};
  btn('redo').onclick=()=>{const edit=redo.pop();undo.push(edit);changeCell(edit,false)};
  dialog.addEventListener('keydown',e=>{
    if(pane!=='sheet'||editing||e.target===filter||!(e.ctrlKey||e.metaKey)||!['z','y'].includes(e.key.toLowerCase()))return;
    e.stopPropagation();e.preventDefault();
    btn(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo').click();
  },true);
  const canWrite=typeof window.showOpenFilePicker==='function';
  btn('write').hidden=!canWrite;
  function compare(next){
    const changes=[...edits],list=find('[data-list]');
    page=next;list.replaceChildren();
    const label=(before,after,address)=>{
      const line=document.createElement('div');
      for(const field of [address,before,after]){
        const cell=document.createElement('span');cell.textContent=field||'⟨leer⟩';line.append(cell);
      }
      list.append(line);
    };
    label('Original','Arbeitskopie','Zelle');
    for(const [key,old] of changes.slice(page*12,page*12+12))label(old,rows[Math.floor(key/80)][key%80],name(key));
    btn('prev').disabled=!page;btn('next').disabled=(page+1)*12>=changes.length;
    find('[data-page]').textContent=(page+1)+' / '+Math.ceil(changes.length/12);
    find('[data-page]').parentElement.hidden=changes.length<=12;
    find('[data-name]').textContent=original.name+' · '+number(changes.length)+(changes.length===1?' geänderte Zelle':' geänderte Zellen')+'. Alle Zeilen bleiben in der Originalreihenfolge. '+
      (canWrite?'Zum Aktualisieren wähle dieselbe Datei erneut aus.':'Lade die vollständige CSV als neue Datei herunter.');
    show('diff');btn('back').focus();
  }
  btn('review').onclick=()=>compare(0);
  btn('prev').onclick=()=>compare(page-1);btn('next').onclick=()=>compare(page+1);
  btn('back').onclick=()=>{show('sheet');btn('review').focus()};
  const output=()=>new Blob([bom?'\ufeff':'',csvOutput102(source,delimiter,edits,rows,lines)],{type:'text/csv;charset=utf-8'});
  btn('download').onclick=()=>{
    try{
      const url=URL.createObjectURL(output()),link=document.createElement('a');
      link.download=original.name.replace(/\.csv$/i,'')+' – Arbeitskopie.csv';link.href=url;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      message.textContent='Download angefordert. Das Original bleibt unverändert.';
    }catch(error){warn(error)}
  };
  btn('write').onclick=async()=>{
    if(writing)return;
    const review=find('[data-pane="diff"]');
    writing=review.inert=true;message.textContent='Datei wird geprüft …';
    let stream;
    try{
      const [handle]=await window.showOpenFilePicker({multiple:false});
      const selectedFile=await handle.getFile(),copy=output();
      if(selectedFile.name!==original.name||selectedFile.size!==original.size||
          await selectedFile.text()!==source)throw Error('Andere oder inzwischen geänderte Datei. Lade stattdessen eine Kopie herunter.');
      if(copy.size>24*1024*1024)throw Error('Die Arbeitskopie ist größer als 24 MiB. Lade sie separat herunter.');
      stream=await handle.createWritable();
      await stream.write(copy);await stream.close();stream=null;
      source=await copy.text();original=new File([copy],selectedFile.name);
      edits.clear();undo.length=redo.length=0;reset();show('sheet');paint();
      message.textContent='Original aktualisiert.';grid.focus();
    }catch(error){
      if(stream)try{await stream.abort()}catch{}
      message.textContent=error.name==='AbortError'?'Speichern abgebrochen. Die Arbeitskopie bleibt geöffnet.':'Speichern fehlgeschlagen. '+error.message;
    }finally{writing=review.inert=false}
  };
  file.onchange=async()=>{
    const input=file.files[0];if(!input)return;
    const generation=++job;message.textContent='Datei wird gelesen …';
    try{
      if(input.size>24*1024*1024)throw Error('Bitte eine CSV-Datei bis 24 MiB auswählen.');
      const bytes=new Uint8Array(await input.arrayBuffer());
      if(generation!==job||!dialog.open)return;
      bom=bytes[0]===239&&bytes[1]===187&&bytes[2]===191;
      try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
      catch{throw Error('Bitte die CSV-Datei als UTF-8 speichern.')}
      // Blank source lines must survive export, but must not bias delimiter detection.
      const probe=Hqe.default.parse(source.slice(0,131072),{preview:12,skipEmptyLines:true});
      const parsed=Hqe.default.parse(source,{preview:100003,delimiter:probe.errors.some(e=>e.type==='Delimiter')?'':probe.meta.delimiter});
      delimiter=parsed.meta.delimiter;
      rows=[];lines=[];
      for(let i=0;i<parsed.data.length;i++){
        const row=parsed.data[i];
        if(row.length===1&&row[0]==='')continue;
        if(!lines.length){headers=row;lines.push(i);continue}
        rows.push(row);lines.push(i);
      }
      if(parsed.errors.some(e=>e.type==='Quotes')||!rows.length||rows.length>100000||parsed.meta.truncated||headers.length>80||rows.some(r=>r.length!==headers.length))throw Error('Bitte 1 bis 100.000 Zeilen und bis zu 80 gleichmäßig befüllte Spalten mit Kopfzeile auswählen.');
      original=input;title.textContent=original.name;

      col.replaceChildren(...headers.map((title,i)=>new Option(title||Rm(i),i)));
      filter.value='';order.value='0';
      const url=URL.createObjectURL(new Blob(['('+workerCSV93.toString()+')()'],{type:'text/javascript'}));
      try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
      worker.onerror=()=>{status.textContent='Auswertung fehlgeschlagen. Bitte die Datei erneut auswählen.';grid.removeAttribute('aria-busy')};
      worker.onmessage=({data})=>{
        if(data.id!==job||!dialog.open)return;
        indexes=data.indexes;layout();paint();
        status.textContent=number(indexes.length)+' Zeilen · '+number(data.count)+' Zahlen · Summe '+data.total;
        grid.removeAttribute('aria-busy');
      };
      show('sheet');grid.hidden=false;
      columns=headers.map(()=>Math.min(640,Math.max(152,Math.floor((grid.clientWidth-16)/headers.length))));
      indexes=Uint32Array.from({length:rows.length},(_,i)=>i);
      paint();status.textContent='Summe wird berechnet …';query(rows);
    }catch(error){file.value='';warn(error)}
  };
  function close(){
    if(writing)return;
    if(pane==='leave'){btn('keep').click();return}
    if(!edits.size&&!editing){dialog.close();return}
    previousPane=pane;show('leave');btn('keep').focus();
  }
  btn('keep').onclick=()=>{show(previousPane);(editing?value:pane==='diff'?btn('back'):grid).focus()};
  btn('discard').onclick=()=>dialog.close();
  btn('close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();if(editing&&pane==='sheet')hideEditor();else close()};
  dialog.onclose=()=>{job++;worker?.terminate();cancelAnimationFrame(frame);dialog.remove()};
  document.body.append(dialog);dialog.showModal();
}
