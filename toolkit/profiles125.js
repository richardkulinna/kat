// Structured snapshots are kept in the calling editor. The comparison never
// opens, edits or rewrites a file on disk or in a second window.
const invoiceEditors125=new WeakMap();
function invoiceTarget125(entry){
  const {container,id,getLayout,setLayout,proof125}=entry;
  const title=container.closest('form')?.querySelector('[name=name]')?.value||'Rechnungsvorlage';
  return {area:'invoice-template',id,title,read:()=>container.isConnected?getLayout():null,
    write:next=>setLayout(next,true),paint:proof125};
}
function targets125(profileId,area,id){
  const list=[];
  const match=(type,key,doc)=>doc?.standard?.id===profileId&&(!area||(area===type&&id===key));
  if(!area||area==='design')for(const session of kd){
    const {id:key,document:doc}=session;
    if(!match('design',key,doc))continue;
    list.push({area:'design',id:key,title:doc.title,
      read:()=>TC(key)===session?session.document:null,
      write:next=>ec(next,session.selected,session)});
  }
  if(!area||area==='slides'){
    const decks=new Set(Pc.keys());
    if(rh&&zi)decks.add(zi);
    for(const key of decks){
      const read=()=>key===zi?(rh?ze:null):Pc.get(key)?.deck;
      const doc=read();
      if(!match('slides',key,doc))continue;
      list.push({area:'slides',id:key,title:doc.title,read,write:next=>{
        if(key===zi)return en(()=>{ze=next});
        const entry=Pc.get(key);
        uqe(entry.history,jfe(entry));
        entry.deck=next;entry.deckRevision=Symbol();entry.future.length=0;
        Hp();r1();
      }});
    }
  }
  if(!area||area==='invoice-template')for(const toolbar of document.querySelectorAll('.invoice-template-editor .invoice-standard-open')){
    const entry=invoiceEditors125.get(toolbar.parentElement);
    if(entry&&match('invoice-template',entry.id,entry.getLayout()))list.push(invoiceTarget125(entry));
  }
  return list;
}
const fields125={
  fill:'Füllung',color:'Farbe',stroke:'Kontur',strokeWidth:'Stärke',background:'Hintergrund',shapeStyle:'Form',
  radius:'Radius',font:'Schrift',size:'Größe',sizeY:'Rasterhöhe',text:'Farbname',iconStroke:'Symbolstärke',accent:'Akzent',pageFill:'Papier',
  headerFill:'Tabellenkopf',textInk:'Textfarbe',margin:'Seitenrand',density:'Zeilenabstand',margins:'Seitenränder',
  grid:'Raster anzeigen',snapGrid:'Einrasten',gridSize:'Rasterweite',snap:'Einrasten'
};
function plan125(area,source,profile){
  const changes=[],kept=[],prior=Xr(source.standard),next=Xr(profile);
  const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^#[a-f0-9]{6}$/i.test(a)?
    a.toLowerCase()===b.toLowerCase():toolkitInvoiceLayoutEqual(a,b);
  // Three-way comparison. Only replace a property if it still has the old
  // computed value. Never transfer geometry, content, IDs or interaction state.
  function merge(row,base,proposal,keys,where,page){
    let result=row;
    for(const k of keys){
      if(same(base[k],proposal[k]))continue;
      const local=!same(row[k],base[k]);
      if(same(row[k],proposal[k]))continue;
      (local?kept:changes).push({where,page,key:k,from:row[k],to:proposal[k]});
      if(local)continue;
      if(row===result)result={...row};
      result[k]=proposal[k];
    }
    return result;
  }
  const lock=(where,page)=>kept.push({where,page,key:'lock'});
  let result;
  if(area==='design'){
    const boards=Ax(source).map((board,page)=>{
      const label=board.artboardLabel||'Fläche '+(page+1);
      const full={...source,...board};
      const base=R2(full,prior,false),proposal=R2(full,next,false);
      const updated=merge(board,base,proposal,['background'],label,page);
      const layers=board.layers.map((item,k)=>{
        const where=label+' · '+(item.title||item.text||'Ebene '+(k+1));
        if(item.styleLock103||item.locked){lock(where,page);return item}
        const changed=merge(item,base.layers[k],proposal.layers[k],
          ['fill','stroke','font','radius','size','strokeWidth','iconStroke'],where,page);
        return changed===item?item:{...changed,sceneRoles:proposal.layers[k].sceneRoles};
      });
      return {...updated,layers};
    });
    result=Um(FT({...source,standard:next},boards,source.artboardIndex));
  }else if(area==='slides'){
    const project=p=>{
      const copy=structuredClone(source);
      ije(copy,p);
      return copy;
    };
    const base=project(prior),proposal=project(next);
    const slides=source.slides.map((slide,page)=>{
      const label='Folie '+(page+1),prev=base.slides[page],target=proposal.slides[page];
      const updated=merge(slide,prev,target,['background'],label,page);
      const motion=merge(slide.motion,prev.motion,target.motion,['color'],label+' · Effekt',page);
      const objects=slide.objects.map((item,k)=>{
        const where=label+' · '+(item.name||item.text?.slice(0,40)||'Objekt '+(k+1));
        if(item.styleLock103||item.locked){lock(where,page);return item}
        if(item.editorInk||item.presentationInk)return item;
        const keys=['fill','stroke','font','color','size','radius','strokeWidth','iconStroke','shapeStyle'];
        if(item.templateStyle?.swatch)keys.push('text');
        const changed=merge(item,prev.objects[k],target.objects[k],keys,where,page);
        return changed===item?item:{...changed,templateStyle:target.objects[k].templateStyle};
      });
      return {...updated,templateBackground:target.templateBackground,motion,objects};
    });
    const h=Xh[source.aspect][1];
    let design=source.design;
    if(next.presentationGrid&&prior.presentationGrid){
      const settings=p=>D2({...design,...p.presentationGrid},1200,h);
      design=merge(design,settings(prior),settings(next),['grid','size','sizeY','snapGrid'],'Folienraster',0);
    }
    const margins=p=>({margins:Az(p.presentationMargins,h)});
    const frame=next.presentationMargins&&prior.presentationMargins?
      merge(source,margins(prior),margins(next),['margins'],'Präsentation',0):source;
    result={...frame,slides,design,standard:next};
  }else{
    const layout=toolkitInvoiceDefaultEditorialLayout(source);
    const base=toolkitInvoiceApplyStandard(layout,prior),proposal=toolkitInvoiceApplyStandard(layout,next);
    const updated=merge(layout,base,proposal,['font','accent','headerFill','textInk','pageFill','margin','density'],'Vorlage',0);
    const blocks={...layout.editorial.blocks};
    for(const [key,box] of Object.entries(blocks)){
      if(key==='logo')continue;
      const name=key==='title'?'Rechnungstitel':toolkitInvoiceBlockTitles[key]||'Textblock';
      blocks[key]=merge(box,base.editorial.blocks[key],proposal.editorial.blocks[key],['font','color'],name,0);
    }
    result=toolkitInvoiceLayout({...updated,standard:next,editorial:{...layout.editorial,blocks}});
  }
  return {changes,kept,result};
}
async function render125(target,doc,page,slot){
  if(target.paint)return target.paint(doc,slot,page);
  if(target.area==='slides')return wqe(doc,slot,page,false);
  const boards=Ax(doc),board=boards[page];
  const svg=yr('svg',{viewBox:'0 0 '+board.width+' '+board.height});
  HT(svg,{...doc,...board});
  slot.append(svg);
  return boards.length;
}
function compareProfiles125(profile,targets,done,remote){
  if(!targets.length||document.getElementById('profiles125'))return;
  const dialog=Po('dialog');
  dialog.id='profiles125';
  dialog.setAttribute('aria-labelledby','title125');
  dialog.innerHTML=`
    <header><h2 id="title125">Standard vergleichen</h2><button type="button" data-cancel>Abbrechen</button></header>
    <div class="content125">
      <label data-document>Vorlage<select></select></label>
      <p data-title></p>
      <div class="pair125">
       <figure><figcaption>Aktuell</figcaption><div data-proof></div></figure>
       <figure><figcaption>Mit Standard</figcaption><div data-proof></div></figure>
      </div>
      <nav aria-label="Vorschauseiten" hidden><button type="button" data-prev>Zurück</button><span></span><button type="button" data-next>Weiter</button></nav>
      <details><summary></summary><ol></ol><button type="button" data-more>Weitere anzeigen</button></details>
    </div>
    <footer><span role="status"></span><button type="button" data-apply>Übernehmen</button></footer>`;
  const find=s=>dialog.querySelector(s),apply=find('[data-apply]'),picker=find('select'),status=find('[role=status]');
  const back=find('[data-prev]'),forward=find('[data-next]'),more=find('[data-more]'),nav=find('nav'),list=find('ol');
  const label={design:'Design',slides:'Present','invoice-template':'Rechnungen'};
  for(const [i,t] of targets.entries())picker.add(new Option(label[t.area]+' · '+t.title,String(i)));
  find('[data-document]').hidden=targets.length===1;
  let plan,current,target,page,revision=0,count,offset,saved;
  const format=value=>value==null?'Automatisch':typeof value==='boolean'?(value?'An':'Aus'):
    typeof value==='object'?Object.values(value).join(' / '):String(value)||'Standard';
  function append(){
    const total=plan.changes.length+plan.kept.length;
    const end=Math.min(offset+50,total);
    while(offset<end){
      const local=offset>=plan.changes.length;
      const item=local?plan.kept[offset-plan.changes.length]:plan.changes[offset];
      offset++;
      const line=Po('li'),text=item.key==='lock'?'Geschützt':
        (fields125[item.key]||item.key)+' · '+format(item.from)+(local?' bleibt':' → '+format(item.to));
      line.append(Po('span',item.where),Po('strong',text));
      list.append(line);
    }
    more.hidden=offset>=total;
  }
  more.onclick=append;
  async function draw(){
    const run=++revision;
    const panes=[...dialog.querySelectorAll('[data-proof]')].map(host=>{
      const slot=Po('div');slot.inert=true;host.replaceChildren(slot);return slot;
    });
    apply.disabled=back.disabled=forward.disabled=true;
    status.textContent='Vorschau wird erstellt …';
    try{
      const pages=await Promise.all([current,plan.result].map((doc,i)=>render125(target,doc,page,panes[i])));
      if(run!==revision||!dialog.open)return;
      count=Math.max(...pages);
      nav.hidden=count<=1;
      find('nav span').textContent=({design:'Fläche',slides:'Folie'}[target.area]||'Seite')+' '+(page+1)+' von '+count;
      back.disabled=page<=0;forward.disabled=page>=count-1;
      apply.disabled=toolkitInvoiceLayoutEqual(current.standard,plan.result.standard)&&!plan.changes.length;
      status.textContent=apply.disabled?'Der Standard ist aktuell.':target.paint?'Nur die Vorlage ändert sich. Danach bitte speichern.':
        'Nur dieses Dokument ändert sich. Strg + Z macht es rückgängig.';
    }catch{
      if(run===revision)status.textContent='Vorschau nicht verfügbar. Es wurde nichts übernommen.';
    }
  }
  function select(){
    target=targets[picker.selectedIndex];
    find('.pair125').hidden=find('details').hidden=false;
    apply.disabled=true;
    try{
      const live=target.read();
      if(live?.standard?.id!==profile.id)throw Error();
      current=structuredClone(live);
      plan=plan125(target.area,current,profile);
      const old=current.standard;
      find('[data-title]').textContent=(targets.length===1?label[target.area]+' · '+target.title+' · ':'')+profile.name+' · '+
        (old.revision===profile.revision?profile.revision:old.revision+' → '+profile.revision);
      find('summary').textContent=plan.changes.length+(plan.changes.length===1?' Änderung':' Änderungen')+
        (plan.kept.length?' · '+plan.kept.length+' lokal beibehalten':'');
      offset=0;list.replaceChildren();append();
      page=plan.changes[0]?.page||0;
      draw();
    }catch{
      revision++;status.textContent='Vorlage nicht verfügbar. Öffne den Vergleich erneut.';
      find('.pair125').hidden=find('details').hidden=nav.hidden=true;
    }
  }
  picker.onchange=select;
  back.onclick=()=>{if(page>0){page--;draw()}};
  forward.onclick=()=>{if(page+1<count){page++;draw()}};
  find('[data-cancel]').onclick=()=>dialog.close();
  if(remote)try{saved=localStorage.getItem(Pne)}catch{}
  apply.onclick=()=>{
    if(apply.disabled||!dialog.open)return;
    apply.disabled=true;
    try{
      if(!toolkitInvoiceLayoutEqual(target.read(),current)||
        remote&&((saved!==undefined&&saved!==localStorage.getItem(Pne))||
          !toolkitInvoiceLayoutEqual(profile,aE().find(p=>p.id===profile.id)))){
        status.textContent='Die Vorlage oder das Profil hat sich geändert. Öffne den Vergleich erneut.';return;
      }
      target.write(plan.result);
    }catch{
      status.textContent='Übernahme fehlgeschlagen. Prüfe den Stand der Vorlage.';return;
    }
    dialog.close();done();
  };
  dialog.addEventListener('close',()=>{revision++;dialog.remove()},{once:true});
  document.body.append(dialog);dialog.showModal();select();
}
