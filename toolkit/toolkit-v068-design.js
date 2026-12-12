// Fields are optional so earlier files keep their original appearance.
function ktDesignAttributes(layer) {
  const valid = value => /^#[0-9a-f]{6}$/i.test(value);
  return {
    ...(['right','bottom','corner','center','scale'].includes(layer.pin) && {pin:layer.pin}),
    ...(['ellipse','diamond'].includes(layer.maskShape) && {maskShape:layer.maskShape}),
    ...(Array.isArray(layer.mesh) && layer.mesh.length===4 && layer.mesh.every(valid) && {mesh:layer.mesh.slice()}),
    ...(Number.isInteger(layer.brandWeight) && layer.brandWeight>=100 && layer.brandWeight<=900 && {brandWeight:layer.brandWeight}),
    ...(Number.isInteger(layer.light) && layer.light>=20 && layer.light<=200 && {light:layer.light}),
    ...(Number.isInteger(layer.chroma) && layer.chroma>=0 && layer.chroma<=200 && {chroma:layer.chroma})
  };
}

function ktDesignResize(old, next) {
  const dx=next.width-old.width, dy=next.height-old.height;
  if (!dx && !dy) return next;
  return {...next,layers:old.layers.map(layer=>{
    if (!layer.pin || layer.locked) return layer;
    const change=layer.pin==='scale' ? {
      x:layer.x*next.width/old.width, y:layer.y*next.height/old.height,
      width:layer.width*next.width/old.width, height:layer.height*next.height/old.height
    } : {
      x:layer.x+(layer.pin==='center'?dx/2:['right','corner'].includes(layer.pin)?dx:0),
      y:layer.y+(layer.pin==='center'?dy/2:['bottom','corner'].includes(layer.pin)?dy:0)
    };
    return Qm({...layer,...change});
  })};
}

