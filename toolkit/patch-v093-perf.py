"""Incremental local evaluation and a read-only virtual large CSV view."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    anchor='<button type="button" id="data-analysis"'
    assert header.count(anchor)==1
    header=header.replace(anchor,'<button type="button" id="data-large93" aria-haspopup="dialog">Große CSV…</button>'+anchor)
    header=header.replace('</head>','<style>'+STYLE+'</style></head>')
    anchor='Me("analysis").onclick=()=>data69Open(0)'
    edit(anchor,'Me("large93").onclick=csv93,'+anchor)
    anchor='function data69Open(initial) {'
    edit(anchor,SCRIPT+anchor)
    # Track actual reads, including empty cells, lookup arguments and ranges.
    # Imported multi-sheet workbooks still use full invalidation.
    anchor='function eb(t,{resolveSheet:e,formulaCache:n}={}){'
    edit(anchor,anchor.replace('formulaCache:n','formulaCache:n,local93=false')+'''const dependents93=new Map;
    let edges93=0;
    function observe93(key,parent){
      if(!local93||edges93>150000)return;
      if(!dependents93.has(key))dependents93.set(key,new Set);
      const parents=dependents93.get(key);
      if(!parents.has(parent)){parents.add(parent);edges93++}
    }
    ''')
    edit('let b=w?e?.(w):s;return b||bs("#BLATT!"),a(b,m,g)','let b=w?e?.(w):s;observe93(tr(m,g),u);return b||bs("#BLATT!"),a(b,m,g)')
    anchor='return(s,l)=>{try{return a(r,s,l)}catch(c){return c.message}}}function _a(t)'
    edit(anchor,'''const get93=(s,l)=>{try{return a(r,s,l)}catch(c){return c.message}};
    if(local93)get93.invalidate93=changes=>{
      if(edges93>150000||changes.length>512)return false;
      const keys=new Set(changes.map(item=>item.key)),values=i.get(t);
      for(const key of keys){
        values?.delete(key);
        for(const parent of dependents93.get(key)||[]) keys.add(parent);
      }
      return true;
    };
    return get93}function _a(t)''')
    edit('t.calculate??=eb(t.cells,{formulaCache:t.formulaCache','t.calculate??=eb(t.cells,{local93:!t.workbookId,formulaCache:t.formulaCache')
    edit('(e.cells?.length||e.formulaCache?.length||e.citationSettings||e.references?.length)&&nY(t);','''if(e.cells?.length||e.formulaCache?.length||e.citationSettings||e.references?.length){
      if(!t.workbookId&&!e.formulaCache?.length&&!e.citationSettings&&!e.references?.length&&t.calculate?.invalidate93?.(e.cells)) t.linkRevision=Symbol();
      else nY(t);
    }''')
    return header,bundle

STYLE="""
html body dialog#csv93{
 width:min(940px,94vw);padding:20px;max-height:92dvh;border:1px solid #87939570;border-radius:.6vmin;
 color:var(--at-ink);background:color-mix(in srgb,var(--at-paper,#fff) 70%,transparent);backdrop-filter:blur(32px);font:14px/1.45 system-ui;
 & header,& section{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
 & h2{margin:0 auto 0 0;font-size:20px}
 & label{display:grid;flex:1;min-width:120px}
 & :is(button,input,select){padding:8px;min-width:0;max-width:100%;background:transparent;color:inherit;border:1px solid #87939570;border-radius:.6vmin;font:inherit}
 & [role=status]{min-height:22px;margin:12px 0}
 & [role=table]{height:min(44vh,450px);overflow:auto;font-variant-numeric:tabular-nums}
 & [role=row]{display:flex;height:32px;align-items:center;border-bottom:1px solid #87939550;box-sizing:border-box}
 & [role=row]>span{width:152px;flex:none;padding:4px;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 & [role=row]:first-child{position:sticky;top:0;background:#0f1728;color:#f8fafb;z-index:1;font-weight:600}
}
@media (prefers-reduced-transparency:reduce){html body dialog#csv93{background:Canvas;color:CanvasText}}
"""
SCRIPT=r"""
function workerCSV93(){
  let rows=[],num=[],text=[],column=-1;
  const collator=new Intl.Collator('de',{numeric:true});
  self.onmessage=({data:{records,col,query,direction,id}})=>{
    if(records){rows=records;column=-1}
    if(column!==col){
      column=col;
      text=rows.map(row=>row[col].trim().toLowerCase());
      num=text.map(s=>s&&/^[+-]?\d+([.,]\d+)?$/.test(s)?Number(s.replace(',','.')):NaN);
    }
    const ids=[],needle=query.trim().toLowerCase();
    let sum=0,count=0,correction=0;
    for(let i=0;i<rows.length;i++){
      if(needle&&!text[i].includes(needle))continue;
      ids.push(i);
      if(Number.isFinite(num[i])){
        const value=num[i]-correction,next=sum+value;
        correction=(next-sum)-value;sum=next;count++;
      }
    }
    if(direction)ids.sort((a,b)=>{
      if(!text[a]||!text[b])return Number(!text[a])-Number(!text[b]);
      const na=Number.isFinite(num[a]),nb=Number.isFinite(num[b]);
      return direction*(na!==nb?Number(nb)-Number(na):na?num[a]-num[b]:collator.compare(text[a],text[b]));
    });
    const indexes=Uint32Array.from(ids);
    self.postMessage({id,indexes,sum,count},[indexes.buffer]);
  };
}
function csv93(){
  const dialog=document.createElement("dialog");dialog.id="csv93";
  dialog.setAttribute("aria-label","Große CSV auswerten");
  dialog.innerHTML='<header><h2>Große CSV auswerten</h2><button type="button">Schließen</button></header><p>Lokale Vorschau für bis zu 100.000 Datenzeilen. Die erste Zeile enthält die Überschriften. Das Tabellenblatt bleibt unverändert.</p><input aria-label="CSV-Datei" type="file" accept=".csv,text/csv"><section hidden><label>Spalte<select></select></label><label>Enthält<input type="search"></label><label>Reihenfolge<select><option value="0">Original</option><option value="1">Aufsteigend</option><option value="-1">Absteigend</option></select></label></section><div role="status"></div><div role="table" tabindex="0" aria-label="CSV-Vorschau" hidden><div></div></div>';
  const [col,order]=dialog.querySelectorAll('select'),[file,filter]=dialog.querySelectorAll('input');
  const grid=dialog.querySelector('[role=table]'),canvas=grid.firstChild,status=dialog.querySelector('[role=status]'),controls=dialog.querySelector('section');
  let headers,rows,indexes=[],job=0,frame,worker;
  function paint(){
    const start=Math.max(0,Math.floor(grid.scrollTop/32)-2);
    function line(fields,n){
      const row=document.createElement("div");
      row.setAttribute('role','row');row.setAttribute('aria-rowindex',n);
      for(const value of fields){
        const cell=document.createElement('span');cell.setAttribute('role',n===1?'columnheader':'cell');
        cell.textContent=value;cell.title=value;row.append(cell);
      }
      return row;
    }
    const space=document.createElement('div');space.style.height=(start*32)+'px';
    const nodes=[line(headers,1),space];
    for(let i=start;i<Math.min(indexes.length,start+22);i++)nodes.push(line(rows[indexes[i]],i+2));
    canvas.style.height=(indexes.length+1)*32+'px';
    canvas.style.width=152*headers.length+'px';
    grid.setAttribute('aria-rowcount',indexes.length+1);
    canvas.replaceChildren(...nodes);
  }
  grid.onscroll=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)};
  function query(records){
    status.textContent='Wird berechnet …';grid.setAttribute('aria-busy','true');
    worker.postMessage({records,id:++job,col:+col.value,query:filter.value,direction:+order.value});
  }
  controls.oninput=()=>query();
  file.onchange=async()=>{
    const source=file.files[0];if(!source)return;
    const generation=++job;
    controls.hidden=grid.hidden=true;
    worker?.terminate();cancelAnimationFrame(frame);
    status.textContent='Datei wird gelesen …';
    try{
      if(source.size>24*1024*1024)throw Error('Bitte eine CSV-Datei bis 24 MiB auswählen.');
      const text=await source.text();if(generation!==job||!dialog.open)return;
      const parsed=Hqe.default.parse(text,{skipEmptyLines:true,preview:100002});
      [headers,...rows]=parsed.data;
      if(parsed.errors.some(e=>e.type==='Quotes')||!rows.length||rows.length>100000||headers.length>80||rows.some(r=>r.length!==headers.length))throw Error('Bitte 1 bis 100.000 Zeilen und bis zu 80 gleichmäßig befüllte Spalten mit Kopfzeile auswählen.');
      col.replaceChildren(...headers.map((name,i)=>new Option(name||Rm(i),i)));
      filter.value='';order.value='0';
      const url=URL.createObjectURL(new Blob(['('+workerCSV93.toString()+')()'],{type:'text/javascript'}));
      try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
      worker.onerror=()=>{status.textContent='Auswertung fehlgeschlagen. Bitte die Datei erneut auswählen.'};
      worker.onmessage=({data})=>{
        if(data.id!==job||!dialog.open)return;
        indexes=data.indexes;
        grid.hidden=false;grid.scrollTop=0;paint();
        status.textContent=indexes.length.toLocaleString("de-DE")+' Zeilen · '+data.count.toLocaleString("de-DE")+' Zahlen · Summe '+data.sum.toLocaleString("de-DE",{maximumFractionDigits:12});
        grid.removeAttribute('aria-busy');
      };
      controls.hidden=false;query(rows);
    }catch(error){status.textContent=error.message}
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{job++;worker?.terminate();cancelAnimationFrame(frame);dialog.remove()};
  document.body.append(dialog);dialog.showModal();
}
"""
