"""Persist PDF opening zoom and reduce work when editing Data cells."""

from pathlib import Path


def insert_once(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"PDF/Data patch anchor changed: {old}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    zoom_start = '<select id="pdf-zoom" aria-label="PDF-Zoom" data-pdf-needs-document disabled>'
    options_start = header.index(zoom_start) + len(zoom_start)
    options_end = header.index('</select>', options_start)
    options = header[options_start:options_end]
    reset_button = '<button type="button" data-zoom="0" data-pdf-needs-document disabled data-ui-icon="rotate-ccw">Zoom zurücksetzen</button>'
    opening_zoom = (
        '<label class="pdf-zoom-label">Zoom beim Öffnen '
        f'<select id="toolkit-pdf-opening-zoom">{options}</select></label>'
    )
    header = insert_once(header, reset_button, reset_button + "\n      " + opening_zoom)

    marker = 'function eb(t,{resolveSheet:e,formulaCache:n}={}){'
    source = Path(__file__).with_name("toolkit-v056-pdf-data.js").read_text(encoding="utf-8")
    bundle = insert_once(bundle, marker, "\n" + source + "\n" + marker)
    bundle = insert_once(bundle, 'page:n.page??0,zoom:n.zoom??"1",marked:null',
                         'page:n.page??0,zoom:n.zoom??toolkitPdfOpeningZoom(),marked:null')
    bundle = insert_once(
        bundle,
        'Pe("pdf-zoom").value=Be?.zoom??"1";',
        'Pe("pdf-zoom").value=toolkitZoomSelectOption(Pe("pdf-zoom"),Be?.zoom??"1");'
        'document.getElementById("toolkit-pdf-opening-zoom").value=toolkitPdfOpeningZoom();',
    )
    bundle = insert_once(
        bundle,
        'Pe("pdf-zoom").addEventListener("change",c=>s(c.target.value))',
        'toolkitBindPdfOpeningZoom(),Pe("pdf-zoom").addEventListener("change",c=>s(c.target.value))',
    )
    bundle = insert_once(bundle, 'lg(LOe(h.slice(1)),read)', 'lg(toolkitDataParsedFormula(h.slice(1)),read)')
    bundle = insert_once(bundle, 'n.length&&Fu(t,{cells:n})}function _ye()',
                         'if(!n.length)return false;Fu(t,{cells:n});return true}function _ye()')
    bundle = insert_once(
        bundle,
        'i.hidden=!0,t&&zk(e,[{row:n,column:r,raw:o}]),e===ve&&$B()',
        'i.hidden=!0;const changed=t&&zk(e,[{row:n,column:r,raw:o}]);if(!changed&&e===ve)$B()',
    )
    return header, bundle
