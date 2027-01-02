from pathlib import Path
root = Path(__file__).parent

def apply(header,bundle):
    key='n.addEventListener("pointerleave",()=>c(s))'
    assert bundle.count(key)==1
    bundle=bundle.replace(key, (root/'grid130.js').read_text() + key)
    title='<label>Haupttitel × <input name="headingScale"'
    assert header.count(title)==1
    header=header.replace(title,'''<button type="button" id="brand-type130">kulinna.art · Schrift und Abstände übernehmen</button>'''+title)
    css=(root/'grid130.css').read_text()
    header=header.replace('</head>','<style data-kt-base>'+css+'</style></head>',1)
    bundle+="""
document.getElementById('brand-type130')?.addEventListener('click',event=>{
  const scope=event.currentTarget.closest('form')||event.currentTarget.closest('[role=tabpanel]');
  for(const [name,value] of Object.entries({headingFont:'Kulinna Pair Preview',subtitleFont:'Montserrat',bodyFont:'Inter',headingScale:2.618,subtitleScale:1.618,leading:1.2,gap:2/3})){
    const field=scope.querySelector('[name="'+name+'"]');
    if(!field || (field.options && !Array.from(field.options).some(o=>o.value===value)))continue;
    field.value=String(value);
    for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}));
  }
});
"""
    return header,bundle
