from pathlib import Path
def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError(a[:70])
        bundle=bundle.replace(a,b)
    edit('function toolkitPositionDocumentPeek() {',Path(__file__).with_name('toolkit-v086-preview.js').read_text()+'\nfunction toolkitPositionDocumentPeek() {')
    edit('  const width = panel.offsetWidth;\n  const height = panel.offsetHeight;\n  const gap = 9;', '''  const cover=anchor.closest("#at-covers") && anchor.querySelector(":scope > div");
  if(cover){
    const box=toolkitInterfaceRect(cover);
    panel.dataset.inline86="";
    Object.assign(panel.style,{left:box.left+"px",top:box.top+"px",width:(box.right-box.left)+"px",height:(box.bottom-box.top)+"px"});
    panel.firstChild.style.zoom=String(Math.min(1,(box.right-box.left)/345));
    return;
  }
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const gap = 9;''')
    edit('    panel.inert = true;\n    const filename = toolkitDocumentRowNames', '''    panel.inert = !tab;
    if(tab){
      panel.dataset.tab86="";
      panel.addEventListener("pointerleave",e=>{
        if(!anchor.contains(e.relatedTarget))toolkitStopDocumentPeek(anchor);
      });
    }
    const filename = toolkitDocumentRowNames''')
    edit('      const available = await toolkitFillDocumentPeek(record, filename, content, signal, readBlob);','''      if(tab){
        viewport.append(content);
        if(toolkitLazyPeek86(toolkitDocumentPeekSource(record,filename).local,content,controller.signal)){
          status.hidden=true;return;
        }
        content.remove();
      }
      const available = await toolkitFillDocumentPeek(record, filename, content, signal, readBlob);''')
    edit('        toolkitAnimateDocumentPeek(content, controller.signal);','''        if(!tab)toolkitAnimateDocumentPeek(content, controller.signal);''')
    edit('    show(toolkitDocumentPeekDwell.pointer);','    show(200);')
    edit('  button.addEventListener("pointerleave", () => {\n    hover = false;\n    if (!button.matches(":focus-visible")) toolkitStopDocumentPeek(button);','''  button.addEventListener("wheel",event=>{
    const peek=toolkitActiveDocumentPeek;
    if(!event.ctrlKey&&peek?.anchor===button&&peek.panel){
      const target=peek.panel.firstChild;
      if(target.scrollHeight>target.clientHeight){
        event.preventDefault();event.stopPropagation();
        target.scrollTop+=event.deltaY*(event.deltaMode===1?18:1);
      }
    }
  },{passive:false,capture:true});
  button.addEventListener("pointerleave", event => {
    hover = false;
    if(toolkitActiveDocumentPeek?.panel?.contains(event.relatedTarget))return;
    if (!button.matches(":focus-visible")) toolkitStopDocumentPeek(button);''')
    edit('  const gap = 9;\n  const fitsRight', '  const gap = preview.tab ? 0 : 9;\n  const fitsRight')
    header=header.replace('</head>',"""<style>
html:root body .toolkit-document-peek[data-inline86]{
  padding:0!important; max-height:none!important; border:0!important; border-radius:10px!important;
  box-shadow:none!important; animation:none!important; background:white!important;
}
.toolkit-document-peek[data-inline86] .toolkit-document-peek-content{
  box-sizing:border-box;height:100%;max-block-size:none;background:white;text-align:left;
}
.toolkit-document-peek[data-tab86]{pointer-events:auto;user-select:none;}
.toolkit-document-peek[data-tab86] .toolkit-document-peek-content:not(:empty){overflow:auto;overscroll-behavior:contain}
.toolkit-document-peek [data-lazy86] section{display:flow-root;overflow-wrap:anywhere}
.toolkit-document-peek [data-lazy86] table,.toolkit-document-peek[data-inline86] table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.toolkit-document-peek :is(td,th){border:1px solid #aeb8c6;padding:.25em}
.toolkit-document-peek[data-tab86] .toolkit-document-peek-scroll{pointer-events:none}
</style></head>""",1)
    return header,bundle