const ktMeshCache = new Map();
function ktDesignMesh(colors) {
  const key=colors.join('');
  if (ktMeshCache.has(key)) return ktMeshCache.get(key);
  const c=document.createElement('canvas');
  c.width=c.height=64;
  const ctx=c.getContext('2d');
  const corners=colors.map(hex=>hex.slice(1).match(/../g).map(pair=>parseInt(pair,16)));
  const pixels=ctx.createImageData(64,64);
  for (let i=0;i<4096;i++) {
    const x=(i%64)/63, y=Math.floor(i/64)/63;
    for (let k=0;k<3;k++) {
      const [a,b,d,e]=corners.map(color=>color[k]);
      pixels.data[4*i+k]=(a*(1-x)+b*x)*(1-y)+(d*(1-x)+e*x)*y;
    }
    pixels.data[i*4+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const uri=c.toDataURL();
  if (ktMeshCache.size>=24) ktMeshCache.delete(ktMeshCache.keys().next().value);
  ktMeshCache.set(key,uri);
  return uri;
}

function ktDesignAppearance(layer, shape) {
  if (!layer.maskShape && !layer.mesh && !layer.light && layer.chroma==null) return shape;
  const {x,y,width,height}=layer;
  const group=yr('g',{}), id='kt-fx-'+(++T3t);
  if (layer.mesh && ['rectangle','ellipse','path'].includes(layer.type) && layer.shapeStyle!=='outline') {
    const pattern=yr('pattern',{id,patternUnits:'userSpaceOnUse',x,y,width,height,viewBox:'0 0 64 64',preserveAspectRatio:'none'});
    pattern.append(yr('image',{width:64,height:64,href:ktDesignMesh(layer.mesh)}));
    group.append(pattern);
    shape.setAttribute('fill','url(#'+id+')');
  }
  if (layer.maskShape) {
    const clip=yr('clipPath',{id:id+'-mask'});
    clip.append(layer.maskShape==='ellipse'
      ? yr('ellipse',{cx:x+width/2,cy:y+height/2,rx:width/2,ry:height/2})
      : yr('polygon',{points:[[x+width/2,y],[x+width,y+height/2],[x+width/2,y+height],[x,y+height/2]].join(' ')}));
    group.append(clip);
    group.setAttribute('clip-path','url(#'+id+'-mask)');
  }
  if (layer.light || layer.chroma!=null) {
    group.style.filter='brightness('+(layer.light??100)+'%) saturate('+(layer.chroma??100)+'%)';
  }
  group.append(shape);
  return group;
}

function ktDesignCheck(board) {
  const issues=[];
  for (const layer of board.layers.filter(item=>item.visible)) {
    const angle=Math.PI*layer.rotation/180;
    const w=Math.abs(Math.cos(angle)*layer.width)+Math.abs(Math.sin(angle)*layer.height);
    const h=Math.abs(Math.cos(angle)*layer.height)+Math.abs(Math.sin(angle)*layer.width);
    const x=layer.x+layer.width/2,y=layer.y+layer.height/2;
    if (x<w/2-.01 || y<h/2-.01 || x+w/2>board.width+.01 || y+h/2>board.height+.01)
      issues.push(layer.title+' liegt teilweise außerhalb der Zeichenfläche.');
    if (layer.placeholder) issues.push(layer.title+' ist noch ein Platzhalter.');
    if (layer.type==='text' && layer.size<10) issues.push(layer.title+' verwendet weniger als 10 px.');
  }
  return issues;
}

function ktDesignWorkshop() {
  if (!Re) return;
  const session=Re, board=Re.document, selected=EC();
  const modal=document.createElement('dialog');
  modal.className='toolkit-dialog kt-design-lab';
  modal.setAttribute('aria-labelledby','kt-lab-title');
  modal.innerHTML=`
    <header><h2 id="kt-lab-title">Marke &amp; Layout</h2><button type="button" data-close data-toolkit-no-icon aria-label="Schließen">×</button></header>
    <div class="kt-design-scroll">
      <p data-context></p>
      <section>
        <h3>Markenprofil</h3>
        <div class="kt-design-row">
          <label>Profil<select name="kit"><option value="">Eigene Werte</option></select></label>
          <label>Schrift<select name="font"><option>Inter</option><option>Montserrat</option><option>Georgia</option><option>Arial</option><option>Courier New</option></select></label>
          <label>Strichstärke<input name="weight" type="number" step="1" min="100" max="900" value="700"></label>
        </div>
        <div class="kt-design-row">
          <label>Akzent<input name="accent" type="color" value="#cc1155"></label>
          <label>Text<input name="ink" type="color" value="#152038"></label>
          <label>Papier<input name="paper" type="color" value="#faf6ea"></label>
          <label>Zweiter Akzent<input name="second" type="color" value="#f2bc48"></label>
        </div>
        <div data-proof><strong>Sommerfest</strong><span>Samstag, 14 Uhr · Stadtgarten</span></div>
        <div class="kt-design-row">
          <label class="kt-kit-name"><input name="name" maxlength="48" placeholder=" "><span>Profilname</span></label>
          <button data-action="save">Profil lokal sichern</button>
          <button data-action="css">CSS exportieren</button>
        </div>
        <div class="kt-design-row">
          <button data-action="proof">Beispiel einfügen</button>
          <button data-action="brand">Auswahl gestalten</button>
          <button data-action="variant">Neue Farbvariante</button>
          <button data-action="mesh">Vierfarbverlauf</button>
        </div>
        <p>Die Variante legt eine Kopie der Zeichenfläche an. Der Verlauf nutzt die vier Profilfarben für geschlossene Formen.</p>
      </section>
      <section>
        <h3>Auswahl anordnen</h3>
        <div class="kt-design-row">
          <label>Abstand in px<input name="gap" type="number" min="0" max="1024" value="16"></label>
          <button data-action="row">Nebeneinander</button><button data-action="column">Untereinander</button>
        </div>
        <div class="kt-design-row">
          <label>Beim Ändern der Zeichenfläche<select name="pin">
            <option value="">Links oben</option><option value="right">Rechts oben</option><option value="bottom">Links unten</option>
            <option value="corner">Rechts unten</option><option value="center">Mitte mitführen</option><option value="scale">Proportional zur Fläche</option>
          </select></label>
          <button data-action="pin">Verankern</button>
        </div>
        <div class="kt-design-row">
          <button data-action="reverse">Pfad umkehren</button><button data-action="join">Zwei offene Pfade verbinden</button>
        </div>
      </section>
      <section>
        <h3>Maske und Bildkorrektur</h3>
        <div class="kt-design-row">
          <label>Maske<select name="mask"><option value="">Keine</option><option value="ellipse">Ellipse</option><option value="diamond">Raute</option></select></label>
          <label>Helligkeit in %<input type="number" name="light" min="20" max="200" value="100"></label>
          <label>Sättigung in %<input type="number" name="chroma" min="0" max="200" value="100"></label>
        </div>
        <div class="kt-design-row"><button data-action="effects">Effekte anwenden</button><button data-action="reset">Effekte und Verlauf entfernen</button></div>
      </section>
      <section><h3>Lokale Komponenten</h3>
        <p>Speichere Text, Formen und Pfade als Baustein. Eingefügte Kopien bleiben unabhängig.</p>
        <div class="kt-design-row">
          <label class="kt-kit-name"><input name="componentName" maxlength="48" placeholder=" "><span>Bausteinname</span></label>
          <button data-action="record">Auswahl lokal sichern</button>
        </div>
        <div class="kt-design-row">
          <label>Baustein<select name="component"></select></label>
          <button data-action="place">Kopie einfügen</button>
          <button data-action="remove">Lokal entfernen</button>
        </div>
      </section>
      <section><h3>Druckprüfung</h3><div data-check></div></section>
    </div>
    <footer role="status"></footer>`;
  const find=s=>modal.querySelector(s), field=name=>find('[name="'+name+'"]');
  const message=text=>find('footer').textContent=text;
  find('[data-context]').textContent=board.artboardLabel+' · '+selected.length+' bearbeitbare Ebenen ausgewählt';
  const issues=ktDesignCheck(board);
  find('[data-check]').textContent=issues.join(' ')||'Keine Überstände, offenen Platzhalter oder Texte unter 10 px gefunden.';
  const componentsKey='kulinna.design.components.v1';
  const componentTypes=['text','rectangle','ellipse','path','line','icon'];
  let components=[];
  try {
    const saved=JSON.parse(localStorage.getItem(componentsKey));
    if(Array.isArray(saved)) components=saved.filter(item=>typeof item?.name==='string' && Array.isArray(item.layers) &&
      item.layers.length>0 && item.layers.length<=180 && item.layers.every(l=>componentTypes.includes(l?.type)&&Qm(l))).slice(0,40);
  } catch {}
  const showComponents=()=>{
    field('component').replaceChildren(...components.map((entry,i)=>new Option(entry.name,String(i))));
    for(const action of ['place','remove']) find('[data-action='+action+']').disabled=!components.length;
  };
  showComponents();
  const first=selected[0];
  field('pin').value=first?.pin||'';
  field('mask').value=first?.maskShape||'';
  field('light').value=first?.light??100;
  field('chroma').value=first?.chroma??100;
  const storage='kulinna.design.kits.v1';
  const keys=['accent','ink','paper','second','font','weight'];
  const read=()=>Object.fromEntries(keys.map(key=>[key,field(key).value]));
  const show=kit=>{
    for(const key of keys) {
      const value=kit?.[key];
      if(key==='font'?Array.from(field('font').options).some(o=>o.value===value):
        key==='weight'?Number.isInteger(+value)&&+value>=100&&+value<=900:/^#[0-9a-f]{6}$/i.test(value)) field(key).value=value;
    }
  };
  const paint=()=>{
    const kit=read(), proof=find('[data-proof]');
    Object.assign(proof.style,{background:kit.paper,color:kit.ink,fontFamily:kit.font+(kit.font==='Georgia'?',serif':kit.font==='Courier New'?',monospace':',sans-serif'),borderLeftColor:kit.second});
    Object.assign(proof.firstChild.style,{color:kit.accent,fontWeight:kit.weight});
  };
  let kits=[];
  try {
    const records=JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(records)) kits=records.filter(row=>typeof row?.name==='string').slice(0,40);
  } catch {}
  const list=()=>{
    field('kit').replaceChildren(new Option('Eigene Werte',''),...kits.map((kit,i)=>new Option(kit.name,String(i))));
  };
  list();
  field('kit').onchange=()=>{
    const item=kits[field('kit').value];
    if(item){show(item);field('name').value=item.name;paint();}
  };
  const route=new URLSearchParams(location.hash.slice(1));
  if (route.get('app')==='design' && route.has('brand')) {
    try {show(JSON.parse(route.get('brand')));} catch {}
  }
  paint();
  modal.addEventListener('input',paint);
  modal.addEventListener('close',()=>modal.remove(),{once:true});
  find('[data-close]').onclick=()=>modal.close();
  function requireChoice(condition, text) {if(!condition) throw new Error(text);}
  function apply(action) {
    const kit=read();
    const number=name=>{
      const control=field(name);
      requireChoice(control.value!=='' && control.checkValidity(),'Prüfe die Eingabe für „'+control.parentElement.firstChild.textContent+'“.');
      return +control.value;
    };
    if (['brand','variant','css','save'].includes(action)) number('weight');
    if(action==='save') {
      const name=field('name').value.trim();
      requireChoice(name,'Gib dem Profil einen Namen.');
      const next=[{name,...kit},...kits.filter(row=>row.name!==name)];
      requireChoice(next.length<=40,'Es passen höchstens 40 Profile in die lokale Bibliothek.');
      localStorage.setItem(storage,JSON.stringify(next));
      kits=next;
      list();field('kit').value='0';message('Profil lokal gespeichert.');return;
    }
    if(action==='css') {
      const css=':root {\n'+Object.entries(kit).map(([key,value])=>'  --brand-'+key+': '+(key==='font'?JSON.stringify(value):value)+';').join('\n')+'\n}\n';
      const link=document.createElement('a');
      link.download='markenprofil.css'; link.href=URL.createObjectURL(new Blob([css],{type:'text/css'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);return;
    }
    requireChoice(session===Re && board===Re.document,'Der Entwurf hat sich geändert. Öffne das Werkzeug erneut.');
    const brand=layer=>layer.type==='text'?{...layer,font:kit.font,brandWeight:+kit.weight,fill:kit.ink}
      :layer.type==='line'||(layer.type==='path'&&!layer.closed)?{...layer,stroke:kit.accent}
      :['image','html'].includes(layer.type)?layer:{...layer,fill:kit.accent,stroke:kit.accent,mesh:undefined};
    if(action==='record'||action==='remove') {
      const name=field('componentName').value.trim();
      let next;
      if(action==='record') {
        requireChoice(name,'Gib dem Baustein einen Namen.');
        requireChoice(selected.length && selected.every(l=>componentTypes.includes(l.type) && !l.credit && !l.attribution && !l.captionFor),
          'Wähle Text, Formen oder Pfade ohne Quellenangabe.');
        requireChoice(!components.some(item=>item.name===name),'Dieser Name ist bereits vergeben.');
        requireChoice(components.length<40,'Die Bibliothek enthält bereits 40 Bausteine.');
        next=[{name,layers:selected},...components];
      } else next=components.filter((_,index)=>index!==field('component').selectedIndex);
      localStorage.setItem(componentsKey,JSON.stringify(next));
      components=next;
      showComponents();
      message(action==='record'?'Baustein lokal gespeichert.':'Baustein aus der Bibliothek entfernt.');
      return;
    }
    if(action==='place'||action==='proof') {
      const group=$e();
      const width=Math.min(540,board.width*.85), height=Math.min(220,board.height*.85);
      const size=Math.max(9,Math.min(height/4,width/9));
      const x=(board.width-width)/2,y=(board.height-height)/2;
      const source=action==='place'?components[field('component').selectedIndex].layers:[
        {type:'rectangle',title:'Papier',x,y,width,height,fill:kit.paper},
        {type:'rectangle',title:'Akzent',x,y,width:width*.04,height,fill:kit.second},
        {type:'text',title:'Titel',text:'Sommerfest',font:kit.font,brandWeight:number('weight'),fill:kit.accent,x:x+width*.1,y:y+height*.2,width:width*.86,height:size*1.25,size},
        {type:'text',title:'Ort und Uhrzeit',text:'Samstag, 14 Uhr · Stadtgarten',font:kit.font,fill:kit.ink,x:x+width*.1,y:y+height*.63,width:width*.88,height:size*.6,size:Math.max(6,size*.4)}
      ];
      requireChoice(source.length+board.layers.length<=180,'Die Zeichenfläche bietet Platz für höchstens 180 Ebenen.');
      const bounds=tlt(source);
      const added=source.map(l=>Qm({...l,id:$e(),group,x:l.x+(board.width-bounds.width)/2-bounds.x,y:l.y+(board.height-bounds.height)/2-bounds.y}));
      ec({...board,layers:[...board.layers,...added]},added.map(l=>l.id));
      return;
    }
    if(action==='variant'){
      const variant=Ije(board);
      requireChoice(variant!==board,'Die maximale Zahl der Zeichenflächen ist erreicht.');
      const layers=board.layers.map(layer=>layer.locked||!layer.visible?layer:brand(layer));
      jC(layers,variant);
      ec({...variant,artboardLabel:(field('name').value.trim()||'Farbvariante'),background:kit.paper,transparent:false,layers},[]);
      return;
    }
    requireChoice(selected.length,'Wähle zuerst eine sichtbare, nicht gesperrte Ebene aus.');
    let updates=new Map(), remove;
    const change=fn=>selected.forEach(layer=>updates.set(layer.id,fn(layer)));
    if(action==='brand') change(brand);
    if(action==='mesh'){
      const allowed=l=>['rectangle','ellipse'].includes(l.type)||l.type==='path'&&l.closed;
      requireChoice(selected.every(allowed),'Wähle nur geschlossene Formen aus.');
      change(layer=>({...layer,mesh:[kit.accent,kit.ink,kit.paper,kit.second],shapeStyle:layer.shapeStyle==='outline'?'both':layer.shapeStyle}));
    }
    if(action==='pin') change(layer=>({...layer,pin:field('pin').value||undefined}));
    if(action==='effects') change(layer=>({...layer,maskShape:field('mask').value||undefined,light:number('light'),chroma:number('chroma')}));
    if(action==='reset') change(layer=>({...layer,mesh:undefined,maskShape:undefined,light:undefined,chroma:undefined}));
    if(action==='row'||action==='column'){
      requireChoice(selected.length>1,'Wähle mit Umschalt mindestens zwei Ebenen aus.');
      const horizontal=action==='row', axis=horizontal?'x':'y', gap=number('gap');
      const sorted=[...selected].sort((a,b)=>a[axis]-b[axis]);
      let x=Math.min(...selected.map(l=>l.x)),y=Math.min(...selected.map(l=>l.y));
      for(const layer of sorted) {
        requireChoice(Math.abs(x)<=8192 && Math.abs(y)<=8192,'Die Anordnung überschreitet den Arbeitsbereich.');
        updates.set(layer.id,{...layer,x,y});
        if(horizontal) x+=layer.width+gap; else y+=layer.height+gap;
      }
    }
    if(action==='reverse'||action==='join') {
      requireChoice(selected.every(l=>l.type==='path'),'Wähle Pfade mit dem Auswahlwerkzeug aus.');
      if(action==='reverse') change(layer=>({...layer,nodes:[...layer.nodes].reverse().map(({x,y,in:out,out:incoming})=>({x,y,in:incoming,out}))}));
      else {
        requireChoice(selected.length===2 && selected.every(l=>!l.closed&&!l.rotation&&!l.group&&!l.credit),'Wähle zwei offene, ungruppierte Pfade ohne Drehung oder Quellenangabe.');
        const [a,b]=selected,nodes=[...pp(a),...pp(b)];
        const bounds=tlt(selected);
        const layer=Qm({...a,...bounds,nodes:nodes.map(n=>Ez(n,p=>({x:(p.x-bounds.x)/bounds.width,y:(p.y-bounds.y)/bounds.height})))});
        requireChoice(layer,'Die Pfade lassen sich nicht verbinden. Maximal 512 Knoten sind möglich.');
        updates.set(a.id,layer);remove=b.id;
      }
    }
    if(updates.size) {
      const layers=board.layers.filter(l=>l.id!==remove).map(layer=>updates.get(layer.id)||layer);
      ec({...board,layers},Re.selected.filter(id=>id!==remove));
    }
  }
  modal.addEventListener('click',event=>{
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(!action) return;
    try {
      apply(action);
      if(!['save','css','record','remove'].includes(action)) modal.close();
    } catch(error) { message(error.message); }
  });
  document.body.append(modal);
  modal.showModal();
}
document.getElementById('design-brand').addEventListener('click',ktDesignWorkshop);
