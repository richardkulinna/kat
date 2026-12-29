// Monotone line anchors. Limit candidate pairs for repeated lines, then
// use their occurrence order. Space and work stay bounded on uniform input.
function hunks126(before,after){
  let start=0,end=before.length,tail=after.length;
  while(start<end&&start<tail&&before[start]===after[start])start++;
  while(end>start&&tail>start&&before[end-1]===after[tail-1]){end--;tail--}
  if(start===end&&start===tail)return [];
  const positions=new Map(),chains=[];
  for(let i=start;i<tail;i++){
    let list=positions.get(after[i]);
    if(!list)positions.set(after[i],list={at:[],next:0});
    list.at.push(i);
  }
  function visit(i,j){
    let lo=0,hi=chains.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(chains[mid].j<j)lo=mid+1;else hi=mid;
    }
    if(chains[lo]?.j!==j)chains[lo]={i,j,prev:chains[lo-1]};
  }
  for(let i=start;i<end;i++){
    const list=positions.get(before[i]);
    if(!list)continue;
    if(list.at.length>8){
      if(list.next<list.at.length)visit(i,list.at[list.next++]);
    }else for(let k=list.at.length-1;k>=0;k--)visit(i,list.at[k]);
  }
  const changes=[];
  for(let node=chains.at(-1);node;node=node.prev){
    if(node.i+1!==end||node.j+1!==tail)changes.push({a:node.i+1,b:end,c:node.j+1,d:tail});
    end=node.i;tail=node.j;
  }
  if(start!==end||start!==tail)changes.push({a:start,b:end,c:start,d:tail});
  changes.reverse();
  // Never offer the deletion and reinsertion of a moved line separately.
  // This keeps a sorted list intact when accepting only part of the diff.
  const removed=new Map(),through=changes.map((_,i)=>i);
  changes.forEach((h,i)=>{
    for(let k=h.a;k<h.b;k++){
      const span=removed.get(before[k]);
      if(span)span.last=i;
      else removed.set(before[k],{first:i,last:i});
    }
  });
  changes.forEach((h,i)=>{
    for(let k=h.c;k<h.d;k++){
      const origin=removed.get(after[k]);
      if(origin){
        // A duplicate may be removed in several hunks and reinserted
        // together. Treat every affected occurrence as one operation.
        const first=Math.min(i,origin.first);
        through[first]=Math.max(through[first],i,origin.last);
      }
    }
  });
  const grouped=[];
  for(let i=0;i<changes.length;i++){
    const first=changes[i];
    let last=through[i];
    while(i<last)last=Math.max(last,through[++i]);
    grouped.push(first===changes[i]?first:{...first,b:changes[i].b,d:changes[i].d,moved:true});
  }
  return grouped;
}
function lines126(raw){
  const text=[],seps=[],positions=[0];
  let at=0;
  for(const match of raw.matchAll(/\r\n?|\n/g)){
    if(text.length>=49999)throw Error('Vergleiche höchstens 50.000 Zeilen auf einmal.');
    text.push(raw.slice(at,match.index));seps.push(match[0]);
    at=match.index+match[0].length;
    positions.push(at);
  }
  text.push(raw.slice(at));
  return {text,seps,positions,raw};
}
function combine126(base,proposal,picked){
  // Use native line separators from the original, including mixed CRLF/LF.
  // Edits are expressed in original offsets for one CodeMirror transaction.
  const {text,positions,seps,raw}=base;
  const changes=[],pieces=[];
  let pos=0;
  for(const h of picked){
    let from=positions[h.a]??raw.length,to=positions[h.b]??raw.length;
    const tail=h.b>=text.length,parts=[];
    const separator=k=>seps[k]??seps.at(-1)??'\n';
    if(tail&&h.a>0){
      from=positions[h.a-1]+text[h.a-1].length;
      if(h.d>h.c)parts.push(separator(h.a-1));
    }
    for(let i=h.c;i<h.d;i++){
      parts.push(proposal[i]);
      if(i+1<h.d||!tail)parts.push(separator(h.a+i-h.c));
    }
    const insert=parts.join('');
    pieces.push(raw.slice(pos,from),insert);
    changes.push({from,to,insert});pos=to;
  }
  pieces.push(raw.slice(pos));
  return {text:pieces.join(''),changes};
}

