"""Re-use each live editor's bounded tab preview in the rail, with a single cancellable owner."""
from pathlib import Path

def change(src,old,new):
    if src.count(old)!=1:
        raise ValueError(f'Preview 118 anchor {old[:80]!r}')
    return src.replace(old,new,1)

def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        bundle=change(bundle,old,new)
    edit('Po("p","Folie "+(i+1)+" von "+count)', 'Po("p","Folie "+(i+1)+" von "+deck.slides.length)')
    edit('const toolkitDocumentPeekDwell = {pointer:175, keyboard:105};','const toolkitDocumentPeekDwell = {pointer:125, keyboard:70};')
    edit('function toolkitLazyPeek86(record, content, signal) {',Path(__file__).with_name('preview-118.js').read_text()+
         '\nfunction toolkitLazyPeek86(record, content, signal, firstOnly118=false) {')
    edit('    const doc=Ui.find(d=>d.documentId===id)?.editor.state.doc;','''    const entry118=Ui.find(d=>d.documentId===id);
    const doc=entry118?.editor.state.doc;''')
    edit('    count=Math.ceil(doc.content.size/1200);','''    writerPaper118(content,entry118.settings);
    count=Math.ceil(doc.content.size/1200);''')
    edit('  content.dataset.lazy86="";','''  content.dataset.lazy86="";
  if(firstOnly118)count=1;''')
    edit('        busy=false; queue();','''        busy=false;
        if(!firstOnly118 && slots.size>1) queue();''')
    edit('  viewport.addEventListener("scroll",queue,{passive:true,signal});','  if(!firstOnly118)viewport.addEventListener("scroll",queue,{passive:true,signal});')
    edit('  queue();\n  return true;\n}\n\nfunction toolkitPositionDocumentPeek()', '''  // The dwell timer already yielded. Render one bounded chunk now, neighbours on later frames.
  if(content.isConnected) paint(); else queue();
  return true;
}

function toolkitPositionDocumentPeek()''')
    edit('    show(200);','    show(160);')
    edit('for (const event of ["click", "contextmenu", "dragstart"]) {','for (const event of ["pointerdown","click", "contextmenu", "dragstart","pointercancel"]) {')
    edit('  const show = delay => toolkitShowDocumentPeek(button, getRecord(), null, delay, true);','''  const show = delay => toolkitShowDocumentPeek(button, getRecord, null, delay, true);''')
    edit('    const panel = Po("div", "", "toolkit-document-peek");','''    if (typeof record === "function") record=record();
    if (!record || record.exists===false) { toolkitStopDocumentPeek(anchor);return; }
    const panel = Po("div", "", "toolkit-document-peek");''')
    edit('function switching98() {\n  toolkitStopDocumentPeek();','''function switching98() {
  toolkitStopDocumentPeek();
  window.ktCancelRail118?.();''')
    header=change(header,'</head>','<style>'+Path(__file__).with_name('preview-118.css').read_text()+'</style></head>')
    return header,bundle

def apply_tail(tail):
    def edit(old,new):
        nonlocal tail
        tail=change(tail,old,new)
    edit('#kt-peek strong{display:block;', '#kt-peek>strong{display:block;')
    edit('#kt-peek:not([hidden]) :is(strong,.kt-folder-preview)','#kt-peek:not([hidden]) > :is(strong,.kt-folder-preview)')
    return tail
