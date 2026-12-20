"""One local template library, four document adapters. No remote fonts or media."""
def apply(header,bundle):
    for app,anchor in [('writer','<button type="button" data-cmd="new" data-ui-icon="file-plus">Neue Datei</button>'),
                       ('slides','<button type="button" id="slides-new"'),('design','<button id="design-new"'),('motion','<button id="motion-new"')]:
        assert header.count(anchor)==1,anchor
        end=header.index('</button>',header.index(anchor))+9
        header=header[:end]+f'<button type="button" data-project95="{app}" aria-haspopup="dialog" data-ui-icon="palette">Projektvorlage</button>'+header[end:]
    anchor='function Kot(){toolkitWriter'
    assert bundle.count(anchor)==1
    return header.replace('</head>','<style>'+CSS+'</style></head>',1),bundle.replace(anchor,JS+'\n'+anchor)

CSS="""
#project95{--u:max(5px,.6vmin);width:min(720px,94vw);max-height:90dvh;box-sizing:border-box;padding:calc(4 * var(--u));color:var(--at-ink);background:color-mix(in srgb,var(--at-panel,#222531) 70%,transparent);backdrop-filter:blur(32px);border:1px solid #8887;border-radius:var(--u);overflow:auto;font:14px/1.45 Inter,sans-serif}
#project95::backdrop{background:#07081280}
#project95 :is(header,footer,.fields95){display:flex;align-items:center;gap:calc(2 * var(--u));flex-wrap:wrap}
#project95 :is(header,footer){justify-content:space-between}
#project95 :is(h2,p){margin:0}
#project95 .fields95{margin-block:calc(2 * var(--u));align-items:end}
#project95 .fields95 label{display:grid;gap:var(--u);flex:1;min-width:118px}
#project95 :is(input:not([type=checkbox]),select,button){border:1px solid #8888;min-height:36px;border-radius:var(--u);background:#8881;color:inherit;padding:var(--u);font:inherit}
#project95 :is(input,select){min-width:0;width:100%;box-sizing:border-box}
#project95 input[type=checkbox]{width:17px;height:17px;accent-color:#e7006e}
#project95 button{padding-inline:calc(var(--u)*2);cursor:pointer}
#project95 button:enabled:hover{background:#8884}
#project95 button.primary95:enabled{color:white;background:#c30061}
#project95 option{background:Canvas;color:CanvasText}
#project95 output{display:block;color:inherit}
#project95 .sample95{display:grid;gap:var(--u);padding:calc(2 * var(--u));background:linear-gradient(115deg,#fff,#eeeafa);color:#182033;border-radius:var(--u);overflow:hidden}
#project95 strong{display:block;font-size:22px}
#project95 .choices95{max-height:24dvh;overflow:auto;overscroll-behavior:contain}
#project95 .choices95 label{display:flex;align-items:center;gap:var(--u);border-block-end:1px solid #8884;padding:var(--u);overflow-wrap:anywhere;cursor:pointer}
#project95 .choices95 label:hover{background:#8882}
#project95 .choices95 span{margin-left:auto;font-size:12px}
#project95 :is(.sample95,.choices95,footer){margin-block:calc(2 * var(--u))}
"""

