;(()=>{
const $=q=>document.querySelector(q),id=n=>document.getElementById(n),body=document.body,root=document.documentElement;
const apps=['home','writer','slides','data','design','motion','pdf','text','references','invoice'];
const names=['Documents','Write','Present','Data','Design','Motion','PDF','Code','References','Rechnungen'];
const hues=['#bd7500','#2359ec','#e1382a','#16814b','#d32c83','#763de1','#d41c2d','#2465da','#007c8d','#bb6500'];
const paths=['M2 7V5Q2 3 4 3H9L12 6H20Q22 6 22 8V19Q22 21 20 21H4Q2 21 2 19ZM2 9H22','M3 21L4 16L17 3Q19 1 21 4Q22 5 21 7L8 20ZM14 6L18 10','M2 4H22V17H2ZM12 17L7 22M12 17L17 22','M3 21V16M9 21V11M15 21V6M21 21V2','M12 3L22 20H2Z','M5 3V21L21 12Z','M14 2H5V22H19V7ZM14 2V7H19M7 17Q12 14 12 9Q11 16 17 15Q10 14 7 17','M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21','M12 6Q8 3 2 4V20Q8 19 12 22Q16 19 22 20V4Q16 3 12 6V22','M4 2H16L20 6V22H4ZM8 9H16M8 13H16M8 17H12','M3 5H21M3 12H21M3 19H21','M10 3A7 7 0 1 0 10.01 3M15 15L21 21','M12 2A10 10 0 1 0 12.01 2M12 2V22','M3 6H21M7 3V9M3 17H21M16 14V20','M3 7H21M3 12H21M3 17H21','M4 2H14L20 8V22H4ZM14 2V8H20M8 12H16M8 16H13','M4 12H20M12 4V20','M5 7L10 12L5 17M12 18H20'];
const svg=(i,sz=21)=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(i===3?2.5:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
const icon=i=>'<i style="--hue:'+hues[i]+'">'+svg(i)+'</i>';
const rail=document.createElement('aside');rail.id='at-rail';rail.className='atelier';
rail.innerHTML='<button class="at-logo" aria-label="Toolkit – zur Startseite"><svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor"><path d="M1 1H8V11L18 1H32L16 17L31 31H1Z"/></svg><span>Toolkit</span></button><nav>'+apps.map((a,i)=>'<button data-at="'+a+'" title="'+names[i]+'">'+icon(i)+'<span>'+names[i]+'</span></button>').join('')+'</nav><footer><button title="Einstellungen" data-go="toolkit-options">'+svg(13)+'<span>Einstellungen</span></button></footer>';
body.append(rail);
const commands=document.createElement('button');
commands.id='at-search';commands.dataset.go='toolkit-commands';commands.title='Befehle · Strg+T';
commands.innerHTML=svg(11,20)+'<span>Befehle</span>';
const settingsButton=rail.querySelector('[data-go="toolkit-options"]');
settingsButton.before(commands);
settingsButton.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2h4l.7 2.5 2 .9 2.4-1.1 2.1 3.6-2 1.8v4.6l2 1.8-2.1 3.6-2.4-1.1-2 .9L14 22h-4l-.7-2.5-2-.9-2.4 1.1-2.1-3.6 2-1.8V9.7l-2-1.8 2.1-3.6 2.4 1.1 2-.9Z"/><circle cx="12" cy="12" r="3.3"/></svg><span>Einstellungen</span>';
const go=(a,event)=>window.ktSwap(()=>{
  const button=$('.workspace-switch [data-workspace="'+a+'"]');
  if(button)button.dispatchEvent(new MouseEvent(event.type,{bubbles:true,cancelable:true,detail:event.detail}));
  body.classList.remove('at-show');
});
const homeWorkspace=id('home-workspace'),brand=$('.at-logo');
const openHub=documents=>window.ktSwap(()=>homeWorkspace.toolkitOpenHub(documents));
brand.onclick=()=>openHub(false);
settingsButton.addEventListener('pointerdown',()=>{
  homeWorkspace.toolkitFocusBeforeSettings=document.activeElement;
});
settingsButton.addEventListener('pointercancel',()=>delete homeWorkspace.toolkitFocusBeforeSettings);
rail.querySelectorAll('[data-at]').forEach(btn=>{btn.onclick=event=>btn.dataset.at==='home'?openHub(btn.getAttribute('aria-current')!=='true'):go(btn.dataset.at,event);
  if(btn.dataset.at!=='home'){
    btn.ondblclick=event=>go(btn.dataset.at,event);
    btn.setAttribute('aria-keyshortcuts','Shift+Enter');
    btn.setAttribute('aria-description','Doppelklick oder Umschalt und Eingabe öffnet die App-Übersicht.');
    btn.addEventListener('keydown',event=>{
      if(!event.shiftKey||event.key!=='Enter')return;
      event.preventDefault();
      go(btn.dataset.at,{type:'dblclick',detail:2});
    });
  }
  btn.oncontextmenu=e=>{e.preventDefault();$('.workspace-switch [data-workspace="'+btn.dataset.at+'"]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:e.clientX,clientY:e.clientY}))}});
function update(){
  const area=body.dataset.overview||body.dataset.activeWorkspace||'home';
  const hub=area==='home'&&id('toolkit-preferences').hidden;
  const documents=homeWorkspace.hasAttribute('data-docs-explorer');
  const here=String(hub&&!documents);
  if(brand.getAttribute('aria-current')!==here)brand.setAttribute('aria-current',here);
  for (const button of rail.querySelectorAll('[data-at]')) {
    const current=button.dataset.at==='home'?hub&&documents:button.dataset.at===area;
    if(button.dataset.at==='home'){
      const label=current?'Documents schließen':'Documents';
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
      const caption=button.querySelector('span');
      if(caption.textContent!==label)caption.textContent=label;
    }
    if(button.getAttribute('aria-current')!==String(current))button.setAttribute('aria-current',String(current));
  }
  if(!id('toolkit-preferences').hidden) document.title='Einstellungen – Kulinna Toolkit';
  else if(hub&&!id('toolkit-home-credits')?.matches(':not([hidden])')) document.title=documents?'Documents – Kulinna Toolkit':'Kulinna Toolkit';
}
const active=new MutationObserver(update);
active.observe(body,{attributeFilter:['data-active-workspace','data-overview']});
active.observe(homeWorkspace,{attributeFilter:['data-docs-explorer']});
active.observe(id('toolkit-preferences'),{attributeFilter:['hidden']});
document.addEventListener('kulinna:workspace-changed',update);
update();
function theme(t){window.atTheme=t;root.dataset.theme=t;document.dispatchEvent(new Event('kulinna:theme'));try{localStorage.setItem('atelier-mode',t)}catch{}}
theme('dark');
const h=$('.home-heading');h.insertAdjacentHTML('beforeend','<div class="atelier" id="at-actions"><button data-go="home-create-toggle">'+svg(16)+'Neu erstellen</button><button data-go="home-import">Öffnen</button></div>');
const cards=document.createElement('div');cards.id='at-covers';cards.className='atelier';
// Keep the full vector drawing for printing and the Write template. The
// start screen only needs one image, not a document node for every stroke.
const illustration=(svg,i)=>i===0?'<img alt="" width="340" height="250" draggable="false" style="display:block;width:100%;height:auto" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'">':svg;
cards.innerHTML=atCovers.map((s,i)=>'<button><div>'+illustration(s,i)+'</div><span>'+icon(i+1)+['Bericht','Präsentation','Finanzplan','Plakat'][i]+'</span></button>').join('');
h.after(cards);
cards.querySelectorAll('button').forEach((b,i)=>b.onclick=async()=>{b.disabled=true;try{await window.atLaunch(i)}finally{b.disabled=false}});
const lib=$('.home-library'),tabs=id('home-library-tabs');
const samples=document.createElement('div');samples.id='at-samples';samples.className='atelier';
const files=[[1,'Projektbrief – Hörspaziergang am Westkai.kwrite'],[2,'Portfolio.kpresent'],[3,'Projektbudget.kdata'],[4,'Jazzplakat.kdesign'],[5,'Opener.kmotion'],[6,'Abnahme.pdf'],[7,'Projektseite.html'],[8,'Webstandards.kref']];
samples.innerHTML='<div><span>Name</span><span>Anwendung</span><span>Typ</span></div>'+files.map(([i,f])=>'<button data-example="'+i+'"><span><i style="--hue:'+hues[i]+'">'+svg(15,18)+'</i>'+f+'</span><span>'+icon(i)+names[i]+'</span><span>'+f.split('.').pop()+'</span></button>').join('');
lib.append(samples);
samples.querySelectorAll('button').forEach(b=>{
  b.title=b.firstElementChild.textContent;
  window.ktSamplePeek(b,apps[b.dataset.example]);
});
samples.querySelectorAll('button').forEach(b=>b.onclick=async()=>{b.disabled=true;try{if(await window.atExample(apps[b.dataset.example])===false)return;id('home-tab-open').click()}finally{b.disabled=false}});
const extras=document.createElement('div');extras.className='atelier';extras.id='at-tools';extras.innerHTML='<button id="at-demo">Beispiele</button><button id="at-explorer">Documents</button><button data-go="home-template-gallery">Vorlagen</button><button data-go="team-standards-open">Standards</button><button data-go="home-media">Medien</button>';
tabs.before(extras);
const examples=v=>{lib.classList.toggle('at-demo',v);id('at-demo').setAttribute('aria-pressed',String(v))};
id('at-demo').onclick=()=>examples(true);
id('at-explorer').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String($('.home-columns').classList.toggle('at-folder')));
tabs.addEventListener('click',e=>{if(e.target.closest('button'))examples(false)},true);
examples(true);
document.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>{id(el.dataset.go).click();body.classList.remove('at-show')});

})();
;(()=>{
const $=q=>document.querySelector(q),tools=$('#at-tools'),tabs=$('#home-library-tabs'),lib=$('.home-library');
const bar=document.createElement('div');bar.id='at-bar';lib.prepend(bar);
const dots=document.createElement('button');dots.id='at-more';dots.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="4" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="20" cy="12" r="1.8"/></svg>';dots.title='Weitere Werkzeuge';dots.setAttribute('aria-label',dots.title);
bar.append($('#at-demo'),tabs,$('.home-list-filter'),dots);
tools.append($('.home-section-heading'));tools.hidden=true;
const menu=v=>{tools.hidden=!v;dots.setAttribute('aria-expanded',String(v))};
dots.onclick=()=>menu(tools.hidden);
document.addEventListener('click',e=>{if(!dots.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const s=$('#home-filter'),f=$('#home-format'),apps=['home','writer','slides','data','design','motion','pdf','text','references'];
const samples=$('#at-samples');
if(!f.querySelector('option[value="references"]'))f.add(new Option('References','references'));
const rows=Array.from(samples.querySelectorAll('button[data-example]'),button=>({
  button,app:apps[button.dataset.example],label:button.textContent.toLowerCase()
}));
const empty=document.createElement('p');
empty.setAttribute('role','status');
empty.textContent='Kein passendes Beispiel. ';
const reset=document.createElement('button');
reset.type='button';
reset.textContent='Filter zurücksetzen';
reset.onclick=()=>{
  s.value=''; f.value='';
  f.dispatchEvent(new Event('change',{bubbles:true}));
  s.dispatchEvent(new Event('input',{bubbles:true}));
  s.focus();
};
empty.append(reset);
samples.append(empty);
function filter(){
  const query=s.value.trim().toLowerCase();
  for(const {button,app,label} of rows)button.hidden=!!(f.value&&app!==f.value)||!label.includes(query);
  empty.hidden=rows.some(row=>!row.button.hidden);
}
s.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.isComposing||!lib.classList.contains('at-demo'))return;
  const matches=rows.filter(row=>!row.button.hidden);
  if(matches.length===1){
    event.preventDefault();
    matches[0].button.click();
  }
});
filter();
f.addEventListener('change',filter);s.addEventListener('input',filter);
s.placeholder='Dateien suchen …';
const settings=$('#toolkit-preferences');
new MutationObserver(()=>{$('#at-rail [data-go=toolkit-options]').setAttribute('aria-pressed',String(!settings.hidden))}).observe(settings,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#at-rail,#at-expand'))document.body.classList.remove('at-show')});
})();
;(()=>{
const brand=document.querySelector('#at-rail .at-logo');
brand.title='Kulinna Toolkit';
// Preserve the real heading as both focus destination and depth surface.
const home=document.getElementById('home-title');
home.tabIndex=-1;
const label=home.querySelector('.toolkit-depth-face')||home;
for(const node of label.childNodes){
  if(node.nodeType===Node.TEXT_NODE && node.data.trim())node.data='Toolkit';
}
document.querySelectorAll('#at-covers button').forEach(button=>button.setAttribute('aria-label',button.querySelector('span').textContent+' aus Vorlage erstellen'));
const select=document.querySelector('#home-format');
select.addEventListener('change',()=>select.title=select.selectedOptions[0]?.textContent||'Alle Apps');
})();