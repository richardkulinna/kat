"""Named tab sets. References use stable identities, never a fuzzy filename match."""
GROUPS = r"""
var openGroupEntry88;
async function tabGroups88() {
  if (toolkitIsWebsitePreview() || document.getElementById('tab-groups88')) return;
  const key='kulinna.toolkit.tab-groups88'+toolkitDocumentUiScope();
  const tabs=()=>toolkitStripDocuments(Ls).filter(t=>t.workspace && t.id && toolkitAccountLetsOpen(t.workspace));
  const live=item=>tabs().find(t=>t.workspace===item.workspace && item.id===t.id);
  const title=item=>($k[item.workspace]?.name||item.workspace)+' · '+(item.title||item.filename||'Ohne Titel');
  const current=tabs();
  const d=document.createElement('dialog');
  d.id='tab-groups88';
  d.setAttribute('aria-label','Tabgruppen');
  document.body.append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});
  const el=(parent,tag,text)=>{
    const node=document.createElement(tag);
    if(text!=null) node.textContent=text;
    parent.append(node);return node;
  };
  const button=(parent,text,action)=>{
    const b=el(parent,'button',text);
    b.type='button';
    b.onclick=async()=>{
      if(d.hasAttribute('aria-busy'))return;
      d.setAttribute('aria-busy','true');
      try{await action()}catch(error){status.textContent=error.message||'Aktion fehlgeschlagen.'}
      finally{d.removeAttribute('aria-busy')}
    };
    return b;
  };
  const head=el(d,'header');
  el(head,'h2','Tabgruppen');
  button(head,'Schließen',()=>d.close());
  const status=el(d,'p');status.setAttribute('role','status');
  d.showModal();
  let raw=localStorage.getItem(key), groups, files;
  try {
    groups=JSON.parse(raw||'[]');
    if(!Array.isArray(groups)||!groups.every(g=>Array.isArray(g?.items)&&g.items.every(t=>t&&typeof t.workspace==='string'&&t.id))) throw Error();
    files=(await Br('documents')).filter(f=>!f.deletedAt&&!f.template&&Ls[f.workspace]&&toolkitAccountLetsOpen(f.workspace)&&
      (f.blob instanceof Blob||f.nativeFileId||f.browserFileHandle));
  } catch { status.textContent='Tabgruppen oder Documents konnten nicht geladen werden.';return }
  if(!d.open)return;
  const persist=next=>{
    if(localStorage.getItem(key)!==raw) throw Error('In einem anderen Fenster geändert. Bitte Tabgruppen erneut öffnen.');
    const data=JSON.stringify(next);
    localStorage.setItem(key,data);raw=data;groups=next;
  };
  const fileFor=t=>files.find(f=>f.workspace===t.workspace && (t.archive?f.id===t.archive:
    f.documentId===t.id||f.id===SNe(t.workspace,t.id)||t.nativeFileId&&t.nativeFileId===f.nativeFileId));
  const ref=t=>({workspace:t.workspace,id:t.id,title:t.title||t.filename,archive:fileFor(t)?.id});
  const items=current.map(ref);
  const active=Math.max(0,current.findIndex(t=>t.workspace===_u&&t.active));
  const row=el(d,'section');
  const name=el(row,'input');name.placeholder='Name der Tabgruppe';name.maxLength=70;
  name.setAttribute('aria-label',name.placeholder);
  const unbound=items.filter(t=>!t.archive);
  const save=button(row,'Gruppe speichern',async()=>{
    const label=name.value.trim();
    if(!label||groups.some(g=>g.name.toLowerCase()===label.toLowerCase()))throw Error('Bitte einen neuen Gruppennamen eingeben.');
    const pending=[];
    for(const t of unbound){
      const record=live(t);
      if(!record || record.nativeWindow)throw Error('Bitte zuerst alle externen Tabs in Documents speichern.');
      const blob=await toolkitClosedFile(record,Ls[t.workspace]);
      if(!blob.name)throw Error(title(t)+' zuerst in Documents speichern.');
      const entry=await toolkitUniqueArchiveEntry({workspace:t.workspace,id:$e(),documentId:t.id,
        title:t.title||blob.name,filename:blob.name,folder:'',blob,modified:Date.now(),destination:'library'},pending);
      pending.push(entry);
    }
    if(pending.length){
      await dr(pending.map(value=>({table:'documents',key:value.id,value})));
      files.push(...pending);
      for(const t of unbound)t.archive=fileFor(t)?.id;
      unbound.length=0;help.textContent=items.length+' Tabs in aktueller Reihenfolge. Bestehende Dateien bleiben unverändert.';
      document.dispatchEvent(new Event('kulinna:archive-changed'));
    }
    persist([{name:label,active,items},...groups]);
    name.value='';status.textContent='Gruppe gespeichert.';render();
  });
  save.disabled=name.disabled=!items.length;
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click()}};
  const help=el(d,'p',!items.length?'Öffne Dokumente, um eine Gruppe anzulegen.':
    items.length+' Tabs in aktueller Reihenfolge. '+(unbound.length?
    'Beim Speichern werden '+unbound.length+' bisher nicht zugeordnete Tabs als Kopien in Documents abgelegt. ':'')+
    'Bestehende Dateien bleiben unverändert.');
  const list=el(d,'div');
  const open=async group=>{
    const missed=[];
    for(const item of group.items){
      if(live(item))continue;
      try{
        const entry=fileFor(item);
        if(!entry)throw Error();
        await openGroupEntry88(entry);
        if(!live(item)&&!go)throw Error();
      }catch{missed.push(title(item))}
    }
    const finish=()=>{
      const rows=group.items.map(live);
      const ordered=rows.filter(Boolean);
      toolkitSaveTabOrder([...ordered,...tabs()].map(t=>t.documentKey));
      const target=rows[group.active]||ordered[0];
      if(target)Fm(target,Ls,us);
    };
    if(missed.length){
      status.textContent='Bitte neu zuordnen oder erneut versuchen: '+missed.join(', ');
      return;
    }
    d.close();
    finish();
    if(go){
      // Secondary windows announce their tabs asynchronously.
      let timer;
      const sync=()=>{
        if(group.items.every(live)){
          clearTimeout(timer);
          document.removeEventListener('kulinna:documents',sync);
          finish();
        }
      };
      if(!group.items.every(live)){
        document.addEventListener('kulinna:documents',sync);
        timer=setTimeout(()=>document.removeEventListener('kulinna:documents',sync),8000);
      }
    }
  };
  function render(){
    list.replaceChildren();
    for(const g of groups){
      const details=el(list,'details');
      el(details,'summary',g.name+' · '+g.items.length);
      const assigned=new Set(g.items.map(t=>fileFor(t)?.id));
      g.items.forEach((item,index)=>{
        const row=el(details,'section');
        const found=live(item)||fileFor(item);
        el(row,'span',title(found||item)+(found?'':' · fehlt'));
        const select=el(row,'select');
        select.setAttribute('aria-label','Neu zuordnen · '+title(item));
        select.add(new Option('Neu zuordnen …',''));
        for(const f of files.filter(f=>f.workspace===item.workspace&&
          !assigned.has(f.id))){
          select.add(new Option((f.folder?f.folder+' / ':'')+(f.filename||f.title),f.id));
        }
        select.onchange=()=>{
          const f=files.find(f=>f.id===select.value);
          if(!f)return;
          const items=g.items.slice();
          items[index]={workspace:f.workspace,archive:f.id,id:f.documentId||f.id,title:f.title||f.filename};
          try{
            persist(groups.map(group=>group===g?{...g,items}:group));
            status.textContent='Zuordnung geändert.';render();
          }catch(error){status.textContent=error.message}
        };
      });
      const actions=el(details,'section');
      button(actions,'Gruppe öffnen',()=>open(g));
      button(actions,'Gruppe entfernen',()=>{
        persist(groups.filter(row=>row!==g));
        status.textContent='Gruppe entfernt. Alle Dateien bleiben erhalten.';render();
      });
      details.open=g===groups[0];
    }
  }
  render();
  if(items.length)name.focus();
}
"""
CSS = """
<style>
#tab-groups88 {
  width:min(600px,94vw);max-height:85vh;overflow:auto;box-sizing:border-box;
  background:rgb(24 22 35 / 70%)!important;backdrop-filter:blur(32px) saturate(135%);
  color:white;color-scheme:dark;padding:24px;border:1px solid #fff4;border-radius:20px;
}
#tab-groups88 :is(header,section){display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-block:8px;background:transparent!important}
#tab-groups88 :is(span,input,h2){flex:1;min-width:120px;overflow-wrap:anywhere;margin:0}
#tab-groups88 :is(input,summary,button,select){color:white;background:transparent!important;border:0;box-shadow:none;padding:8px;cursor:pointer;max-width:100%;font:inherit}
#tab-groups88 input{border-bottom:1px solid #fff7;cursor:text}
#tab-groups88 select{width:min(185px,100%)}
#tab-groups88 details{border-top:1px solid #fff4;padding:8px 0}
#tab-groups88 summary{font-weight:650;overflow-wrap:anywhere}
#tab-groups88 button:is(:hover,:focus-visible){text-decoration:underline}
#tab-groups88 p{font-size:.92em;line-height:1.5}
#tab-groups88[aria-busy=true]{cursor:progress}
</style>
"""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1: raise ValueError('Group anchor '+old)
        bundle=bundle.replace(old,new,1)
    hook='const toolkitWebsiteOpenedSamples = new Set();'
    edit(hook,hook+GROUPS)
    hook='toolkitInstallFullText({apps:r,catalog:i,go:n,openArchive:'
    edit(hook,'openGroupEntry88=async record=>A(record.workspace,await y(record),{...record,documentId:record.documentId||record.id});\n    '+hook)
    hook='{label:"Speicherübersicht",icon:"save",category:k,'
    edit(hook,'{label:"Tabgruppen",icon:"save",category:k,terms:"gruppe tabs öffnen speichern",run:tabGroups88},'+hook)
    hook='...toolkitCloseTabItems82(w.record,t),'
    edit(hook,hook+'{label:"Tabgruppen",icon:"save",action:tabGroups88},')
    hook='items:[{icon:"power",label:"Alles speichern und Toolkit beenden"'
    edit(hook,'items:[{label:"Tabgruppen",icon:"save",action:tabGroups88},{icon:"power",label:"Alles speichern und Toolkit beenden"')
    return header.replace('</head>',CSS+'</head>'),bundle
