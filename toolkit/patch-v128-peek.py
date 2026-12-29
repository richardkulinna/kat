"""Non-activating keyboard and touch snapshots of an open editor."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'Peek 128 hook {key!r}')
        bundle=bundle.replace(key,replacement,1)

    header=header.replace('</head>','<style data-kt-base>'+ (root/'peek128.css').read_text(encoding='utf-8')+'</style></head>',1)
    edit('function toolkitLazyPeek86(record, content, signal, firstOnly118=false) {',
         (root/'peek128.js').read_text(encoding='utf-8')+'''
function toolkitLazyPeek86(record, content, signal, firstOnly118=false,position128) {''')
    edit('const doc=wi.find(d=>d.id===id)?.state.doc;', 'const doc=nt?.id===id?zn.state.doc:wi.find(d=>d.id===id)?.state.doc;')
    edit('const deck=Pc.get(id)?.deck;','const deck=zi===id?ze:Pc.get(id)?.deck;')
    edit('const value=eb(sheet.cells), pending=vst(sheet);','''if(firstOnly118&&position128?.row!=null){
      const {row,col}=position128;
      first=Math.max(0,row-3);last=Math.max(last,row);
      left=Math.max(0,col-2);right=Math.max(right,col);
    }
    const value=eb(sheet.cells), pending=vst(sheet);''')
    edit('  if(firstOnly118)count=1;','''  const start128=Math.min(count-1,Math.max(0,position128?.start||0));
  if(firstOnly118)count=1;''')
    edit('  const viewport=content.parentElement;\n  let frame=0, busy=false;','''  const viewport=content.parentElement;
  if(!firstOnly118&&start128){
    before.style.height=(count*estimate)+"px";viewport.scrollTop=start128*estimate;
  }
  let frame=0, busy=false;''')
    edit('try{await render(i,slot)}','try{await render(firstOnly118?start128:i,slot)}')
    edit('if(signal.aborted)return;\n        slot.style.minHeight="0";','if(signal.aborted||!slot.isConnected)return;\n        slot.style.minHeight="0";')
    edit('previous86=current86;current86=id;', 'previous86=current86;current86=id;peek128.previous(previous86);')
    edit('function toolkitBindOpenDocumentPeek(button, getRecord) {','''function toolkitBindOpenDocumentPeek(button, getRecord) {
  peek128.bind(button,getRecord);''')
    edit('    if (!button.matches(":focus-visible")) toolkitStopDocumentPeek(button);',
         '    if (peek128.owner()!==button&&!button.matches(":focus-visible")) toolkitStopDocumentPeek(button);')
    edit('button.addEventListener("blur", () => { if (!hover) toolkitStopDocumentPeek(button); });',
         'button.addEventListener("blur", () => { if (!hover&&peek128.owner()!==button) toolkitStopDocumentPeek(button); });')
    edit('  if (record.exists === false || toolkitActiveDocumentPeek?.anchor === anchor) return;',
         '''  if (peek128.owner()&&peek128.owner()!==anchor)return;
  const get128=typeof record==="function"?record:null;
  if (record.exists === false || toolkitActiveDocumentPeek?.anchor === anchor) return;''')
    edit('if(!anchor.contains(e.relatedTarget))toolkitStopDocumentPeek(anchor);',
         'if(peek128.owner()!==anchor&&!anchor.contains(e.relatedTarget))toolkitStopDocumentPeek(anchor);')
    edit('''      if(tab){
        viewport.append(content);
        if(toolkitLazyPeek86(toolkitDocumentPeekSource(record,filename).local,content,controller.signal)){
          status.hidden=true;return;
        }
        content.remove();
      }''','''      if(tab){
        peek128.mount(preview,get128,record,filename,readBlob,viewport,status);
        return;
      }''')
    return header,bundle
