"""Connect Writer and Code input improvements to the existing editors."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single Writer input anchor: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    header = replace(header, '</head>', '<style>\n' +
                     (ROOT / 'toolkit-v046-writer-input.css').read_text(encoding='utf-8') + '\n' +
                     (ROOT / 'toolkit-v052-writer.css').read_text(encoding='utf-8') + '\n</style>\n</head>')
    header = replace(header, '<select id="writer-block" aria-label="Absatzformat">', '''<button type="button" id="toolkit-writer-format" aria-label="Absatzformat: Standard" aria-haspopup="menu" aria-expanded="false" aria-controls="toolkit-writer-formats"><span>Standard</span><span data-ui-icon="chevron-down" aria-hidden="true"></span></button>
        <select id="writer-block" aria-label="Absatzformat" hidden>''')
    header = replace(header, '<label>Sprache <select id="writer-language">', '''<button type="button" id="toolkit-writer-autoheadings" data-ui-icon="heading" aria-pressed="false" title="Erkennt kurze Abschnittstitel beim Absatzwechsel">Überschriften erkennen</button>
      <label>Sprache <select id="writer-language">''')
    anchor = 'function jot(t){'
    bundle = replace(bundle, anchor, '\n'.join((ROOT / file).read_text(encoding='utf-8') for file in (
        'toolkit-v046-writer-input.js', 'toolkit-v050-writer-interaction.js', 'toolkit-v051-writer-performance.js', 'toolkit-v052-writer.js')) + '\n' + anchor)
    line_mapper_start = bundle.index('function Nen(t,e,n,r){')
    line_mapper_end = bundle.index('function Fen(', line_mapper_start)
    bundle = bundle[:line_mapper_start] + 'function Nen(t,e,n,r){return toolkitWriterVisualLines(t,e,n,r)}' + bundle[line_mapper_end:]
    bundle = replace(bundle, 'x(Q.pos,Q.top,!0)', 'x(Q.position(),Q.top,!0)')
    bundle = replace(bundle, 'try{let j=a.getBoundingClientRect().top;o.state.doc.forEach((O,T)=>{let M=o.nodeDOM(T);',
        'try{let j=a.getBoundingClientRect().top;const blocks=toolkitWriterPageBlockElements(o);'
        'o.state.doc.forEach((O,T,index)=>{const rendered=blocks?.[index];'
        'let M=rendered&&rendered.matches("p,h1,h2,h3,h4,h5,h6,pre")&&O.isTextblock?rendered:o.nodeDOM(T);')
    bundle = replace(bundle, 'onUpdate:()=>{av?.changed(a),_B(a),a===De&&Kot()},onSelectionUpdate:()=>{a===De&&(pC(),Zot())}',
        'onUpdate:({transaction})=>{av?.changed(a),_B(a),a===De&&toolkitWriterQueueDetails(a,transaction)},'
        'onSelectionUpdate:({transaction})=>{if(a===De){if(!transaction.docChanged)toolkitWriterQueueToolbar(a);toolkitWriterSelectionChanged(a)}}')
    bundle = replace(bundle, 'function Kot(){aA(),De.words=', 'function Kot(){toolkitWriterCancelDetailWork();toolkitWriterCancelToolbar();aA(),De.words=')
    bundle = replace(bundle, 'let m=new Set,g=new Set;De.editor.state.doc.nodesBetween(i.from,i.to,(w,b)=>{if(!w.isText||m.size>1&&g.size>1)return;let v=l(b+1);m.add(v.fontFamily),g.add(v.fontSize)}),m.size>1&&(n.value="",n.placeholder="Gemischt"),g.size>1&&(r.value="",r.placeholder="Gemischt")',
        'const mixed=toolkitWriterFontDifferences(De.editor,i.from,i.to);mixed.family&&(n.value="",n.placeholder="Gemischt"),mixed.size&&(r.value="",r.placeholder="Gemischt")')
    bundle = replace(bundle, '''aa.querySelector('[data-cmd="'+m+'"]').setAttribute("aria-pressed",String(De.editor.isActive(g)))''',
        '''toolkitWriterSetAttribute(aa.querySelector('[data-cmd="'+m+'"]'),"aria-pressed",String(De.editor.isActive(g)))''')
    bundle = replace(bundle, '''aa.querySelector('[data-cmd="'+m+'"]').setAttribute("aria-pressed",String(g===m))''',
        '''toolkitWriterSetAttribute(aa.querySelector('[data-cmd="'+m+'"]'),"aria-pressed",String(g===m))''')
    bundle = replace(bundle, 'n.textContent=t?t+" von "+e+" W\\xF6rtern":"W\\xF6rter: "+e,n.setAttribute("aria-label",n.textContent+", Statistik \\xF6ffnen");',
        'const count=t?t+" von "+e+" W\\xF6rtern":"W\\xF6rter: "+e;if(n.textContent!==count)n.textContent=count;toolkitWriterSetAttribute(n,"aria-label",count+", Statistik \\xF6ffnen");')
    bundle = replace(bundle, '''ft("writer-outline-items").querySelector('[aria-current="location"]')?.removeAttribute("aria-current"),i[r]?.setAttribute("aria-current","location")''',
        '''const current=ft("writer-outline-items").querySelector('[aria-current="location"]');if(current!==i[r]){current?.removeAttribute("aria-current");i[r]?.setAttribute("aria-current","location")}''')
    header = replace(header, '<label>Textumbruch <select id="writer-image-wrap">', '''<div class="toolkit-writer-wrap-control">
      <button type="button" id="toolkit-writer-wrap" aria-haspopup="menu" aria-expanded="false" aria-controls="toolkit-writer-wrap-menu">
        <span data-ui-icon="wrap-text" aria-hidden="true"></span><span>Textumbruch</span><span data-ui-icon="chevron-down" aria-hidden="true"></span>
      </button>
      <select id="writer-image-wrap" aria-label="Textumbruch" hidden>''')
    header = replace(header, '</select></label>\n      <label>Drehung <input id="writer-image-rotation"', '</select></div>\n      <label>Drehung <input id="writer-image-rotation"')
    bundle = replace(bundle, '.map(t=>[t,{default:null,rendered:!1}]))}]}),ir.create({name:"writerDataLink"',
        '.map(t=>[t,toolkitWriterSourceAttributes(t)]))},{types:["paragraph"],attributes:{sourceGeometry:toolkitWriterSourceAttributes("sourceGeometry")}}]}),ir.create({name:"writerDataLink"')
    bundle = replace(bundle, 'let r=Gu(n),i=["image","table"].includes(t.type)&&qm(n.dataLink);',
        '''let r=Gu(n),i=["image","table"].includes(t.type)&&qm(n.dataLink);
        const sourceGeometry=t.type==="paragraph"&&r.group&&r.captionFor&&toolkitWriterSourceGeometry(n.sourceGeometry);
        if(sourceGeometry)r.sourceGeometry=sourceGeometry;''')
    bundle = replace(bundle, 'r.dataset.imageWrap=u.wrap||"flow"}s(e.attrs);',
        '''r.dataset.imageWrap=u.wrap||"flow";
          const identity = toolkitWriterSourceIdent(u.objectId);
          if (identity) {
            r.dataset.writerObject = identity;
            r.style.setProperty("anchor-name", "--writer-source-" + identity);
          } else delete r.dataset.writerObject;
          if (u.group) r.dataset.writerGroup = u.group;
          else delete r.dataset.writerGroup;
        }s(e.attrs);
        r.addEventListener("toolkit:writer-image-preview", event => {
          if (a) return;
          const position = n();
          if (position == null) return;
          s(event.detail ? toolkitWriterImageAttrs(t.view, e, position, event.detail) : e.attrs);
        });''')
    bundle = replace(bundle, 'function l(){a=null,s(e.attrs)}function c(u){let d={x:(u.clientX-a.start.x)/a.zoom',
        'function l(){toolkitWriterRestoreIsolatedImage(a?.hold);a=null,s(e.attrs)}function c(u){let d={x:(u.clientX-a.start.x)/a.zoom')
    bundle = replace(bundle, 'zoom:p,handle:u.target.closest("[data-grip]")?.dataset.grip,center:{x:h.left+h.width/2',
        'zoom:p,hold:u.target.closest("[data-grip]")?null:toolkitWriterStartIsolatedImage(t.view,e,r,p),handle:u.target.closest("[data-grip]")?.dataset.grip,center:{x:h.left+h.width/2')
    bundle = replace(bundle, 'r.addEventListener("pointermove",u=>{a?.id!==u.pointerId||!a.moved&&Math.hypot(u.clientX-a.start.x,u.clientY-a.start.y)<3||(a.moved=!0,s(c(u)))}),r.addEventListener("pointerup",u=>{if(a?.id!==u.pointerId)return;let d=a.moved?c(u):null,h=n();if(l(),d&&h!=null){let f=jo(t.state.tr).setNodeMarkup(h,void 0,d);',
        '''r.addEventListener("pointermove",u=>{
          if(a?.id!==u.pointerId||!a.moved&&Math.hypot(u.clientX-a.start.x,u.clientY-a.start.y)<3)return;
          a.moved=!0;const image=c(u);s(image);toolkitWriterHoldIsolatedImage(a.hold,image);toolkitWriterQueueGroupFrame();
        }),r.addEventListener("pointerup",u=>{
          if(a?.id!==u.pointerId)return;
          let d=a.moved?c(u):null,h=n(),hold=a.hold;
          if(d&&hold)toolkitWriterHoldIsolatedImage(hold,d);
          if(l(),d&&h!=null){let f=jo(t.state.tr).setNodeMarkup(h,void 0,d);toolkitWriterCommitIsolatedImage(f,hold,d);''')
    bundle = replace(bundle, 'contextmenu:(l,c)=>Uen(a,l,c),dblclick:(l,c)=>{',
        'contextmenu:(l,c)=>Uen(a,l,c),dblclick:(l,c)=>{if(toolkitWriterSourceInteraction(a,l,c))return!0;')
    bundle = replace(bundle, 'function s(){i.matches(":popover-open")&&i.hidePopover(),t.setAttribute("aria-expanded","false"),t.removeAttribute("aria-activedescendant"),o=-1}',
        'function s(){toolkitWriterPreviewTypography(t,"");i.matches(":popover-open")&&i.hidePopover(),t.setAttribute("aria-expanded","false"),t.removeAttribute("aria-activedescendant"),o=-1}')
    bundle = replace(bundle, 'a.length&&l((o+(d.key==="ArrowDown"?1:-1)+a.length)%a.length)',
        'a.length&&(l((o+(d.key==="ArrowDown"?1:-1)+a.length)%a.length),toolkitWriterPreviewTypography(t,a[o]?.value))')
    bundle = replace(bundle, 'return i.addEventListener("pointerdown",d=>d.preventDefault()),i.addEventListener("click",d=>{let h=d.target.closest("[data-type-index]")',
        '''return i.addEventListener("pointerover",event=>{
          const choice=event.target.closest("[data-type-index]");
          if(choice&&!choice.contains(event.relatedTarget))toolkitWriterPreviewTypography(t,a[Number(choice.dataset.typeIndex)]?.value);
        }),i.addEventListener("pointerleave",()=>toolkitWriterPreviewTypography(t,"")),
        i.addEventListener("pointerdown",d=>d.preventDefault()),i.addEventListener("click",d=>{let h=d.target.closest("[data-type-index]")''')
    bundle = replace(bundle, 'function iA(t){kh=Math.round(ra(t,100,35,200)),TZ()}', 'function iA(t,point){toolkitWriterZoomAt(Math.round(ra(t,100,35,200)),point)}')
    bundle = replace(bundle, 'iA(o.direction===0?100:kh+o.direction*10)', 'iA(o.direction===0?100:kh+o.direction*10,o.point)')
    bundle = replace(bundle, 'function Wke(t){let e=act();', 'function Wke(t,point){let e=act();')
    bundle = replace(bundle, 'new CustomEvent("kulinna:zoom",{detail:{direction:t},cancelable:!0}))}function sct',
        'new CustomEvent("kulinna:zoom",{detail:{direction:t,point},cancelable:!0}))}function sct')
    bundle = replace(bundle, 'Wke(e.deltaY<0?1:-1)&&(e.preventDefault(),t=n)',
        'Wke(e.deltaY<0?1:-1,{x:e.clientX,y:e.clientY})&&(e.preventDefault(),t=n)')
    bundle = replace(bundle, 'n.style.backgroundColor=t.value,e.disabled=t.disabled',
                     'toolkitWriterPaintColorIcon(t,n),e.disabled=t.disabled')
    bundle = replace(bundle, 'let p=document.createElement("div");p.className="palette-tones",i.append(a,p,s);',
        'let p=document.createElement("div");p.className="palette-tones",i.append(a,p,s);const paletteHover=toolkitBindPaletteHover(i,a,p,t,j);')
    bundle = replace(bundle, 'k=T=>{e.setAttribute("aria-expanded",String(T));',
        'k=T=>{paletteHover(T);e.setAttribute("aria-expanded",String(T));')
    bundle = replace(bundle, 'for(let T of["pointerover","focusin"])a.addEventListener(T,M=>{let P=M.target.closest(".palette-swatch");P&&j(P.dataset.color)});',
        '')
    bundle = replace(bundle, 'let f=s===1?a.accent:s?a.secondary??a.accent:a.color;',
                     'let f=toolkitWriterFormatColor(De.settings,s?String(s):De.editor.isActive("blockquote")?"quote":"p",s===1?a.accent:s?a.secondary??a.accent:a.color);')
    bundle = replace(bundle, 'props:{decorations(t){let e=Ok.getState(t);', 'view:toolkitWatchWriterSearchContrast,props:{decorations(t){let e=Ok.getState(t);')
    bundle = replace(bundle, 'installToolkitDocumentRowPreviews();',
                     'installToolkitWriterInput();toolkitInstallWriterPageParts();installToolkitDocumentRowPreviews();')
    bundle = replace(bundle, '...typeof t.latexDraft=="string"&&{latexDraft:t.latexDraft},',
                     'autoHeadings:t.autoHeadings===true,...typeof t.latexDraft=="string"&&{latexDraft:t.latexDraft},')
    bundle = replace(bundle, 'extensions:[...hot(),toolkitCommentWriterHistory()]',
                     'extensions:[...hot(),toolkitCommentWriterHistory(),toolkitWriterInputExtension(a)]')
    bundle = replace(bundle, 'i.setSelection(tn.near(i.doc.resolve(o),1)),i.scrollIntoView()',
                     'i.setSelection(tn.near(i.doc.resolve(o),1)),i.setMeta("toolkit-writer-page-break",true),i.scrollIntoView()')
    bundle = replace(bundle, 'function L0(){aa.hidden||(aA(),De?.editor.commands.focus())}',
                     'function L0(){aa.hidden||(aA(),De?.editor.view.focus())}')
    bundle = replace(bundle, 'GP(De.paper),De.scrollTop=fC.scrollTop,De.scrollLeft=fC.scrollLeft',
                     'GP(De.paper),toolkitWriterRememberViewport(De)')
    bundle = replace(bundle, 'fC.scrollTo(t.scrollLeft,t.scrollTop),e&&L0()',
                     'toolkitWriterQueueViewport(t),e&&L0()')
    bundle = replace(bundle, 'cVe(De))}))', 'cVe(De),toolkitWriterAfterLayout(De))}))')
    bundle = replace(bundle, 'e.paragraphStyles.some(r=>r.id===n)?n:"p"}function PZ',
                     'e.paragraphStyles.some(r=>r.id===n)?n:"p";toolkitWriterFormatLabel(t,e)}function PZ')
    bundle = replace(bundle, 'n.scrollTop=zn.scrollDOM.scrollTop,n.scrollLeft=zn.scrollDOM.scrollLeft',
                     'toolkitCodeRememberViewport(n)')
    bundle = replace(bundle, 't.wrapper.scrollIntoView({block:"nearest",inline:"nearest"}),requestAnimationFrame(()=>{nt===t&&(zn.scrollDOM.scrollTop=t.scrollTop,zn.scrollDOM.scrollLeft=t.scrollLeft)})',
                     't.wrapper.scrollIntoView({block:"nearest",inline:"nearest"}),toolkitCodeQueueViewport(t)')
    return header, bundle
