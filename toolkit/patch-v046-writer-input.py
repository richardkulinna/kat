"""Connect Writer and Code input improvements to the existing editors."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single Writer input anchor: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    header = replace(header, '</head>', '<style>\n' +
                     (ROOT / 'toolkit-v046-writer-input.css').read_text(encoding='utf-8') + '\n</style>\n</head>')
    header = replace(header, '<select id="writer-block" aria-label="Absatzformat">', '''<button type="button" id="toolkit-writer-format" aria-label="Absatzformat: Standard" aria-haspopup="menu" aria-expanded="false" aria-controls="toolkit-writer-formats"><span>Standard</span><span data-ui-icon="chevron-down" aria-hidden="true"></span></button>
        <select id="writer-block" aria-label="Absatzformat" hidden>''')
    header = replace(header, '<label>Sprache <select id="writer-language">', '''<button type="button" id="toolkit-writer-autoheadings" data-ui-icon="heading" aria-pressed="false" title="Erkennt kurze Abschnittstitel beim Absatzwechsel">Überschriften erkennen</button>
      <label>Sprache <select id="writer-language">''')
    anchor = 'function jot(t){'
    bundle = replace(bundle, anchor, (ROOT / 'toolkit-v046-writer-input.js').read_text(encoding='utf-8') + '\n' + anchor)
    bundle = replace(bundle, 'n.style.backgroundColor=t.value,e.disabled=t.disabled',
                     'toolkitWriterPaintColorIcon(t,n),e.disabled=t.disabled')
    bundle = replace(bundle, 'let f=s===1?a.accent:s?a.secondary??a.accent:a.color;',
                     'let f=toolkitWriterFormatColor(De.settings,s?String(s):De.editor.isActive("blockquote")?"quote":"p",s===1?a.accent:s?a.secondary??a.accent:a.color);')
    bundle = replace(bundle, 'installToolkitDocumentRowPreviews();', 'installToolkitWriterInput();installToolkitDocumentRowPreviews();')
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
    bundle = replace(bundle, 'a===De&&(pC(),Zot())', 'a===De&&(pC(),Zot(),toolkitWriterSelectionChanged(a))')
    bundle = replace(bundle, 'e.paragraphStyles.some(r=>r.id===n)?n:"p"}function PZ',
                     'e.paragraphStyles.some(r=>r.id===n)?n:"p";toolkitWriterFormatLabel(t,e)}function PZ')
    bundle = replace(bundle, 'n.scrollTop=zn.scrollDOM.scrollTop,n.scrollLeft=zn.scrollDOM.scrollLeft',
                     'toolkitCodeRememberViewport(n)')
    bundle = replace(bundle, 't.wrapper.scrollIntoView({block:"nearest",inline:"nearest"}),requestAnimationFrame(()=>{nt===t&&(zn.scrollDOM.scrollTop=t.scrollTop,zn.scrollDOM.scrollLeft=t.scrollLeft)})',
                     't.wrapper.scrollIntoView({block:"nearest",inline:"nearest"}),toolkitCodeQueueViewport(t)')
    return header, bundle
