"""Install local editor color schemes in Code and Data."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Editor appearance anchor changed: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    styles = (ROOT / "toolkit-v061-editor-appearance.css").read_text(encoding="utf-8")
    script = (ROOT / "toolkit-v061-editor-appearance.js").read_text(encoding="utf-8")
    header = replace(header, "</head>", f"<style>\n{styles}\n</style>\n</head>")
    data_toggle = '''<button type="button" id="data-dark-editor" data-ui-icon="moon" aria-pressed="false" aria-controls="data-scroll">Dunkles Tabellenblatt</button>'''
    header = replace(header, '<button type="button" id="data-show-layout"', data_toggle + '\n          <button type="button" id="data-show-layout"')
    code_toggle = '''<button type="button" id="code-dark-editor" data-ui-icon="moon" aria-pressed="true" aria-controls="editor">Dunkler Editor</button>'''
    header = replace(header, 'aria-labelledby="text-tab-ansicht" hidden><div class="kit-zoom"',
                     'aria-labelledby="text-tab-ansicht" hidden>' + code_toggle + '<div class="kit-zoom"')
    # Selection is painted over the cell fill by the Data selection module.
    # Remove the old solid fills so that custom and default colors remain visible.
    for rule in (
        ".data-grid-cell[aria-selected=true]{background:#eaf3ff}",
        "#data-workspace .data-grid-cell[aria-selected=true]{background:#fbeaf1}",
        "#data-workspace[data-sheet-profile] .data-grid-cell[aria-selected=true]{background-color:var(--cell-selected)}",
        ".data-grid-index.data-axis-selection{background:#dbe9fa;color:#1c4d84}",
        "#data-workspace .data-grid-index.data-axis-selection{background:#f3dce5;color:#821440}",
    ):
        header = replace(header, rule, "")
    header = replace(header, "outline-offset:-2px;background:#f5faff}", "outline-offset:-2px}")
    header = replace(header, "#data-workspace .data-grid-cell.data-current-cell{background:#fffbfd;",
                     "#data-workspace .data-grid-cell.data-current-cell{")
    header = header.replace(".data-grid-frozen-row>.data-grid-cell:not([aria-selected=true])", ".data-grid-frozen-row>.data-grid-cell")
    bundle = replace(bundle, 'function yve(){return SAe(document.documentElement.dataset.theme==="dark"?HZt:CAe)}', script + '\nfunction yve(){return SAe(toolkitEditorAppearance.text === "dark" ? HZt : CAe)}')
    bundle = replace(bundle, 'var zn=new Dt({parent:YS,state:xve("",{name:"",mode:"plain"})});',
                     'var zn=new Dt({parent:YS,state:xve("",{name:"",mode:"plain"})});\ninstallToolkitEditorAppearance();')
    bundle = replace(bundle, 'HF(j,S),j.id="data-cell-"',
                     'HF(j,S),toolkitDataEditorColors(j,S),j.id="data-cell-"')
    bundle = replace(bundle, 'cve.textContent=e?nt.path||nt.name:""', 'cve.textContent=nt?.path||nt?.name||""')
    bundle = replace(bundle, '[X9e(e),AAe(),e==="markdown"?toolkitCodeMarkdownSyntax:[]]',
                     '[X9e(e),e==="markdown"?toolkitCodeMarkdownSyntax:[]]')
    bundle = replace(bundle, 'vve.of(kve(e)),pnt.of(jf.wrap?Dt.lineWrapping:[])',
                     'vve.of(kve(e)),AAe(),pnt.of(jf.wrap?Dt.lineWrapping:[])')
    return header, bundle
