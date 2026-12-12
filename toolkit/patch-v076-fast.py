"""Warm Write on intent and avoid measuring hidden application ribbons."""
def apply(header,bundle):
    for old,new in [
        (',forms:"Forms"};', '};'),
        (',["forms","list-checks","Formulare erstellen"]]', ']'),
        ('["boards","notes","flow","forms"].includes(new URLSearchParams','["boards","notes","flow"].includes(new URLSearchParams'),
        ('function us(t,{sourceId:', '''// Build Write once on intent, outside the activation click.
document.addEventListener("pointerover",event=>{
  if(!event.target.closest?.('[data-at="writer"]') || De || !Swe || go || toolkitIsWebsitePreview() || toolkitIsolationArea())return;
  if(!document.body.dataset.overview && document.body.dataset.activeWorkspace==="home")
    jk({placeholder:true});
},{passive:true});
function us(t,{sourceId:''')]:
        if bundle.count(old)!=1: raise ValueError(old)
        bundle=bundle.replace(old,new)
    return header,bundle
