;(()=>{
const $=q=>document.querySelector(q), body=document.body,rail=$('#at-rail');
const app=['home','writer','slides','data','design','motion','pdf','text','references','invoice'];
const tint=['#b8afff','#86b0ff','#ff8a7f','#65ddaa','#b7a4ff','#ffbf69','#ff827d','#83c7ff','#d0a6ff','#ffd55e'];
const logo=rail.querySelector('.at-logo');
logo.innerHTML='<img width="32" height="32" alt="" src="'+window.ktLogo.glass+'"><span>Kulinna Toolkit</span>';
logo.title='Kulinna Toolkit · Documents';logo.setAttribute('aria-label',logo.title);
const search=$('#at-search');search.querySelector('span').textContent='Befehle';search.title='Befehle suchen';
const docs=$('#global-document-tabs');
const prefs=$('#toolkit-preferences');
const visible=n=>n&&!n.hidden;

const buttons=Array.from(rail.querySelectorAll('[data-at]'));
function icons(){
 const style=body.dataset.appIconStyle;
 logo.querySelector('img').src=window.ktLogo[style]||window.ktLogo.glass;
 for (const tile of document.querySelectorAll('#at-covers [data-featured-app]')) {
   const image=tile.querySelector('i img'), index=app.indexOf(tile.dataset.featuredApp);
   if(image && index>=0)image.src=(window.ktVisualIcons[style]||window.ktVisualIcons.glass)[index];
 }
 for(const [i,b] of buttons.entries()){
 const url=window.ktVisualIcons[style]?.[i]||window.ktVisualIcons.glass[i];
 b.querySelector('i').innerHTML='<img width="25" height="25" alt="" src="'+url+'">';
 b.style.setProperty('--item',tint[i]);if(b.title)b.setAttribute('aria-label',b.title)
 }
}
icons();
// Resolve editor accents in the same style pass as the workspace switch.
// Keep local accents stable in mounted editors while other apps are active.
const accents=document.createElement('style');
accents.textContent='body{--app-tint:'+tint[0]+'}'+app.map((name,i)=>
  'body[data-active-workspace="'+name+'"],#'+name+'-workspace{--app-tint:'+tint[i]+'}'
).join('');
document.head.append(accents);
function paint(){
 const area=body.dataset.activeWorkspace||'home';
 const editing=area!=='home'&&!visible($('#app-overview'));
 body.classList.add('no-compact');
 body.classList.toggle('no-edit',editing);
 if(visible(prefs))rail.querySelector('[data-go=toolkit-options]').setAttribute('aria-pressed','true');
}
new MutationObserver(entries=>{if(entries.some(e=>e.attributeName==='data-app-icon-style'))icons();paint()}).observe(body,{attributes:true,attributeFilter:['data-active-workspace','data-app-icon-style']});
for(const el of [prefs,$('#app-overview')])new MutationObserver(paint).observe(el,{attributes:true,attributeFilter:['hidden']});
window.addEventListener('resize',paint);paint();
const home=$('#home-workspace');
const chooseOpen=()=>{if(docs.childElementCount&&$('.home-library.at-demo'))$('#home-tab-open').click()};
new MutationObserver(()=>{if(!home.hidden)chooseOpen()}).observe(home,{attributes:true,attributeFilter:['hidden']});
const cards=$('#at-covers');
for (const [i,el] of [...cards.querySelectorAll('button')].entries()){
 el.querySelector('i').innerHTML='<img alt="" width="20" height="20" src="'+(window.ktVisualIcons[body.dataset.appIconStyle]||window.ktVisualIcons.glass)[i+1]+'">';
}
})();
