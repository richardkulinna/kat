"""Add reusable, app-specific Standards and editable table formatting."""

from html import escape
from pathlib import Path

ROOT = Path(__file__).parent

APPS = {
    "writer": "Write", "slides": "Present", "data": "Data", "text": "Code",
    "design": "Design", "motion": "Motion", "pdf": "PDF", "references": "References", "invoice-template": "Rechnungen",
}
SIDES = {"top": "Oben", "right": "Rechts", "bottom": "Unten", "left": "Links"}


def select_options(options):
    return "".join(f'<option value="{value}">{escape(label)}</option>' for value, label in options)


def table_fields(app):
    prefix = f"table-{app}-"
    header_values = select_options([("brand", "App-Akzent"), ("custom", "Eigene Farbe"), ("none", "Keine Füllung")])
    line_values = select_options([("solid", "Durchgezogen"), ("dotted", "Gepunktet"), ("dashed", "Gestrichelt"), ("none", "Keine Linie")])
    borders = "".join(f"""
        <div class="standards-table-border">
          <span>{label}</span>
          <select name="{prefix}{side}-style" aria-label="Linienstil {label.lower()}">{line_values}</select>
          <input type="number" name="{prefix}{side}-width" min=".25" max="12" step=".25" aria-label="Linienstärke {label.lower()} in px">
          <input type="color" name="{prefix}{side}-color" aria-label="Linienfarbe {label.lower()}">
        </div>""" for side, label in SIDES.items())
    stripe_fields = "".join(f"""
        <div class="standards-table-color">
          <label><input type="checkbox" name="{prefix}{key}-on">{label} einfärben</label>
          <input type="color" name="{prefix}{key}" aria-label="Farbe für {label.lower()}">
        </div>""" for key, label in [("first", "Ungerade Datenzeilen"), ("second", "Gerade Datenzeilen")])
    return f"""
      <div class="standards-table-app" data-table-app-settings="{app}"{'' if app == 'writer' else ' hidden'}>
        <div class="standards-table-header">
          <label>Kopfzeile <select name="{prefix}header">{header_values}</select></label>
          <label>Eigene Kopffarbe <input type="color" name="{prefix}header-color"></label>
        </div>
        {stripe_fields}
        <h4>Zellrahmen</h4>
        <div class="standards-table-border standards-table-border-labels" aria-hidden="true">
          <span>Seite</span><span>Linienstil</span><span>Stärke · px</span><span>Farbe</span>
        </div>
        {borders}
      </div>"""


def table_profile_pane():
    return f"""
      <section role="tabpanel" id="standards-tables-pane" aria-labelledby="standards-tab-tables" data-standard-pane="tables" hidden>
        <h3 class="standards-section-heading">Tabellenvorlagen</h3>
        <label>App <select data-table-app-picker>{select_options(APPS.items())}</select></label>
        {''.join(table_fields(app) for app in APPS)}
      </section>"""


def slide_margins():
    return '<fieldset class="standards-slide-margins"><legend>Folienränder in Present</legend>' \
        '<label class="standards-check"><input name="useSlideMargins" type="checkbox"> Folienränder aus dem Profil übernehmen</label>' \
        '<div class="standards-grid" data-slide-margin-fields hidden>' + "".join(
            f'<label>{label} in px <input name="slide-margin-{side}" type="number" min="0" max="225" step="1"></label>'
            for side, label in SIDES.items()
        ) + '</div></fieldset>'