JS=r"""
function openProject95(app){
  if(document.getElementById('project95'))return;
  const dialog=document.createElement('dialog'),storage='kulinna-project-templates95';
  dialog.id='project95';
  dialog.setAttribute('aria-labelledby','title95');
  dialog.innerHTML=`
    <header><h2 id="title95">Projektvorlage</h2><button data-close aria-label="Schließen"></button></header>
    <div class="fields95">
      <label>Lokale Vorlagen<select name="library"><option>Sternwarte</option></select></label>
      <label>Name<input name="title" maxlength="60" required></label>
      <button data-store>Vorlage speichern</button>
    </div>
    <output role="status"></output>
    <div class="fields95">
      <label>Akzent<input type="color" name="accent"></label>
      <label>Text<input type="color" name="ink"></label>
      <label>Titelschrift<select name="heading"></select></label>
      <label>Leseschrift<select name="body"></select></label>
    </div>
    <div class="fields95">
      <label>Bewegung für Motion und Present<select name="effect">
        <option value="rise">Von unten</option><option value="fade">Einblenden</option>
        <option value="zoom">Heranzoomen</option><option value="none">Unverändert</option>
      </select></label>
      <label>Dauer in ms<input type="number" min="100" max="5000" step="1" name="ms"></label>
    </div>
    <div class="sample95"><strong>Ein Abend in der Sternwarte</strong><p>Samstag, 20 Uhr · Ein Blick auf den Mond</p></div>
    <div data-contrast hidden><span role="status"></span> <button type="button" data-adapt>Kontrast anpassen</button></div>
    <p>Nur angehakte Stellen im aktuellen Dokument ändern sich. Gesperrte Ebenen, eigene Textmarken und bestehende Animationen bleiben erhalten.</p>
    <div class="choices95"></div>
    <footer><span aria-live="polite"></span><button data-apply class="primary95">Übernehmen</button></footer>
    <p>Strg + Z nimmt die gesamte Änderung zurück.</p>`;
  const find=s=>dialog.querySelector(s),field=k=>find('[name='+k+']'),say=s=>find('output').textContent=s;
  const initial={title:'Sternwarte',accent:'#aa1558',ink:'#182033',heading:'Montserrat',body:'Inter',effect:'rise',ms:550};
  const fonts=['Inter','Montserrat','Georgia','Cousine','Arial','Kulinna Pair Preview'];
  for(const key of ['heading','body'])for(const font of fonts)field(key).add(new Option(font));
  const read=()=>Object.fromEntries(Object.keys(initial).map(k=>[k,k==='ms'?Number(field(k).value):field(k).value.trim()]));
  const library=field('library');
  function load(){
    const items=JSON.parse(localStorage.getItem(storage)||'[]');
    return items.filter(t=>t&&typeof t.title==='string').slice(0,40);
  }
  let saved=[];
  function refresh(){
    library.replaceChildren(new Option('Sternwarte · Beispiel','0'));
    saved.forEach((s,i)=>library.add(new Option(s.title,String(i+1))));
  }
  try{saved=load()}catch{say('Die Bibliothek ist nicht verfügbar.')}
  refresh();
  function show(t){
    for(const k of Object.keys(initial)){
      field(k).value=t[k]??initial[k];
      if(!field(k).value)field(k).value=initial[k];
    }
  }
  const surface=app==='design'?Re.document.background:app==='motion'?qt().background:null;
  if(/^#[a-f0-9]{6}$/i.test(surface)){
    find('.sample95').style.background=surface;
    const [r,g,b]=surface.slice(1).match(/../g).map(v=>parseInt(v,16));
    if(r*.21+g*.72+b*.07<140){initial.ink='#fff6ea';initial.accent='#ffb3da'}
  }
  show(initial);
  find('[data-store]').onclick=()=>{
    if(!field('title').reportValidity()||!field('ms').reportValidity())return;
    const t=read();
    if(!t.title)return say('Gib der Vorlage einen Namen.');
    try{
      const items=load();
      if(items.some(item=>item.title===t.title)&&!confirm('Vorlage „'+t.title+'“ ersetzen?'))return;
      const next=[t,...items.filter(s=>s.title!==t.title)];
      if(next.length>40)return say('40 Vorlagen gespeichert. Ersetze eine vorhandene Vorlage.');
      localStorage.setItem(storage,JSON.stringify(next));saved=next;refresh();library.selectedIndex=1;
      say('Auf diesem Gerät für Design, Motion, Present und Write gespeichert.');
    }catch{say('Vorlage konnte nicht gespeichert werden.')}
  };
  const writer=app==='writer',design=app==='design',slides=app==='slides',motion=app==='motion';
  const current=()=>writer?De.editor.state.doc:design?Re.document:slides?ff:qt();
  const original=current(),rows=[];
  function row(name,items,heading=false,enabled=true){
    rows.push({name:name.trim().slice(0,56)||'Ohne Titel',items,heading,enabled});
  }
  if(writer){
    original.descendants((node,pos)=>{
      if(!['heading','paragraph'].includes(node.type.name))return;
      const items=[];
      node.forEach((child,off)=>{
        if(!child.isText||child.marks.some(m=>['link','code'].includes(m.type.name)))return;
        const attrs=child.marks.find(m=>m.type.name==='textStyle')?.attrs||{};
        if(!attrs.color||!attrs.fontFamily)items.push({from:pos+1+off,to:pos+1+off+child.nodeSize,attrs});
      });
      if(items.length)row(node.textContent,items,node.type.name==='heading');
      return false;
    });
  }else{
    const add=(l,prefix)=>{
      if(l.locked||l.hidden||l.visible===false||l.captionFor||l.generatedCaption)return;
      const text=slides?L3(l):l.type==='text',role=l.sceneRoles;
      const accent=(design?role?.fill:role?.color)==='accent';
      const moving=slides?(!l.entrance||l.entrance.preset==='none'):motion&&!l.keyframes.length;
      const heading=l.role==='heading'||role?.font==='heading'||accent;
      if(text||accent||moving)row(prefix+(l.name||l.title||l.text||l.type),[{l,text,accent,moving}],heading,
        !text||!!role||!!l.role||l.font==='Inter');
    };
    if(slides)ze.slides.forEach((page,i)=>page.objects.forEach(l=>add(l,'Folie '+(i+1)+' · ')));
    else original.layers.forEach(l=>add(l,''));
  }
  if(design||motion){
    const tones=new Map(),key=design?'fill':'color';
    for(const {items:[o]} of rows){
      if(!o.text)continue;
      const role=o.l.sceneRoles?.[key]||'body';
      if(!tones.has(role))tones.set(role,new Map());
      const set=tones.get(role),color=o.l[key];
      set.set(color,(set.get(color)||0)+1);
    }
    for(const {items:[o]} of rows){
      if(!o.text)continue;
      const set=tones.get(o.l.sceneRoles?.[key]||'body');
      o.keep=set.size>1&&set.get(o.l[key])<=Math.max(...set.values())/2;
    }
  }
  const list=find('.choices95'),apply=find('[data-apply]');
  for(const r of rows){
    const label=document.createElement('label'),item=r.items[0];
    r.check=document.createElement('input');r.check.type='checkbox';r.check.checked=r.enabled;
    r.info=document.createElement('span');
    label.append(r.check,r.name,r.info);list.append(label);
  }
  const palette=(r,t)=>({color:r.heading?t.accent:t.ink,font:r.heading?t.heading:t.body});
  function luminance95(color){
    const c=color.slice(1).match(/../g).map(v=>parseInt(v,16)/255)
      .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*c[0]+.7152*c[1]+.0722*c[2];
  }
  const bg95=luminance95(/^#[a-f0-9]{6}$/i.test(surface)?surface:'#eeeafa');
  function ratio95(hex){
    const lum=luminance95(hex);
    return (Math.max(lum,bg95)+.05)/(Math.min(lum,bg95)+.05);
  }
  find('[data-adapt]').onclick=()=>{
    for(const k of ['ink','accent']){
      if(ratio95(field(k).value)>=4.5)continue;
      const candidates=[initial[k],k==='ink'?'#fff6ea':'#ffb3da',k==='ink'?'#182033':'#aa1558','#ffffff','#000000'];
      field(k).value=candidates.find(v=>ratio95(v)>=4.5);
    }
    update();say('Vorschaufarben angepasst. Deine gespeicherte Vorlage bleibt erhalten.');
    field('ink').focus();
  };
  function update(){
    const t=read(),heading=find('strong'),sub=find('.sample95 p');
    const low=[['Titel',t.accent],['Text',t.ink]].filter(([,v])=>ratio95(v)<4.5);
    find('[data-contrast]').hidden=!low.length;
    find('[data-contrast] span').textContent=low.length?low.map(([k])=>k).join(' und ')+' schwer lesbar auf dem Vorschauhintergrund.':'';
    heading.style.color=t.accent;heading.style.fontFamily=t.heading;
    sub.style.color=t.ink;sub.style.fontFamily=t.body;
    let count=0;
    for(const r of rows){
      const o=r.items[0],parts=[];
      const {color,font}=palette(r,t);
      if(writer){
        if(r.items.some(i=>!i.attrs.fontFamily))parts.push(font);
        if(r.items.some(i=>!i.attrs.color))parts.push(color);
      }else if(o.text)parts.push(font,o.keep?'Eigene Farbe':color);
      else if(o.accent)parts.push(t.accent);
      if(o.moving&&t.effect!=='none')parts.push(field('effect').selectedOptions[0].textContent);
      r.info.textContent=parts.join(' · ')||'Bleibt erhalten';
      r.check.disabled=!parts.length;
      if(!r.check.disabled&&r.check.checked)count++;
    }
    find('footer span').textContent=count?count+' von '+rows.length+' ausgewählt':'Keine passenden Stellen ausgewählt';
    apply.disabled=!count;
  }
  function preview(){
    update();
    const t=read(),sample=find('strong');
    if(!sample.animate||matchMedia('(prefers-reduced-motion: reduce)').matches||t.effect==='none')return;
    sample.getAnimations().forEach(a=>a.cancel());
    sample.animate([{opacity:0,transform:t.effect==='rise'?'translateY(12px)':t.effect==='zoom'?'scale(.85)':'none'},
      {opacity:1,transform:'none'}],{duration:Math.min(t.ms,5000)||550,easing:'ease-out'});
  }
  library.onchange=()=>{show(saved[library.selectedIndex-1]||initial);say('');preview()};
  dialog.oninput=e=>{if(e.target!==library)update()};
  field('effect').onchange=field('ms').onchange=preview;
  apply.onclick=()=>{
    if(!field('ms').reportValidity())return;
    if(current()!==original)return say('Das Dokument hat sich geändert. Bitte öffne die Vorschau erneut.');
    const t=read(),changes=rows.filter(r=>r.check.checked&&!r.check.disabled);
    if(!changes.length)return;
    const edit=(l,r)=>{
      const {text,accent,moving}=r.items[0],{color,font}=palette(r,t);
      if(text){l.font=font;if(!r.items[0].keep)l[design?'fill':'color']=color}
      else if(accent)l[design?(l.type==='path'||l.shapeStyle==='outline'?'stroke':'fill'):'color']=t.accent;
      if(!moving||t.effect==='none')return;
      if(slides)l.entrance=kb({...l.entrance,preset:t.effect,duration:t.ms});
      if(motion){
        const pose={...l.transform,opacity:0};
        if(t.effect==='rise')pose.y+=48;
        if(t.effect==='zoom')pose.scale*=.85;
        J6(l,0,pose);J6(l,gp(t.ms,original),l.transform,'out');
      }
    };
    if(writer){
      const editor=De.editor,tr=editor.state.tr;
      for(const r of changes){
        const {color,font}=palette(r,t);
        for(const {from,to,attrs} of r.items)tr.addMark(from,to,editor.schema.marks.textStyle.create({
          ...attrs,color:attrs.color||color,fontFamily:attrs.fontFamily||font
        }));
      }
      editor.view.dispatch(tr);
    }else if(design){
      const byId=new Map(changes.map(r=>[r.items[0].l.id,r]));
      ec({...original,layers:original.layers.map(l=>{
        const r=byId.get(l.id);
        if(!r)return l;
        const next={...l};edit(next,r);return next;
      })});
    }else{
      const commit=()=>{for(const r of changes)edit(r.items[0].l,r)};
      if(slides)en(commit);else Mo(commit);
    }
    dialog.close();if(writer)De.editor.view.focus();
  };
  find('[data-close]').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);update();dialog.showModal();
}
document.addEventListener('click',e=>{
  const button=e.target.closest?.('[data-project95]');
  if(button)openProject95(button.dataset.project95);
});
"""
