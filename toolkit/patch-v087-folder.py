"""Folder glass, keyboard navigation and constrained popover placement."""
CSS = """
@media screen and (forced-colors:none) {
  html:root body #at-rail nav .folder86 i svg,
  html:root body #folder-menu86 button svg,
  html:root body .folder-list86 label:has(input:checked) svg {
    opacity:.7!important;
  }
  html:root body #folder-menu86 button {
    background:transparent!important;
    box-shadow:none!important;
  }
  html:root body #folder-menu86 button:is(:hover,:focus-visible) {
    background:color-mix(in srgb,currentColor 10%,transparent)!important;
  }
  html:root body :is(#folder-menu86,dialog.folder-editor86,dialog#kt-hub70[open]){
    background-color:color-mix(in srgb,var(--studio-sheet) 70%,transparent)!important;
    background-color:rgb(from var(--studio-sheet) r g b / .7)!important;
    backdrop-filter:var(--kt-glass-blur,blur(20px));
    box-shadow:var(--kt-glass-shadow,0 12px 40px #0003);
  }
}
#folder-menu86 {
  box-sizing:border-box;min-width:min(12rem,95vw);max-width:calc(100vw - 16px);
  overscroll-behavior:contain;
}
#folder-menu86 button {min-height:44px;text-align:start}
#folder-menu86 button:focus-visible {outline:2px solid currentColor;outline-offset:-2px}
.folder-list86 label {padding-inline:8px;cursor:pointer;border-radius:8px}
.folder-list86 label:hover,.folder-list86 label:focus-within {background:var(--studio-selected)}
"""

RUNTIME = """
document.addEventListener("keydown",event=>{
  const button=event.target.closest?.("#folder-menu86 button");
  if(!button||event.altKey||event.metaKey||event.ctrlKey)return;
  const items=Array.from(button.parentElement.children);
  const index=items.indexOf(button),n=items.length;
  const next={Home:0,End:n-1,ArrowDown:(index+1)%n,ArrowUp:(index+n-1)%n}[event.key];
  if(!Number.isInteger(next))return;
  event.preventDefault();
  event.stopPropagation();
  items[next].focus({preventScroll:true});
  items[next].scrollIntoView({block:"nearest"});
},true);
document.addEventListener("toggle",event=>{
  const popup=event.target;
  if(popup.id!=="folder-menu86"||event.newState!=="open")return;
  const rail=document.querySelector("#at-rail nav");
  const controller=new AbortController();
  const options={passive:true,signal:controller.signal};
  function position(){
    const anchor=rail?.querySelector('.folder86[aria-expanded="true"]');
    if(!anchor||!popup.matches(":popover-open"))return;
    const rect=anchor.getBoundingClientRect();
    const box=rail.getBoundingClientRect();
    if(rect.bottom<=box.top||rect.top>=box.bottom){popup.hidePopover();return}
    const bounds=popup.getBoundingClientRect();
    popup.style.left=Math.max(8,Math.min(innerWidth-bounds.width-8,rect.right+8))+"px";
    popup.style.top=Math.max(8,Math.min(innerHeight-bounds.height-8,rect.top))+"px";
  }
  popup.addEventListener("beforetoggle",()=>controller.abort(),{once:true});
  window.addEventListener("resize",position,options);
  rail?.addEventListener("scroll",position,options);
  requestAnimationFrame(position);
},true);
"""

def apply(header,bundle):
    header=header.replace('</head>','<style>'+CSS+'</style></head>',1)
    for anchor,insert in [
        ('function folder86(id){',RUNTIME),
        ('dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal();name.select();','''
  name.addEventListener("keydown",event=>{
    if(event.key!=="Enter"||event.isComposing)return;
    event.preventDefault();
    dlg.lastElementChild.click();
  });
  ''')]:
        assert bundle.count(anchor)==1,anchor
        bundle=bundle.replace(anchor,insert+anchor)
    return header,bundle
