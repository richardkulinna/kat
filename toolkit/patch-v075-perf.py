"""Skip the unused Write placeholder and redundant workspace layout work."""


def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1:
            raise ValueError(f"Unexpected performance anchor {a}")
        bundle=bundle.replace(a,b)
    # Restoring or opening a real document builds its own editor. Create the
    # fallback synchronously on entry when Write has no active document.
    edit('}),jk({placeholder:!0}),vs.addEventListener("change"',
         '}),vs.addEventListener("change"')
    edit('Q0?.close(),t==="references"&&_u!==',
         'Q0?.close(),t==="writer"&&!De&&jk({placeholder:!0}),t==="references"&&_u!==')
    # Browser style invalidations are expensive when the selection is empty.
    edit('''    if (highContrast.matches) return;
    const computed = new WeakMap();''','''    if (highContrast.matches) return;
    const active=document.activeElement;
    if (!(active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement)
        && document.getSelection()?.isCollapsed!==false) return;
    const computed = new WeakMap();''')
    edit('''    inView = entry.isIntersecting;
    if (inView) paintArtwork();''','''    inView = entry.isIntersecting && entry.intersectionRect.width>0 && entry.intersectionRect.height>0;
    if (inView) paintArtwork();''')
    # A queued observation can predate the final stylesheet that hides this
    # legacy carousel. Do not generate intermediate bitmaps in the new shell.
    edit('''  function paintArtwork() {
    if (!canPaintArtwork()) return;''','''  function paintArtwork() {
    if (!canPaintArtwork() || !section.getClientRects().length) return;''')
    from pathlib import Path
    edit('navigator.locks&&(navigator.locks.request(Oet+vh,()=>new Promise(t=>{yet=t})).catch(()=>{}),window.addEventListener("pagehide",t=>{t.persisted||yet?.()}));',
         Path(__file__).with_name("toolkit-v075-slot.js").read_text(encoding="utf-8"))
    edit("async function jet(t){", "async function jet(t){\n  await toolkitWindowSlot75;")
    edit('Oet="kulinna.session17.live:"+location.pathname+":"','Oet="kulinna.session17.live:"+(go?location.pathname:"/toolkit/studio/")+":"')
    edit('function cl(t,e){return hg&&','function cl(t,e){if(e&&toolkitExtraSlot75)return t+":"+toolkitExtraSlot75;return hg&&')
    for name in ['YZt','Zen','Wtn','WEt','Gnn']:
        anchor="async function "+name+"(){"
        edit(anchor,anchor+"await toolkitWindowSlot75;")
    edit('let l=await Br("decks",Rat).catch', 'await toolkitWindowSlot75;let l=await Br("decks",Rat).catch')
    # Build the offline walkthrough from the final markup. A stale snapshot
    # lacks controls added to Data, Present and Settings since 0.68.
    import re
    header,count=re.subn(r'<script id="kt-pristine" type="application/octet-stream">[^<]+</script>',"",header)
    assert count==1
    header=header.replace("<style data-kt-base","<style")
    import runpy
    pack=runpy.run_path(str(Path(__file__).with_name("patch-v068-tour.py")))["apply"]
    header,_=pack(header,"")
    edit('zen.append(e),t.title||Hbe++;','zen.append(e);if(!t.title&&!t.placeholder){do{Hbe++}while(Ui.some(d=>!d.placeholder&&d.title===(Hbe===1?"Unbenannt":"Unbenannt "+Hbe)))}')
    edit('title:t.title??(Hbe===1?"Unbenannt":"Unbenannt "+Hbe)', 'title:t.title??(Hbe<=1?"Unbenannt":"Unbenannt "+Hbe)')
    # An archive row may already have reappeared while its transaction is
    # still refreshing the trash. Keep subsequent undo/redo inputs in order.
    edit("let toolkitRemovingRows=false;", """let toolkitRemovingRows=false;
const toolkitPending75=[];
function nextHistory75(){
  const run=toolkitPending75.shift();
  if(run)queueMicrotask(run);
}""")
    edit("    toolkitRemovingRows=false;\n  }", "    toolkitRemovingRows=false;nextHistory75();\n  }")
    a=bundle.index('  const source=redo?h.forward:h.back,target=redo?h.back:h.forward,action=source.at(-1);')
    b=bundle.index('},true);',a)
    block=bundle[a:b]
    edit(block,"""  if(home&&(h.busy||toolkitRemovingRows)){
    event.preventDefault();event.stopImmediatePropagation();
    if(!event.repeat&&toolkitPending75.length<20)toolkitPending75.push(replay);
    return;
  }
  function replay(){
    if(home&&(document.body.dataset.activeWorkspace!=="home"||document.body.dataset.overview)){
      toolkitPending75.length=0;return;
    }
"""+block.replace('if(!action||!home&&action.scope!=="settings")return;', 'if(!action||!home&&action.scope!=="settings"){nextHistory75();return}').replace('h.busy=false','h.busy=false;nextHistory75()')+"  }\n  replay();\n")
    return header,bundle
