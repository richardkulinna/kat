"""Use the existing update handshake and keep visual feedback outside editor layout."""
def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError(a[:80])
        bundle=bundle.replace(a,b)
    edit('settingsHeader.append(actions[1], feedback);','settingsHeader.append(actions[1], setupButton, feedback);')
    edit('pulse.animate([{opacity:1}, {opacity:1, offset:.16}, {opacity:0}], {duration:620,easing:"ease-out"})',
         'pulse.animate([{opacity:.5},{opacity:0}], {duration:500,easing:"ease-out"})')
    edit('  document.body.append(pulse);','''  (document.querySelector("#kt-hub70[open]") || document.body).append(pulse);''')
    edit('home:"#fb0c7f", writer:"#0c7ffb", slides:"#fc4d4d", data:"#04dea6", pdf:"#fc4d4d",',
         'boards:"#7d67fc",notes:"#ffbe38",flow:"#0c7ffb",home:"#fb0c7f", writer:"#0c7ffb", slides:"#fc4d4d", data:"#04dea6", pdf:"#fc4d4d",')
    edit('    // A newly activated editor already has its tab and icon highlighted.', '''    if (!go && !forceOverview && !details.sourceId && Ls[workspace]?.documents().length)
      toolkitPulseWindow(workspace);''')
    edit('cache.size > 384 || cacheLength > 16_000_000','cache.size > 768 || cacheLength > 32_000_000')
    edit('if(widths.size>=1600)','if(widths.size>=3200)')
    edit('if (cache.size>=4) cache.delete(cache.keys().next().value);','if (cache.size>=8) cache.delete(cache.keys().next().value);')
    edit('toolkitPreviewAssets.size > 48','toolkitPreviewAssets.size > 96')
    edit('const limit = 12 * 1024 * 1024;','const limit = 24 * 1024 * 1024;')
    # Never defer persistence. Batch only derived UI while typing, after the next paint.
    edit('  function change(rows,id,field=""){','''  let noteFrame81, noteTimer81;
  function refreshNote81() {
    renderList();buttons();
    const node=graph.querySelector("[aria-current=true]");
    if(node){node.textContent=node.title=label(current);node.setAttribute("aria-label",node.title)}
  }
  function change(rows,id,field=""){''')
    edit('if(field){renderList();buttons();const node=graph.querySelector("[aria-current=true]");if(node){node.textContent=node.title=label(current);node.setAttribute("aria-label",node.title)}}else render();',
         '''cancelAnimationFrame(noteFrame81);clearTimeout(noteTimer81);
    if(field) {
      action("undo").disabled=!undo.length;action("redo").disabled=!redo.length;
      noteFrame81=requestAnimationFrame(()=>{noteTimer81=setTimeout(()=>{if(body.isConnected)refreshNote81()},0)});
    } else render();''')
    return header,bundle
