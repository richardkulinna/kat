;(()=>{
const $=q=>document.querySelector(q), body=document.body,rail=$('#at-rail');
const app=['home','writer','slides','data','design','motion','pdf','text','references','invoice'];
const tint=['#b8afff','#86b0ff','#ff8a7f','#65ddaa','#b7a4ff','#ffbf69','#ff827d','#83c7ff','#d0a6ff','#ffd55e'];
const logo=rail.querySelector('.at-logo');
logo.innerHTML='<img width="32" height="32" alt="" src="'+window.ktLogo+'"><span>Kulinna Toolkit</span>';
logo.title='Kulinna Toolkit · Documents';logo.setAttribute('aria-label',logo.title);
const focus=$('#at-theme');focus.innerHTML='<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" viewBox="0 0 24 24"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/></svg><span>Fokusmodus</span>';
focus.title='Fokusmodus · F9';

function toggleFocus(){
 const f=body.classList.toggle('no-focus');
 focus.setAttribute('aria-pressed',String(f));
 window.dispatchEvent(new Event('resize'));
}
focus.onclick=toggleFocus;
const search=$('#at-search');search.querySelector('span').textContent='Befehle';search.title='Befehle suchen';
const docs=$('#global-document-tabs');
const prefs=$('#toolkit-preferences');
const visible=n=>n&&!n.hidden;

const buttons=Array.from(rail.querySelectorAll('[data-at]'));
function icons(){
 const style=body.dataset.appIconStyle;
 for(const [i,b] of buttons.entries()){
 const url=window.ktVisualIcons[style]?.[i]||window.ktVisualIcons.glass[i];
 b.querySelector('i').innerHTML='<img width="25" height="25" alt="" src="'+url+'">';
 b.style.setProperty('--item',tint[i]);if(b.title)b.setAttribute('aria-label',b.title)
 }
}
icons();
function paint(){
 const area=body.dataset.activeWorkspace||'home',idx=app.indexOf(area);
 const editing=area!=='home'&&!visible($('#app-overview'));
 body.classList.add('no-compact');
 body.classList.toggle('no-edit',editing);
 body.style.setProperty('--app-tint',tint[idx]||tint[0]);
 if(visible(prefs))rail.querySelector('[data-go=toolkit-options]').setAttribute('aria-pressed','true');
}
new MutationObserver(entries=>{if(entries.some(e=>e.attributeName==='data-app-icon-style'))icons();paint()}).observe(body,{attributes:true,attributeFilter:['data-active-workspace','data-app-icon-style']});
for(const el of [prefs,$('#app-overview')])new MutationObserver(paint).observe(el,{attributes:true,attributeFilter:['hidden']});
window.addEventListener('resize',paint);paint();
document.addEventListener('keydown',e=>{
 if(e.key==='F9'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!$('dialog[open]')){e.preventDefault();toggleFocus()}
 if(e.key==='Escape'&&body.classList.contains('no-focus')&&!$('dialog[open]')&&!document.querySelector('[aria-expanded=true]:not(#at-expand)'))toggleFocus()
},true);
const home=$('#home-workspace');
const chooseOpen=()=>{if(docs.childElementCount&&$('.home-library.at-demo'))$('#home-tab-open').click()};
new MutationObserver(()=>{if(!home.hidden)chooseOpen()}).observe(home,{attributes:true,attributeFilter:['hidden']});
const heading=$('.home-heading>div:first-child');heading.setAttribute('aria-label','Meine Dokumente');
const cards=$('#at-covers');
for (const [i,el] of [...cards.querySelectorAll('button')].entries()){
 el.querySelector('i').innerHTML='<img alt="" width="20" height="20" src="'+window.ktVisualIcons.glass[i+1]+'">';
}
})();
