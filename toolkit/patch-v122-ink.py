"""Fit transient highlights to the ink while keeping PDF user-space quads intact."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('function pdf81Selection(range,layer,collect=false){','''// PDF.js positions one em at the run's typographic ascent. Derive a
// display-only inset in that space. Never shrink selectable PDF quad points.
const metrics122=new WeakMap();
let measureInk122;
function ink122(span,value){
  if(!value||value.length>512||!span.style.getPropertyValue("--font-height"))return;
  const family=span.style.fontFamily||"sans-serif";
  const prev=metrics122.get(span);
  if(prev&&prev.family===family&&prev.value===value)return prev.trim;
  measureInk122??=document.createElement("canvas").getContext("2d");
  if(!measureInk122)return;
  measureInk122.font="100px "+family;
  const m=measureInk122.measureText(value);
  let ascent=m.fontBoundingBoxAscent/(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent);
  if(!(ascent>=.60&&ascent<=.96))ascent=.82;
  // Allow for font fallback and antialiasing. Keep small punctuation legible.
  const top=Math.max(0,Math.min(.28,ascent-m.actualBoundingBoxAscent/100-.035));
  const bottom=Math.max(0,Math.min(.28,1-ascent-m.actualBoundingBoxDescent/100-.035));
  if(!Number.isFinite(top+bottom)||top+bottom<.01)return;
  const trim=[+top.toFixed(3),+bottom.toFixed(3)];
  metrics122.set(span,{family,value,trim});
  return trim;
}
function clipInk122(strip,trim,turn){
  if(!Array.isArray(trim)||trim.length!==2||!trim.every(t=>Number.isFinite(t)&&t>=0&&t<=.28))return;
  const axis=Ty(turn)/90;
  if(!Number.isInteger(axis))return;
  const inset=[0,0,0,0];
  inset[axis]=100*trim[0]; inset[(axis+2)%4]=100*trim[1];
  strip.style.clipPath="inset("+inset.map(v=>v+"%").join(" ")+")";
}
function pdf81Selection(range,layer,collect=false){''')
    edit('''    if(!run.toString().trim())continue;
    if(limits)fragments.push(run.toString());''','''    const selected122=run.toString();
    if(!selected122.trim())continue;
    if(limits)fragments.push(selected122);
    const trim122=ink122(span,selected122);''')
    edit('''      if(collect)continue;
      const strip=document.createElement("i");''','''      if(trim122)boxes[boxes.length-1].ink122=trim122;
      if(collect)continue;
      const strip=document.createElement("i");
      clipInk122(strip,trim122,turn+model.rotation);''')
    edit('const r=rect92(rect,model.rotation),strip=Po("i");','''const r=rect92(rect,model.rotation),strip=Po("i");
            clipInk122(strip,rect.ink122,(rect.turn||0)+model.rotation);''')
    return header,bundle
