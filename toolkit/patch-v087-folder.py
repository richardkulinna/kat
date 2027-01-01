"""Folder visibility and keyboard navigation."""
CSS = """
@media screen and (forced-colors:none) {
  html:root body #at-rail nav .folder86 i svg,
  html:root body #at-rail nav .rail-members button i :is(svg,img),
  html:root body .folder-list86 label:has(input:checked) svg {
    opacity:.7!important;
  }
  html:root body :is(dialog.folder-editor86,dialog#kt-hub70[open]){
    background-color:color-mix(in srgb,var(--studio-sheet) 70%,transparent)!important;
    background-color:rgb(from var(--studio-sheet) r g b / .7)!important;
    backdrop-filter:var(--kt-glass-blur,blur(20px));
    box-shadow:var(--kt-glass-shadow,0 12px 40px #0003);
  }
}
.folder-list86 label {padding-inline:8px;cursor:pointer;border-radius:8px}
.folder-list86 label:hover,.folder-list86 label:focus-within {background:var(--studio-selected)}
"""

RUNTIME = """
document.addEventListener("keydown",event=>{
  const button=event.target.closest?.(".rail-members button");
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