function suggest126({name,mode,output,targets,closed}){
  const dialog=Po('dialog');
  dialog.id='suggest126';dialog.setAttribute('aria-labelledby','title126');
  dialog.innerHTML=`
    <header><h2 id="title126">Vorschlag in Code</h2><button type="button" data-discard>Verwerfen</button></header>
    <div class="target126">
      <label>Übernehmen in<select></select></label>
      <p data-info></p>
    </div>
    <div class="split126">
      <section><h3>Vorschlag bearbeiten</h3><div data-editor></div></section>
      <section>
        <div class="choices126"><h3>Änderungen</h3><label><input type="checkbox" data-all>Alle</label></div>
        <div data-list></div>
        <nav aria-label="Abschnitte" hidden><button type="button" data-prev>Zurück</button><span></span><button type="button" data-next>Weiter</button></nav>
      </section>
    </div>
    <footer><span role="status"></span><button type="button" data-apply>Auswahl übernehmen</button></footer>`;
  dialog.querySelector('h2').prepend(kv('module:text','code-mark126'));
  const find=s=>dialog.querySelector(s),picker=find('select'),info=find('[data-info]');
  const list=find('[data-list]'),status=find('[role=status]'),apply=find('[data-apply]'),all=find('[data-all]');
  const prev=find('[data-prev]'),next=find('[data-next]'),nav=find('nav'),pageSize=16;
  let base,target,proposal,items=[],selected=new Set(),offset=0,timer,ready=false,view;
  function showState(){
    all.checked=!!items.length&&selected.size===items.length;
    all.indeterminate=!!selected.size&&!all.checked;
    all.disabled=!ready||!items.length;
    apply.disabled=!ready||!selected.size;
    status.textContent=items.length?selected.size+' von '+items.length+(items.length===1?' Änderung':' Änderungen')+' ausgewählt':
      'Keine Unterschiede. Bearbeite den Vorschlag in Code.';
  }
  const lineRange=(a,b)=>a===b?'Einfügen ab Zeile '+(a+1):b===a+1?'Zeile '+b:'Zeilen '+(a+1)+' bis '+b;
  function fragment(lines,start,end,kind){
    const pre=Po('pre');
    pre.dataset.kind=kind;
    const label=kind==='before'?'Bisher':'Vorschlag';
    const value=lines.slice(start,end).join('\n');
    const text=value?value.slice(0,2002).replace(/^$/gm,'↵').replace(/\t/g,'⇥  ').replace(/^ +| +$/gm,m=>'·'.repeat(m.length)):
      end===start?'Kein Text':'Leerzeile';
    pre.append(Po('span',label),document.createTextNode(text.length>1000?Array.from(text).slice(0,1000).join('')+' …':text));
    return pre;
  }
  function draw(){
    const frag=document.createDocumentFragment();
    for(let i=offset;i<Math.min(items.length,offset+pageSize);i++){
      const h=items[i],line=Po('article'),label=Po('label'),check=Po('input'),jump=Po('button','Zur Stelle');
      check.type='checkbox';check.checked=selected.has(h);check.dataset.hunk=i;
      check.onchange=()=>{
        if(!ready)return;
        if(check.checked)selected.add(h);else selected.delete(h);
        showState();
      };
      const where=lineRange(h.a,h.b)+(h.moved?' · Umsortiert':'');
      label.append(check,where);
      jump.type='button';jump.setAttribute('aria-label','In Code anzeigen · '+where);
      jump.onclick=()=>{
        if(!ready)return;
        const doc=view.state.doc;
        const anchor=h.c<doc.lines?doc.line(h.c+1).from:doc.length;
        const head=h.d>h.c?doc.line(h.d).to:anchor;
        view.dispatch({selection:{anchor,head},effects:Dt.scrollIntoView(anchor,{y:'center'})});
        view.focus();
      };
      line.append(label,jump,fragment(base.text,h.a,h.b,'before'),fragment(proposal,h.c,h.d,'after'));
      frag.append(line);
    }
    if(!items.length)frag.append(Po('p','Eigene Änderungen erscheinen hier, sobald du tippst.'));
    list.replaceChildren(frag);list.scrollTop=0;list.inert=false;
    nav.hidden=items.length<=pageSize;
    find('nav span').textContent=(offset+1)+'–'+Math.min(offset+pageSize,items.length);
    prev.disabled=!offset;next.disabled=offset+pageSize>=items.length;
    showState();
  }
  function review(){
    clearTimeout(timer);
    if(!dialog.open)return;
    try{
      const text=view.state.doc.toString();
      if(text.length>2000000)throw Error('Der Vorschlag ist länger als zwei Millionen Zeichen.');
      const original=targets[picker.selectedIndex];
      if(target!==original){selected.clear();offset=0}
      const wasSelected=new Map();
      for(const h of selected)wasSelected.set(h.a+':'+h.b,proposal.slice(h.c,h.d).join('\n'));
      target=original;
      info.textContent=target.info;
      base=lines126(target.text);proposal=lines126(text).text;
      items=hunks126(base.text,proposal);
      selected=new Set(items.filter(h=>wasSelected.has(h.a+':'+h.b)&&
        wasSelected.get(h.a+':'+h.b)===proposal.slice(h.c,h.d).join('\n')));
      ready=true;
      if(offset>=items.length)offset=0;
      draw();
    }catch(error){
      ready=false;selected.clear();items=[];
      list.replaceChildren();nav.hidden=all.disabled=apply.disabled=true;status.textContent=error.message;
    }
  }
  function invalidate(){
    if(!dialog.open)return;
    ready=false;all.disabled=apply.disabled=prev.disabled=next.disabled=list.inert=true;
    clearTimeout(timer);timer=setTimeout(review,90);
  }
  all.onchange=()=>{if(ready){selected=new Set(all.checked?items:[]);draw()}};
  prev.onclick=()=>{if(ready&&offset){offset-=pageSize;draw()}};
  next.onclick=()=>{if(ready&&offset+pageSize<items.length){offset+=pageSize;draw()}};
  for(const [i,t] of targets.entries())picker.add(new Option(t.label,String(i)));
  picker.disabled=targets.length===1;
  picker.onchange=review;
  apply.disabled=true;
  apply.onclick=()=>{
    if(!ready||!dialog.open||!selected.size||targets[picker.selectedIndex]!==target||view.composing)return;
    const {text,changes}=combine126(base,proposal,items.filter(h=>selected.has(h)));
    try{target.commit(text,changes)}
    catch(error){status.textContent=error.message;return}
    dialog.close();
  };
  const cancel=()=>{if(dialog.open)dialog.close()};
  find('[data-discard]').onclick=cancel;
  dialog.addEventListener('close',()=>{
    clearTimeout(timer);view?.destroy();dialog.remove();closed();
  },{once:true});
  document.body.append(dialog);
  try{
    dialog.showModal();
    // Code's EditorView, language support and undo stack without VZt or any
    // session, autosave, comment, preview or shared history callbacks.
    const state=Wi.create({doc:output,extensions:[
      ttt(),U5e(),W5e(),$5e(),Q5e(),yve(),kve({name,mode}),
      a2.of([{key:'Tab',run:toolkitCodeIndent,shift:Xwe},...Vtt,...stt]),
      Wi.tabSize.of(jf.tabWidth),Uv.of('\t'),toolkitCodeEditing(),Dt.lineWrapping,jf.numbers?Oee():[],
      Dt.contentAttributes.of({'aria-label':'Flow-Vorschlag bearbeiten',spellcheck:'false'}),
      Dt.updateListener.of(update=>{if(update.docChanged)invalidate()})
    ]});
    view=new Dt({parent:find('[data-editor]'),state});
    review();view.focus();
  }catch(error){cancel();throw error}
  return cancel;
}
