"""Use anchored ranges and additive selection in editors with peer items."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Selection anchor changed: {old[:120]}')
        bundle = bundle.replace(old, new, 1)

    code = (ROOT / 'toolkit-v059-selection.js').read_text(encoding='utf-8')
    styles = (ROOT / 'toolkit-v059-selection.css').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + styles + '\n</style>\n</head>', 1)
    patch('function xve(t,e){return Wi.create({doc:t,extensions:[ttt(),',
          code + '\nfunction xve(t,e){return Wi.create({doc:t,extensions:[Wi.allowMultipleSelections.of(true),Dt.clickAddsSelectionRange.of(event=>toolkitAdditiveSelection(event)),ttt(),')
    patch('const anchor = event.shiftKey ? zn.state.selection.main.anchor : head;\n    zn.dispatch({selection: {anchor, head}, userEvent: "select.pointer"});',
          'zn.dispatch({selection: toolkitCodeSelectionAt(head, event), userEvent: "select.pointer"});')
    patch('let{doc:a,selection:s}=e.state,{from:l,to:c}=s.main;if(l===c&&i==="keyboard"',
          'let{doc:a,selection:s}=e.state,{from:l,to:c}=s.main;if(s.ranges.length>1)return;if(l===c&&i==="keyboard"')
    patch('async paste(i){let o=t();if(!o)throw new Error("\\xD6ffne zuerst eine Codedatei.");',
          'async paste(i){let o=t();if(!o)throw new Error("\\xD6ffne zuerst eine Codedatei.");if(toolkitCodePasteSelections(e,i))return;')
    patch('let i=!e&&(t.shiftKey||t.ctrlKey||t.metaKey);if($O(n.dataset.id,i),i)return;',
          'let i=!e&&toolkitSelectionModified(t);if(!e)toolkitPresentSelectGesture(n.dataset.id,t);else $O(n.dataset.id);if(i)return;')
    patch('M.addEventListener("click",P=>{!P.shiftKey&&!P.ctrlKey&&!P.metaKey&&na.clear(),$O(w.id,P.shiftKey||P.ctrlKey||P.metaKey)})',
          'M.addEventListener("click",P=>{if(!toolkitSelectionModified(P))na.clear();toolkitPresentSelectGesture(w.id,P,r.map(({object})=>object.id))})')
    patch('if(!r&&(t.shiftKey||t.ctrlKey||t.metaKey||Re.extendSelection)){n&&F1(n,!0),mA=null,t.preventDefault();return}Re.selected.includes(n)||F1(n);',
          'if(!r&&(toolkitSelectionModified(t)||Re.extendSelection)){if(n)toolkitDesignSelectGesture(n,t);mA=null;t.preventDefault();return}if(!r)toolkitRememberSelectionAnchor(Re,Re.document.artboardId,n);Re.selected.includes(n)||F1(n);')
    patch('s==="select"?F1(a,i.shiftKey||i.ctrlKey||i.metaKey||Re.extendSelection)',
          's==="select"?toolkitDesignSelectGesture(a,i)')
    patch('function Qk(t,e=Ue.time,n=!1){El();\n    const isolated = !n && toolkitIsolatedCanvasMember(Ue,t?.id);',
          'function Qk(t,e=Ue.time,n=!1,range=null){El();\n    const isolated = !n && !range && toolkitIsolatedCanvasMember(Ue,t?.id);')
    patch('o=n?r.includes(t?.id)?r.filter(a=>!i.includes(a)):[...new Set([...r,...i])]:i;Ue.selectedId=',
          'o=range??(n?r.includes(t?.id)?r.filter(a=>!i.includes(a)):[...new Set([...r,...i])]:i);Ue.selectedId=')
    patch('u.addEventListener("click",h=>Qk(a,Ue.time,h.shiftKey||h.ctrlKey||h.metaKey))',
          'u.addEventListener("click",h=>toolkitMotionSelectGesture(a,h))')
    patch('if(!a&&(i.shiftKey||i.ctrlKey||i.metaKey)){Qk(s,Ue.time,!0);return}if(Bf().includes(s)||Qk(s),!s)return;',
          'if(!a&&toolkitSelectionModified(i)){if(s)toolkitMotionSelectGesture(s,i);return}if(!a)toolkitRememberSelectionAnchor(Ue,null,s?.id);if(Bf().includes(s)||Qk(s),!s)return;')
    patch('h.addEventListener("click",()=>cA(s.id)),h.addEventListener("dblclick",()=>_at(s.id)),l.addEventListener("contextmenu",',
          'toolkitBindReferenceSelection(l,s.id,r);h.addEventListener("click",()=>cA(s.id)),h.addEventListener("dblclick",()=>_at(s.id)),l.addEventListener("contextmenu",')
    patch('function gv(t){if(!Be||t<0||t>=z1())return;Be.page!==t&&LY()',
          'function gv(t,preserveSelection=false){if(!Be||t<0||t>=z1())return;if(!preserveSelection)toolkitResetPdfPageSelection(t);Be.page!==t&&LY()')
    patch('u.innerHTML=_t("file-text"),c.append(u,document.createTextNode(String(a+1))),c.addEventListener("click",()=>gv(a))',
          'u.innerHTML=_t("file-text"),c.append(u,document.createTextNode(String(a+1))),c.addEventListener("click",event=>toolkitPdfPageGesture(a,event))')
    patch('d.preventDefault(),gv(h),e.querySelector(',
          'd.preventDefault(),toolkitPdfPageGesture(h,d),e.querySelector(')
    patch('a.removeAttribute("aria-current");return}Dke=i,Ike=o,AY?.disconnect()',
          'a.removeAttribute("aria-current");toolkitPaintPdfPageSelection(e);return}Dke=i,Ike=o,AY?.disconnect()')
    patch('vv.has(s.source)?zke(u,vv.get(s.source)):AY?.observe(u)}}function zke(t,e){',
          'vv.has(s.source)?zke(u,vv.get(s.source)):AY?.observe(u)}toolkitPaintPdfPageSelection(e)}function zke(t,e){')
    start = bundle.index('function Hlt(t){')
    end = bundle.index('function gv(t,preserveSelection', start)
    bundle = bundle[:start] + bundle[end:]
    patch('Pe("pdf-prev").disabled=Pe("pdf-move-up").disabled=!Be||e<1,Pe("pdf-next").disabled=Pe("pdf-move-down").disabled=!Be||e>=t-1,Pe("pdf-remove-page").disabled=t<2',
          'Pe("pdf-prev").disabled=!Be||e<1,Pe("pdf-next").disabled=!Be||e>=t-1,toolkitPdfPageActions()')
    patch('for(let[c,u]of[["pdf-rotate-left",-90],["pdf-rotate",90]])r(c,()=>{ic(()=>{Di().rotation=Ty(Di().rotation+u)},{pages:!0}),Bn("Seite um 90\\xB0 nach "+(u<0?"links":"rechts")+" gedreht.")});',
          'for(let[c,u]of[["pdf-rotate-left",-90],["pdf-rotate",90]])r(c,()=>toolkitRotatePdfPages(u));')
    patch('i.value=String(t.page+1),o.textContent=e===1?',
          'i.value=toolkitPdfExtractSelection(),o.textContent=e===1?')
    patch('if (organiser) items.push(...organiser.fileItems(record, main));',
          '''if (organiser) {
    toolkitBindLocalFileSelection(row, main, record.id);
    items.push(...organiser.fileItems(record, main), {icon:"package", label:"ZIP-Export", action:() =>
      toolkitOpenDocumentsZip(organiser, main, toolkitLocalDocumentSelection(record.id) ?? [record.id]).catch(error=>status(error.message))});
  }''')
    patch('zip.addEventListener("click",()=>toolkitOpenDocumentsZip(m,zip).catch',
          'zip.addEventListener("click",()=>toolkitOpenDocumentsZip(m,zip,toolkitLocalDocumentSelection()).catch')
    patch('const activate = () => selection ? selection.change([file.id], !selection.includes(file.id)) : onFile?.(file);',
          'const activate = event => selection ? toolkitZipFileGesture(list,selection,file.id,event) : onFile?.(file);')
    patch('input.onchange = () => selection.change(ids, input.checked);',
          '''input.onchange = () => selection.change(ids, input.checked);
      if (key.startsWith("file:")) input.onclick = event => {
        if (event.shiftKey && !event.altKey) {
          event.preventDefault();
          toolkitZipFileGesture(list,selection,ids[0],event);
        } else toolkitRememberSelectionAnchor(list, null, ids[0]);
      };''')
    patch('rename: (id, value) => names.set(id, value),\n    change(ids, selected) {',
          '''rename: (id, value) => names.set(id, value),
    setVisibleSelection(visible, selected) {
      if (busy) return;
      for (const id of visible) include.delete(id);
      for (const id of selected) include.add(id);
      draw();
    },
    change(ids, selected) {''')
    patch('return toolkitPdfBindLinkedMark(s,t,o),zlt(s,o,qC,Kk,',
          'return toolkitBindPdfAnnotationSelection(s,t,o),toolkitPdfBindLinkedMark(s,t,o),zlt(s,o,qC,Kk,')
    patch('s.setAttribute(a?"data-selected":"aria-pressed",String(o.id===Be.marked))',
          's.setAttribute(a?"data-selected":"aria-pressed",String(toolkitPdfAnnotationSelected(o.id)))')
    patch('function EY(t,e=!0){if(Be.marked=t,e&&bv(!0)',
          'function EY(t,e=!0,preserveSelection=false){if(!preserveSelection&&Di())toolkitPdfAnnotationSelections.delete(Di());if(Be.marked=t,e&&bv(!0)')
    patch('String(n.dataset.markId===t));toolkitPdfPaintLinkedGroup(Di()),Yk()',
          'String(toolkitPdfAnnotationSelected(n.dataset.markId)));toolkitPdfPaintLinkedGroup(Di()),Yk()')
    patch('h.setAttribute("aria-pressed",String(u.id===Be.marked)),h.addEventListener("click",()=>{EY(u.id),Dr?',
          'h.dataset.annotationId=u.id,h.setAttribute("aria-pressed",String(toolkitPdfAnnotationSelected(u.id))),h.addEventListener("click",event=>{if(toolkitPdfAnnotationGesture(u.id,event)){Pe("pdf-mark-list").querySelector(`[data-annotation-id="${CSS.escape(u.id)}"]`)?.focus({preventScroll:true});return}EY(u.id),Dr?')
    patch('Pe("pdf-mark-remove").setAttribute("aria-label",l),Pe("pdf-mark-remove").title=l;',
          'const selectedCount=toolkitPdfSelectedAnnotations().length;if(selectedCount>1)l=selectedCount+" Anmerkungen löschen";Pe("pdf-mark-remove").setAttribute("aria-label",l),Pe("pdf-mark-remove").title=l;')
    patch('r("pdf-mark-remove",()=>{let c=Hu();c&&(ic(()=>{Di().marks=Di().marks.filter(u=>u!==c),Be.marked=null}),Bn(c.kind==="image"?"Bild gel\\xF6scht.":"Anmerkung gel\\xF6scht."))})',
          'r("pdf-mark-remove",toolkitRemovePdfSelectedAnnotations)')
    patch('target:Di,all:()=>Di().marks,selection:()=>Hu()?[Hu()]:[],',
          'target:Di,all:()=>Di().marks,selection:toolkitPdfSelectedAnnotations,')
    return header, bundle