def add_buttons(header, anchor, buttons):
    additions = "".join(f'<button type="button" id="{ident}" data-ui-icon="{icon}"{attrs}>{label}</button>'
                        for ident, icon, label, attrs in buttons)
    return replace(header, anchor, anchor + "\n      " + additions)


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Table styles anchor changed ({source.count(old)} occurrences): {old[:150]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    style = (ROOT / 'toolkit-v061-table-styles.css').read_text(encoding="utf-8")
    script = (ROOT / 'toolkit-v061-table-styles.js').read_text(encoding="utf-8")
    header = replace(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')
    header = replace(header, '<button type="button" role="tab" id="standards-tab-layout"', '''
        <button type="button" role="tab" id="standards-tab-tables" aria-controls="standards-tables-pane" aria-selected="false" tabindex="-1" data-standard-tab="tables" data-ui-icon="table-2">Tabellen</button>
        <button type="button" role="tab" id="standards-tab-layout"''')
    header = replace(header, '<section role="tabpanel" id="standards-layout-pane"', table_profile_pane() + '\n      <section role="tabpanel" id="standards-layout-pane"')
    header = replace(header, '<fieldset><legend>Neue Präsentationen</legend>', slide_margins() + '\n          <fieldset><legend>Neue Präsentationen</legend>')
    native_buttons = [
        ("writer", '<button type="button" data-cmd="table" data-ui-icon="table-2">Tabelle…</button>', ''),
        ("slides", '<button type="button" id="slides-add-table" data-icon="table" class="present-command-tall">Tabelle…</button>', ' class="present-command-tall"'),
        ("data", '<button type="button" id="data-send-writer" data-copy-table-to="writer" data-ui-icon="file-text" aria-haspopup="dialog">In Write einfügen…</button>', ''),
    ]
    for app, anchor, extra in native_buttons:
        header = add_buttons(header, anchor, [
            (app + "-table-style", "table-2", "Tabellenvorlage…", extra),
            (app + "-table-borders", "grid-2x2", "Zellrahmen…", extra),
        ])
    html_buttons = [
        ("code", '<button id="code-media" type="button" data-ui-icon="images" hidden>Medien</button>', ' hidden'),
        ("design", '<button id="design-add-html" type="button" data-ui-icon="code-xml">HTML-Element…</button>', ''),
        ("motion", '<button id="motion-add-html" type="button" data-ui-icon="code-xml">HTML-Element…</button>', ''),
        ("pdf", '<button id="pdf-html-insert" type="button" data-ui-icon="code-xml" data-pdf-needs-document disabled>HTML-Element…</button>', ' data-pdf-needs-document disabled'),
        ("refs", '<button type="button" id="refs-html-edit" data-ui-icon="code-xml">HTML-Element…</button>', ''),
    ]
    for app, anchor, extra in html_buttons:
        header = add_buttons(header, anchor, [(app + "-table-insert", "table-2", "Tabelle…", extra)])

    mutations = {
        'function Xr(t){': script + '\nfunction Xr(t){',
        'writerMargins:gOe(t.writerMargins),writerHeadingAfter':
            'writerMargins:gOe(t.writerMargins),presentationMargins:toolkitSlideStandardMargins(t.presentationMargins),tableThemes:toolkitStandardTableThemes(t.tableThemes),writerHeadingAfter',
        'writerFormats:toolkitWriterReadStandardFormats(i),writerMargins:':
            'writerFormats:toolkitWriterReadStandardFormats(i),tableThemes:toolkitTableProfileRead(i),presentationMargins:i.useSlideMargins.checked?Object.fromEntries(toolkitTableSides.map(side=>[side,U("slide-margin-"+side)])):null,writerMargins:',
        'toolkitWriterWriteStandardFormats(i,U);i.useMargins.checked':
            'toolkitWriterWriteStandardFormats(i,U);toolkitTableProfileWrite(i,U);toolkitLayoutProfileWrite(i,U);i.useMargins.checked',
        'function J(){i.radiusPx.closest("label")':
            'function J(){toolkitLayoutSyncFields(n);i.radiusPx.closest("label")',
        'for(let U of["radiusMode","useMargins","useGrid"])':
            'for(let U of["radiusMode","useMargins","useGrid","useSlideMargins"])',
        'let pe=n.querySelector(".standards-layout-defaults");pe.hidden':
            'toolkitTableProfilePane(n,G);n.querySelector(".standards-slide-margins").hidden=Y&&G!=="slides";let pe=n.querySelector(".standards-layout-defaults");pe.hidden',
        'margins:Az(t.margins,n),showMargins:':
            'margins:Az(t.margins??t.standard?.presentationMargins,n),showMargins:',
        'function tqe(t){t.presentationGrid&&':
            'function tqe(t){if(t.presentationMargins)ze.margins=Az(t.presentationMargins,mr());t.presentationGrid&&',
        'align:Jit()}},tableRole:"cell"':
            'align:Jit(),kulinnaCell:toolkitWriterCellAttr()}},tableRole:"cell"',
        'align:Jit()}},tableRole:"header_cell"':
            'align:Jit(),kulinnaCell:toolkitWriterCellAttr()}},tableRole:"header_cell"',
        'colwidth:Array.isArray(n.colwidth)?n.colwidth.map(o=>Math.trunc(ra(o,0,0,5e3))):null}':
            'colwidth:Array.isArray(n.colwidth)?n.colwidth.map(o=>Math.trunc(ra(o,0,0,5e3))):null,...n.kulinnaCell&&{kulinnaCell:toolkitTableCellFormat(n.kulinnaCell)}}',
        'async function ttn(){let{editor:t}=De,e=await ZU();e&&!t.isDestroyed&&t.chain().focus().insertTable({...e,withHeaderRow:!0}).run()}':
            'async function ttn(){const session=De,editor=session.editor,size=await ZU();if(size&&!editor.isDestroyed&&De===session)toolkitWriterInsertStyledTable(editor,size.rows,size.cols,toolkitTableDefaultStyle("writer",session.settings.standard??Gn()))}',
        'r==="table"&&(t.header===!1&&(s.header=!1),s.rows=':
            'r==="table"&&(t.header===!1&&(s.header=!1),t.tableStyle&&(s.tableStyle=toolkitTableTheme(t.tableStyle)),t.tableCells&&(s.tableCells=toolkitNormalizePresentTableCells(t.tableCells)),s.rows=',
        'function WTe(t,e,n,r=!0)':
            'function WTe(t,e,n,r=!0,table)',
        'xz(u,c),s.append(u)}}t.append(i)}function TT':
            'xz(u,c),toolkitPaintTableCell(u,toolkitPresentTableCell(table,o,l),true),s.append(u)}}t.append(i)}function TT',
        'WTe(m,f.rows,r,f.header!==!1)':
            'WTe(m,f.rows,r,f.header!==!1,f)',
        'yw({type:"table",rows:t,header:e,dataLink:n,x:':
            'yw({type:"table",rows:t,header:e,dataLink:n,...!n&&{tableStyle:toolkitTableDefaultStyle("slides",ze.standard??Gn())},x:',
        'en(()=>{t.rows=r.rows,xw={id:t.id,...r.cell}})':
            'en(()=>{toolkitMovePresentTableCells(t,e,n,r.cell),t.rows=r.rows,xw={id:t.id,...r.cell}})',
        '...t.tableOrigins?.length&&{tableOrigins:t.tableOrigins},...t.references':
            '...t.tableOrigins?.length&&{tableOrigins:t.tableOrigins},...t.tableStyles?.length&&{tableStyles:t.tableStyles},...t.references',
        'linkId:xE(e.linkId),tableOrigins:o,references:i':
            'linkId:xE(e.linkId),tableOrigins:o,tableStyles:toolkitDataNormalizeTableStyles(e.tableStyles),references:i',
        'tableOrigins:t.tableOrigins??[],chart:t.chart??null,media':
            'tableOrigins:t.tableOrigins??[],tableStyles:t.tableStyles??[],chart:t.chart??null,media',
        'e.tableOrigins&&(t.tableOrigins=e.tableOrigins[r]),e.title&&':
            'e.tableOrigins&&(t.tableOrigins=e.tableOrigins[r]),e.tableStyles&&(t.tableStyles=e.tableStyles[r]),e.title&&',
        'typeof A=="number"&&j.classList.add("data-number")':
            'toolkitPaintTableCell(j,toolkitDataTableCell(ve,b,y)),typeof A=="number"&&j.classList.add("data-number")',
        'for(let n of["code-placeholder","code-image-add","code-icon-add"])':
            'At("code-table-insert").hidden=At("code-media").hidden;for(let n of["code-placeholder","code-image-add","code-icon-add"])',
        'function tu(t=null,e=""){return new Promise(n=>{let r=Va(t),i=Lwt(r,e),o=L4(i,null),a=o??r??{title:"HTML-Demo",source:Pwt}':
            'function tu(t=null,e="",seed=null){return new Promise(n=>{let r=Va(t),i=Lwt(r,e+(seed?".table":"")),o=L4(i,null),a=o??r??seed??{title:"HTML-Demo",source:Pwt}',
        'async function Dat(t=!1){let e=vi,n=_n(e);':
            'async function Dat(t=!1,seed=null){let e=vi,n=_n(e);',
        'else if(r=await tu(n.htmlItem,e),!r)return;':
            'else if(r=await tu(seed?null:n.htmlItem,e,seed),!r)return;',
        'async function Nst(t=null){let e=Re;if(!e||t?.locked)return;let n=await tu(t?.htmlItem);':
            'async function Nst(t=null,seed=null){let e=Re;if(!e||t?.locked)return;let n=await tu(t?.htmlItem,"",seed);',
        'async function slt(t=null){let e=Ue;El();try{let n=await tu(t?.htmlItem);':
            'async function slt(t=null,seed=null){let e=Ue;El();try{let n=await tu(t?.htmlItem,"",seed);',
        'async function _lt(t=null){let e=Be,n=Di();if(n){yL();try{let r=await tu(t?Zlt(t):null);':
            'async function _lt(t=null,seed=null){let e=Be,n=Di();if(n){yL();try{let r=await tu(t?Zlt(t):null,"",seed);',
    }
    for old, new in mutations.items():
        bundle = replace(bundle, old, new)
    return header, bundle
