"""One draggable value, no duplicate sliders and no browser steppers."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError("Numeric control hook "+repr(key))
        bundle=bundle.replace(key,replacement,1)

    # Keep the original three controls, so editor-specific zoom/reset logic
    # and focus order do not change. No range element or observer per editor.
    start=bundle.index("  for(const g of document.querySelectorAll('.toolkit-footer-zoom')){",bundle.index("function installControls125(){"))
    end=bundle.index("  function descriptor(node){",start)
    bundle=bundle[:start]+LEVELS+bundle[end:]
    edit("function installControls125(){","function installNumberControls128(){")
    edit("  installControls125();","  installNumberControls128();")
    edit('    shortcut.textContent = percent + " %";','''    shortcut.dataset.toolkitNoIcon = "";
    shortcut.textContent = percent + " %";''')
    edit('  field.value = visible || toolkitWorkspaceZoomLevels.get(area) || 100;',
         '''  const fit = area === "design" && Re ? Math.round(Re.zoom ?? elt()*100) : null;
  field.value = Math.max(25,Math.min(400,visible || fit || toolkitWorkspaceZoomLevels.get(area) || 100));''')
    edit("if(!e.isPrimary||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||drag)return;",
         "if(!e.isPrimary||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||drag)return;")
    edit("return {node,zoom:true,start,min:25,max:400,step:1,area:act()};",
         "return {node,zoom:true,start,min:25,max:400,step:1,area:act(),fit:act()==='design'&&Re?.zoom===null};")
    edit("if(cancel){cancelAnimationFrame(d.frame);update(d,d.start)}else flush(d);",
         "if(cancel){cancelAnimationFrame(d.frame);if(d.fit&&act()===d.area)Wke(0);else update(d,d.start)}else flush(d);")
    # 'numeric' can also mean a postcode, a reference or a one-time code.
    # Limit numeric text inputs to dedicated number controls in Toolkit.
    edit("const fields='input:is([type=number],[inputmode=decimal],[inputmode=numeric])';",
         "const fields='input:is([type=number],[inputmode=decimal],#pdf-jump-page)';")
    # This mini-map already has a line field, keyboard jump and a clickable
    # canvas. Keep the viewport marker but remove the duplicate range.
    start=bundle.index('      const slider = add("input");\n      slider.type = "range";')
    end=bundle.index('      const seek = n => go(nt,zn.state.doc.line(n).from);',start)
    bundle=bundle[:start]+bundle[end:]
    edit('      slider.oninput = () => { seek(+slider.value); slider.focus(); };','')
    edit('''        slider.max = String(doc.lines);
        slider.value = String(doc.lineAt(zn.state.selection.main.head).number);
        line.max = slider.max;
        if (document.activeElement !== line) line.value = slider.value;''','''        const currentLine=doc.lineAt(zn.state.selection.main.head).number;
        line.max = String(doc.lines);
        if (document.activeElement !== line) line.value = String(currentLine);''')
    edit('ctx.fillRect(0,(+slider.value-1)*640/doc.lines,300,5);',
         'ctx.fillRect(0,(currentLine-1)*640/doc.lines,300,5);')
    # Remove range styling, including its obsolete narrow-window breakpoint.
    start=header.index('  html body .toolkit-footer-zoom input[data-scale125]{')
    end=header.index('  html body :is(.app-ribbon-tabs,.slides-ribbon-tabs',start)
    header=header[:start]+CSS+header[end:]
    header=header.replace('''  @media (max-width:970px){
    html body .toolkit-footer-zoom input[data-scale125]{display:none!important}
  }
''','').replace('  html body .toolkit-footer-zoom>button:nth-child(3){order:4}\n','')
    header=header.replace(':is(input[type=number],input[inputmode=decimal],input[inputmode=numeric]):not(:disabled,[readonly]),',
                          ':is(input[type=number],input[inputmode=decimal],#pdf-jump-page):not(:disabled,[readonly]),')
    return header,bundle

LEVELS="""
  const level128='.toolkit-footer-zoom > button:nth-child(2)';
  for(const level of document.querySelectorAll(level128)){
    level.dataset.toolkitNoIcon='';
    level.title='Ziehen oder Pfeiltasten zum Zoomen · Klick zum Zurücksetzen · Rechtsklick für Stufen';
    level.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowDown ArrowUp Home End Shift+F10');
    const describe=()=>level.setAttribute('aria-description',zoomValue(level)+' Prozent. Pfeiltasten ändern den Zoom. Umschalt + F10 öffnet die Zoomstufen.');
    level.addEventListener('focus',describe);
    level.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.isComposing||drag)return;
      const d=descriptor(level);
      if(!d)return;
      const goal=({ArrowLeft:d.start-1,ArrowDown:d.start-1,ArrowRight:d.start+1,
        ArrowUp:d.start+1,Home:d.min,End:d.max})[event.key];
      if(!Number.isFinite(goal))return;
      event.preventDefault();event.stopPropagation();
      update(d,Math.max(d.min,Math.min(d.max,goal)));
      requestAnimationFrame(describe);
    });
  }
"""
CSS="""
  html body input[type=number] {
    -moz-appearance:textfield!important;
    appearance:textfield!important;
  }
  html body input[type=number]::-webkit-inner-spin-button,
  html body input[type=number]::-webkit-outer-spin-button {
    -webkit-appearance:none!important;
    margin:0!important;
    display:none!important;
  }
  html body .toolkit-direct-zoom {
    box-sizing:border-box!important;
    max-inline-size:calc(100vw - 4 * var(--x))!important;
    max-block-size:calc(100dvh - 4 * var(--x))!important;
    overflow:auto!important;overscroll-behavior:contain;
  }
  html body .toolkit-direct-zoom :is(form,label,input,button,.dialog-actions,.toolkit-direct-zoom-presets) {
    box-sizing:border-box;min-inline-size:0!important;max-inline-size:100%!important;
  }
  html body .toolkit-direct-zoom .toolkit-direct-zoom-presets {
    display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--x);
    margin-block-start:calc(1.5 * var(--x))!important;
  }
  html body .toolkit-direct-zoom-presets button {
    justify-content:center!important;white-space:nowrap!important;padding-inline:var(--x)!important;
  }
  html body .toolkit-direct-zoom .dialog-actions {flex-wrap:wrap!important}
  @media(max-width:480px),(max-height:420px) {
    html body .toolkit-direct-zoom {padding:calc(2 * var(--x))!important}
    html body .toolkit-direct-zoom form {gap:var(--x)!important}
    html body .toolkit-direct-zoom .dialog-actions button {flex:1 1 7rem!important}
  }
"""
