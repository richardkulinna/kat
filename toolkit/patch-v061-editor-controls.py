"""Shared document zoom, workspace scrolling and stable editor controls."""

from pathlib import Path


ROOT = Path(__file__).parent


def change(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Editor controls require one match for {old[:120]}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    style = (ROOT / 'toolkit-v061-editor-controls.css').read_text(encoding='utf-8')
    source = (ROOT / 'toolkit-v061-editor-controls.js').read_text(encoding='utf-8')
    header = change(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')
    label = '        Im Windows-Browser an die Desktop-App erinnern\n      </label>'
    header = change(header, label, label + '''
      <label class="kit-setting-inline">
        <input role="switch" class="toolkit-setting-switch" name="smoothScroll" type="checkbox">
        Weiches Scrollen
      </label>
      <label class="kit-setting-inline">
        <input role="switch" class="toolkit-setting-switch" name="reduceGlass" type="checkbox">
        Transparenz reduzieren
      </label>''')
    bundle = change(bundle, 'ambientMotion:true,workspaceLight:true,', 'ambientMotion:true,workspaceLight:true,smoothScroll:false,reduceGlass:false,')
    anchor = 'document.documentElement.dataset.toolkitWorkspaceLight=i.workspaceLight===false?"off":"on",'
    bundle = change(bundle, anchor, anchor + 'document.documentElement.toggleAttribute("data-toolkit-smooth-scroll",i.smoothScroll===true),document.documentElement.toggleAttribute("data-reduce-glass",i.reduceGlass===true),')

    # Share the lightweight zoom rendering with profile/layout refreshes.
    start = bundle.index('function TZ(){let{paper:')
    end = bundle.index('function Kot()', start)
    writer = bundle[start:end]
    zoom_select = writer.index('let u=ft("writer-zoom-select")')
    update_field = writer.index('ft("writer-zoom-value").textContent=kh+" %"', zoom_select)
    editor_lang = writer.index('n.view.dom.lang=e.language', zoom_select)
    finish = writer.index(',aA(),Gbe()}', update_field)
    controls = writer[zoom_select:editor_lang] + writer[update_field:finish]
    writer = (writer[:zoom_select] + writer[editor_lang:update_field] + 'toolkitWriterPaintZoom(),Gbe()}'
              + 'function toolkitWriterPaintZoom(){De.paper.style.setProperty("--writer-zoom",kh/100);'
              + 'ft("writer-ruler").style.setProperty("--writer-zoom",kh/100);' + controls + ';aA()}')
    bundle = bundle[:start] + writer + bundle[end:]
    bundle = change(bundle, 'kh = target;\n  TZ();', 'kh = target;\n  toolkitWriterPaintZoom();')

    # Layout correction and drag tracking need immediate positions even while
    # smooth scrolling is enabled for user navigation.
    for old, new in {
        'jc.scrollLeft+=c.left+c.width*s-r,jc.scrollTop+=c.top+c.height*l-i,':
            'jc.scrollBy({left:c.left+c.width*s-r,top:c.top+c.height*l-i,behavior:"instant"}),',
        't.scrollBy(r.left+r.width/2-n.left-t.clientWidth/2,r.top+r.height/2-n.top-t.clientHeight/2)':
            't.scrollBy({left:r.left+r.width/2-n.left-t.clientWidth/2,top:r.top+r.height/2-n.top-t.clientHeight/2,behavior:"instant"})',
        't.scrollBy(l,c),!(u===t.scrollLeft&&d===t.scrollTop)':
            't.scrollBy({left:l,top:c,behavior:"instant"}),!(u===t.scrollLeft&&d===t.scrollTop)',
    }.items():
        bundle = change(bundle, old, new)

    bundle = change(bundle, 'toolkitInstallWorkspaceGround();installToolkitGlobalKeys();',
                    source + '\ntoolkitInstallWorkspaceGround();toolkitInstallEditorControls();installToolkitGlobalKeys();')
    for old in [
        'Pe("pdf-zoom").value=toolkitZoomSelectOption(Pe("pdf-zoom"),Be?.zoom??"1");',
        'Pe("pdf-zoom").value=c,SA()',
    ]:
        bundle = change(bundle, old, old + ('toolkitRefreshPdfFooterZoom();' if old.endswith(';') else ',toolkitRefreshPdfFooterZoom()'))
    return header, bundle
