// Derive a reproducible ink from the four mesh corners or a translucent fill.
// An explicit swatch stays stable even when the artwork or paper changes.
function printable103(l) {
  return ['rectangle','ellipse','path'].includes(l.type) && l.shapeStyle!=='outline'
    && (l.type!=='path'||l.closed) && (l.mesh?.length===4||l.opacity>0&&l.opacity<100);
}
function defaultPrint103(l,paper) {
  const tones=l.mesh||[l.fill], alpha=l.opacity/100;
  const channel=(hex,i)=>parseInt(hex.slice(i,i+2),16);
  if(!/^#[\da-f]{6}$/i.test(paper))paper='#ffffff';
  return '#'+[1,3,5].map(i=>{
    const tint=tones.reduce((sum,c)=>sum+channel(c,i),0)/tones.length;
    return Math.round(alpha*tint+(1-alpha)*channel(paper,i)).toString(16).padStart(2,'0');
  }).join('');
}
function projectPrint103(board) {
  if(!board.layers.some(l=>l.printFill103&&printable103(l)))return board;
  return {...board,layers:board.layers.map(l=>{
    if(!l.printFill103||!printable103(l))return l;
    const {mesh,light,chroma,...layer}=l;
    return {...layer,fill:l.printFill103,opacity:100};
  })};
}
function changedProject103(r){
  return r.locked!==r.wasLocked || Boolean(!r.locked&&r.output&&
    (r.output.checked?r.fill.value:'')!==(r.items[0].l.printFill103||''));
}
function addProjectChoice103(list,label,r,refresh,design,paper){
  const layer=r.items[0]?.l;
  r.wasLocked=r.locked=Boolean(layer?.styleLock103||r.node?.attrs.styleLock103);
  const wrap=document.createElement('div'),lock=document.createElement('button');
  wrap.className='choice103';
  lock.type='button';
  lock.dataset.lock103='';
  const updateLock=()=>{
    lock.setAttribute('aria-pressed',String(r.locked));
    lock.title=r.locked?'Stil entsperren':'Stil sperren';
    lock.setAttribute('aria-label',lock.title+' · '+r.name);
    lock.innerHTML=_t(r.locked?'lock':'lock-open');
    if(!lock.querySelector('svg'))lock.textContent=lock.title;
    if(r.fill)r.fill.disabled=r.locked||!r.output.checked;
  };
  lock.onclick=()=>{r.locked=!r.locked;updateLock();refresh()};
  wrap.append(label,lock);
  if(design&&layer&&printable103(layer)){
    const controls=document.createElement('div'),caption=document.createElement('label');
    controls.className='output103';
    r.output=document.createElement('input');r.output.type='checkbox';
    r.output.checked=Boolean(layer.printFill103);
    r.fill=document.createElement('input');r.fill.type='color';
    r.fill.value=layer.printFill103||defaultPrint103(layer,paper);
    r.fill.setAttribute('aria-label','Ersatzfarbe für '+r.name);
    r.output.oninput=updateLock;
    caption.append(r.output,'Feste Farbe für Druck, SVG und PNG');
    controls.append(caption,r.fill);wrap.append(controls);
  }
  updateLock();
  list.append(wrap);
}

// The two samples use the composited artwork in front of the page and behind
// each text box. No document image is sent to a service or stored separately.
async function imageTones103(app,board,layer,luminance) {
  const design=app==='design',motion=app==='motion';
  const layers=board.layers||board.objects;
  const under=layers.slice(0,layer?layers.indexOf(layer):layers.length)
    .filter(l=>l.visible!==false&&!l.hidden&&!['text','artText'].includes(l.type));
  if(!under.some(l=>['image','html'].includes(l.type)&&!l.placeholder))return null;
  const [w,h]=design?[board.width,board.height]:motion?Cs[board.format]:Xh[ze.aspect];
  const canvas=document.createElement('canvas'),s=Math.min(1,512/Math.max(w,h));
  canvas.width=Math.max(1,Math.round(w*s));canvas.height=Math.max(1,Math.round(h*s));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=board.transparent?'#ffffff':board.background;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  let region=layer?{x:layer.x,y:layer.y,w:layer.width||layer.w,h:layer.height||layer.h,angle:layer.rotation||0}:{x:0,y:0,w,h,angle:0};
  if(design){
    const svg=yr('svg',{width:canvas.width,height:canvas.height});
    HT(svg,{...board,layers:under});
    const uri=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
    try{ctx.drawImage(await mp(uri),0,0)}finally{URL.revokeObjectURL(uri)}
  }else if(motion){
    const time=Ue.time;
    await Promise.all(under.filter(l=>['image','icon','html'].includes(l.type)&&!l.placeholder).map(async l=>{
      const asset=zje(l);await asset?.ready;
      if(!asset?.image.naturalWidth)throw Error('Bild fehlt');
    }));
    vp(canvas,{...board,layers:under},time,{maxEdge:512,watermark:false});
    if(layer){
      const pose=toolkitMotion72.pose(board,layer,time),width=layer.w*pose.scale/100,height=layer.h*pose.scale/100;
      region={x:pose.x-width/2,y:pose.y-height/2,w:width,h:height,angle:pose.angle};
    }
  }else{
    ctx.scale(canvas.width/w,canvas.height/h);
    for(const l of under){
      ctx.save();ctx.translate(l.x+l.w/2,l.y+l.h/2);ctx.rotate(l.rotation*Math.PI/180);
      ctx.globalAlpha=l.opacity/100;
      if(l.type==='image'||l.type==='html'){
        const img=await mp(l.htmlItem?.poster||l.src);
        const scale=Math.min(l.w/img.width,l.h/img.height);
        ctx.drawImage(img,-img.width*scale/2,-img.height*scale/2,img.width*scale,img.height*scale);
      }else if(l.type==='rectangle'||l.type==='ellipse'){
        ctx.beginPath();
        if(l.type==='ellipse')ctx.ellipse(0,0,l.w/2,l.h/2,0,0,Math.PI*2);
        else ctx.roundRect(-l.w/2,-l.h/2,l.w,l.h,l.radius||0);
        if(l.shapeStyle!=='outline'){ctx.fillStyle=l.fill;ctx.fill()}
        if(l.shapeStyle!=='solid'&&l.strokeWidth){ctx.strokeStyle=l.stroke;ctx.lineWidth=l.strokeWidth;ctx.stroke()}
      }
      ctx.restore();
    }
  }
  const image=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const angle=region.angle*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
  const tones=new Set();
  for(let i=0;i<32;i++)for(let j=0;j<12;j++){
    const dx=((i+.5)/32-.5)*region.w,dy=((j+.5)/12-.5)*region.h;
    const x=Math.floor((region.x+region.w/2+dx*cos-dy*sin)*canvas.width/w);
    const y=Math.floor((region.y+region.h/2+dx*sin+dy*cos)*canvas.height/h);
    if(x<0||y<0||x>=canvas.width||y>=canvas.height)continue;
    const offset=(x+y*canvas.width)*4;
    tones.add(luminance('#'+[0,1,2].map(n=>image[offset+n].toString(16).padStart(2,'0')).join('')));
  }
  if(!tones.size)return null;
  return {tones:[...tones],center:(region.y+region.h/2)/h,url:canvas.toDataURL('image/png')};
}
function projectCompare103({app,original,dialog,rows,surface,update,luminance95,bg95}){
  const board=app==='slides'?yt():original,writer=app==='writer';
  const text=rows.filter(r=>writer||r.items[0].text&&(!board.objects||board.objects.includes(r.items[0].l)));
  const title=text.find(r=>r.heading)||text[0],body=text.find(r=>r!==title&&!r.heading)||text.find(r=>r!==title);
  const value=r=>r?.node?.textContent||r?.items[0]?.l.text;
  const root=dialog.querySelector('.sample95');
  const controls=dialog.querySelectorAll('.fields95');
  controls[1].classList.add('styleFields103');
  controls[1].append(...Array.from(controls[2].children));
  controls[2].remove();
  root.innerHTML='<div class="formats103"></div><div class="readout103"><span></span><button type="button" data-replay103>Erneut abspielen</button></div>';
  root.style.background='transparent';
  const strip=root.firstChild,info=root.querySelector('span'),play=root.querySelector('button');
  const tones={accent:[bg95],ink:[bg95]};
  let status='Flächenfarbe';
  for(const [name,format] of [['Folie','slide'],['Brief','letter'],['Animierte Grafik','graphic']]){
    const figure=document.createElement('figure');
    figure.dataset.format103=format;
    figure.innerHTML='<div class="frame103"><div><strong></strong><p></p></div></div><figcaption></figcaption>';
    figure.querySelector('figcaption').textContent=name;
    const frame=figure.firstChild;
    frame.style.backgroundColor=surface||'#ffffff';
    if(format==='graphic')frame.firstChild.dataset.motion103='';
    figure.querySelector('p').textContent=(value(body)||'Samstag, 20 Uhr · Ein Blick auf den Mond').slice(0,100);
    const button=document.createElement('button');
    button.type='button';button.className='enlarge103';
    button.setAttribute('aria-label',name+' vergrößern');
    button.setAttribute('aria-pressed','false');
    button.onclick=()=>{
      const active=strip.dataset.zoom103===format;
      if(active)delete strip.dataset.zoom103;else strip.dataset.zoom103=format;
      for(const f of strip.children)f.hidden=!active&&f!==figure;
      button.setAttribute('aria-pressed',String(!active));
      button.setAttribute('aria-label',active?name+' vergrößern':'Alle Formate anzeigen');
      figure.querySelector('figcaption').textContent=active?name:name+' · Alle Formate anzeigen';
      if(!active&&format==='graphic'&&!play.disabled)play.click();
    };
    figure.append(button);strip.append(figure);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  play.onclick=()=>dialog.querySelector('[name=effect]').onchange();
  const draw=(t,ratio)=>{
    for(const h of strip.querySelectorAll('strong')){
      h.textContent=(value(title)||t.title||'Ein Abend in der Sternwarte').slice(0,64);
      h.style.color=t.accent;h.style.fontFamily=t.heading;
      const p=h.nextElementSibling;
      p.style.color=t.ink;p.style.fontFamily=t.body;
    }
    const ratioText=(v,k)=>(Math.floor(ratio(v,k)*100)/100).toLocaleString('de-DE',{minimumFractionDigits:2})+' ∶ 1';
    info.textContent=status+' · Titel '+ratioText(t.accent,'accent')+' · Text '+ratioText(t.ink,'ink');
    play.disabled=reduced.matches||t.effect==='none';
    if(play.disabled)strip.querySelector('[data-motion103]').getAnimations().forEach(a=>a.cancel());
  };
  if(!writer){
    const layers=board.layers||board.objects;
    if(layers.some(l=>['image','html'].includes(l.type)&&!l.placeholder&&!l.hidden&&l.visible!==false)){
      status='Bild wird geprüft';
      const load=r=>imageTones103(app,board,r?.items[0]?.l,luminance95);
      const primary=load(title);
      Promise.all([primary,body?load(body):primary]).then(([a,b])=>{
        if(!dialog.isConnected)return;
        status=a||b?'Bildprobe im Dokument':'Flächenfarbe';
        if(a)tones.accent=a.tones;
        if(b)tones.ink=b.tones;
        if(a||b)for(const card of strip.querySelectorAll('.frame103')){
          card.style.backgroundImage='url("'+(a||b).url+'")';
          if(a&&b&&Math.abs(a.center-b.center)>.3){
            card.classList.add('placed103');
            card.style.setProperty('--title103',Math.max(20,Math.min(80,100*a.center))+'%');
            card.style.setProperty('--body103',Math.max(14,Math.min(86,100*b.center))+'%');
          }
        }
        update();
      }).catch(()=>{if(dialog.isConnected){status='Bild nicht lesbar · nur Fläche';update()}});
    }
  }
  return {tones,draw};
}
