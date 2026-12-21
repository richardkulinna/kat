"""Rotated PDF layers, interleaved columns and named review annotations."""
from pathlib import Path


def apply(header, bundle):
    assets = Path(__file__).parent
    css = (assets / 'geometry-100.css').read_text(encoding='utf-8')
    js = (assets / 'geometry-100.js').read_text(encoding='utf-8')

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f'Unexpected PDF geometry anchor {key[:70]}')
        bundle = bundle.replace(key, replacement)

    if header.count('</head>') != 1:
        raise ValueError('Missing PDF CSS insertion point')
    header = header.replace('</head>', '<style>\n' + css + '</style></head>')
    start = bundle.index('function column92(range,layer,vertical){')
    end = bundle.index('document.addEventListener("copy",event=>{', start)
    edit(bundle[start:end], js)
    edit('''  const vertical=Ty((Be.dimensions[model.source]?.rotation||0)+model.rotation)%180!==0;
  const limits=column92(range,layer,vertical);''', '''  const nativeTurn=Be.dimensions[model.source]?.rotation||0;
  const limits=single?null:column100(range,layer,page,Ty(nativeTurn+model.rotation),spans);''')
    edit('''  for(const span of spans){
    const text=span.firstChild;
    if(!text||text.nodeType!==3||!range.intersectsNode(text))continue;
    const run=document.createRange();
    run.setStart(text,text===range.startContainer?range.startOffset:0);
    run.setEnd(text,text===range.endContainer?range.endOffset:text.length);''', '''  for(const span of limits?.selected??spans){
    const text=span.firstChild;
    if(!text||text.nodeType!==3||(!limits&&!range.intersectsNode(text)))continue;
    const turn=Ty(nativeTurn+glyphTurn100(span)),vertical=Ty(turn+model.rotation)%180!==0;
    const run=document.createRange();
    if(limits){
      run.setStart(text,span===limits.selected[0]?limits.start:0);
      run.setEnd(text,span===limits.selected.at(-1)?limits.end:text.length);
    }else{
      run.setStart(text,text===range.startContainer?range.startOffset:0);
      run.setEnd(text,text===range.endContainer?range.endOffset:text.length);
    }''')
    edit('    if(limits&&(!run.toString().trim()||limits.skip(box)))continue;', '    if(!run.toString().trim())continue;')
    edit('boxes.push({x:Math.min(first.x,last.x),y:Math.min(first.y,last.y),',
         'boxes.push({...(turn?{turn}:{}),x:Math.min(first.x,last.x),y:Math.min(first.y,last.y),')
    edit('offset + selection.text.length, "pdf-text"', 'offset + selection.range.toString().length, "pdf-text"')
    # A range rectangle includes runs that were discarded by the column filter.
    # Place the action next to an actual selected line and keep it reachable.
    edit('  const bounds=range.getBoundingClientRect();\n  const button=pdf77Comment=', '''  const frame100=layer.closest(".pdf-sheet-frame");
  const bounds=frame100.querySelector(".pdf81-selection i")?.getBoundingClientRect()??range.getBoundingClientRect();
  const button=pdf77Comment=''')
    edit('  button.style.top=(bounds.top>button.offsetHeight+12?bounds.top-button.offsetHeight-6:bounds.bottom+6)+"px";',
         '''  const top100=bounds.top>button.offsetHeight+12?bounds.top-button.offsetHeight-6:bounds.bottom+6;
  button.style.top=Math.max(6,Math.min(innerHeight-button.offsetHeight-6,top100))+"px";''')
    # The PDF quad order follows the original text baseline, independently of
    # page rotation. Older .kpdf files omit the intrinsic direction of the run.
    edit('    for(const [x,y] of [[l,t],[r,t],[l,d],[r,d]]){', '''    const corners=[[l,t],[r,t],[l,d],[r,d]];
    const order=b.turn===90?[1,3,0,2]:b.turn===180?[3,2,1,0]:b.turn===270?[2,0,3,1]:[0,1,2,3];
    for(const index of order){
      const [x,y]=corners[index];''')
    edit('list.push({id,kind:"note",text:row.text,color:"#0c7ffb",',
         'list.push({id,kind:"note",text:row.text,author:pdfAuthor100(row),color:"#0c7ffb",')
    edit('resolved:row.resolved===true,created:Number(row.created)||Date.now(),modified:Number(row.modified)||Date.now()',
         'resolved:row.resolved===true,author:pdfAuthor100(row),created:Number(row.created)||Date.now(),modified:Number(row.modified)||Date.now()')
    edit('return left.text === right.text && toolkitCommentColorChoice(left.color)',
         'return left.text === right.text && left.author === right.author && toolkitCommentColorChoice(left.color)')
    edit('    const caption = Po("strong", session.anchor.label);', '''    const caption = Po("strong", session.anchor.label);
    // Name is deliberately opt-in per comment. Never export account details.
    let byline100,author100;
    if(entry.scope.area==="pdf"){
      byline100=Po("label","Name im PDF","pdf-author100");
      author100=Po("input");
      author100.type="text";
      author100.autocomplete="off";
      author100.placeholder="Optional";
      author100.maxLength=180;
      author100.value=pdfAuthor100(draft??entry.comment);
      byline100.append(author100);
      author100.addEventListener("input",()=>remember());
      author100.addEventListener("keydown",event=>{
        if(event.key!=="Enter"||event.isComposing)return;
        event.preventDefault();
        if(field.value.trim())void save({focus:true,explicit:true});else field.focus();
      });
    }''')
    edit('const remember = () => toolkitCommentDrafts.set(draftKey, {text: field.value, color: session.color,',
         'const remember = () => toolkitCommentDrafts.set(draftKey, {text: field.value, author:author100?.value, color: session.color,')
    edit('const next = {text, color: session.color, anchor: session.anchor, resolved: session.resolved};',
         '''const next = {text, color: session.color, anchor: session.anchor, resolved: session.resolved};
        if(author100)next.author=author100.value.trim();''')
    edit('card.replaceChildren(caption, field, actions, status);',
         'card.replaceChildren(caption, field, ...byline100?[byline100]:[], actions, status);')
    return header, bundle
