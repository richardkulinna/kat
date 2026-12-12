import json
from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def replace(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f'Expected one Writer layout anchor: {old[:120]} ({source.count(old)})')
        return source.replace(old, new, 1)

    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    heading_field = '<label>Abstand nach Überschriften in pt <input name="writerHeadingAfter" type="number" min="0" max="72" step="0.5" placeholder="Nach Stil"></label>'
    anchor = '<label>Absatzabstand in em <input name="gap" type="number" min="0" max="2" step="any" required></label>'
    header = replace(header, anchor, anchor + '\n          ' + heading_field)
    formats = []
    format_navigation = []
    for key, label in [('p', 'Standard'), *[(str(level), f'Überschrift {level}') for level in range(1, 7)], ('quote', 'Zitat')]:
        current = key == 'p'
        icon = f'heading-{key}' if key.isdigit() else ('pilcrow' if key == 'p' else 'quote')
        format_navigation.append(f'<button type="button" class="standards-format-choice" data-writer-format-choice="{key}" aria-pressed="{str(current).lower()}" data-ui-icon="{icon}">{label}</button>')
        behavior = f'''<fieldset class="standards-format-flow"><legend>Absatz und Seitenwechsel</legend>
            <label class="standards-next-style">Format nach Eingabetaste <select name="writer-next-{key}" aria-label="Format nach {label}"><option value="p">Standard</option><option value="same">Gleiches Format</option></select></label>
            <label><input type="checkbox" name="writer-keep-{key}" aria-label="{label} mit dem nächsten Absatz zusammenhalten">Mit nächstem Absatz zusammenhalten</label>
            <label><input type="checkbox" name="writer-start-{key}" aria-label="{label} auf neuer Seite beginnen">Auf neuer Seite beginnen</label>
          </fieldset>''' if key.isdigit() else ''
        formats.append(f'''
          <div class="standards-writer-format" data-writer-format-panel="{key}"{'' if current else ' hidden'}>
            <h4>{label}</h4>
            <div class="standards-format-appearance">
              <label>Textfarbe <select name="writer-color-{key}" aria-label="Textfarbe für {label}"></select></label>
              <label>Abstand davor in pt <input type="number" name="writer-before-{key}" aria-label="Abstand vor {label} in pt" min="0" max="72" step="0.5" placeholder="Automatisch"></label>
              <label>Abstand danach in pt <input type="number" name="writer-after-{key}" aria-label="Abstand nach {label} in pt" min="0" max="72" step="0.5" placeholder="Automatisch"></label>
            </div>
            {behavior}
          </div>''')
    anchor = '<button type="button" role="tab" id="standards-tab-layout"'
    header = replace(header, anchor, '''<button type="button" role="tab" id="standards-tab-formats"
      aria-controls="standards-formats-pane" aria-selected="false" tabindex="-1" data-standard-tab="formats">Absatzformate</button>
        ''' + anchor)
    anchor = '<section role="tabpanel" id="standards-layout-pane"'
    header = replace(header, anchor, '''<section role="tabpanel" id="standards-formats-pane" aria-labelledby="standards-tab-formats" data-standard-pane="formats" hidden>
        <div class="standards-formats-title"><h3>Absatzformate in Write</h3></div>
        <div class="standards-writer-formats">
          <div class="standards-format-list" role="group" aria-label="Absatzformate in Write">''' +
          ''.join(format_navigation) + '</div><div class="standards-format-fields">' + ''.join(formats) +
          '</div></div></section>\n      ' + anchor)
    for name in ('palette', 'pairs', 'type', 'layout'):
        icons = {'palette':'palette', 'pairs':'contrast', 'type':'type', 'layout':'layout-template'}
        anchor = f'data-standard-tab="{name}">'
        header = replace(header, anchor, f'data-standard-tab="{name}" data-ui-icon="{icons[name]}">')
    header = replace(header, 'data-standard-tab="formats">', 'data-standard-tab="formats" data-ui-icon="pilcrow">')
    header = replace(header, '>Kombinationen</button>', '>Kontrast</button>')
    anchor = '<fieldset><legend>Schriften und Abstände</legend>'
    header = replace(header, anchor, '<h3 class="standards-section-heading">Schriften und Abstände</h3><fieldset aria-label="Schriften und Abstände">')
    anchor = '<div class="standards-palette"></div>'
    header = replace(header, anchor, '<h3 class="standards-section-heading">Farbpalette</h3>' + anchor)
    buttons = '''
      <button type="button" data-cmd="heading-spacing" data-ui-icon="ruler">Überschriftenabstand…</button>
      <button type="button" data-cmd="edit-header" data-ui-icon="panel-top" aria-label="Kopfzeile bearbeiten" title="Kopfzeile bearbeiten"></button>
      <button type="button" data-cmd="edit-footer" data-ui-icon="panel-bottom" aria-label="Fußzeile bearbeiten" title="Fußzeile bearbeiten"></button>'''
    anchor = '<button type="button" data-cmd="page-setup" data-ui-icon="ruler">Ränder, Kopf- und Fußzeile…</button>'
    header = replace(header, anchor, anchor + buttons)

    styles = (ROOT / 'toolkit-v046-writer-layout.css').read_text(encoding='utf-8')
    source_styles = (ROOT / 'toolkit-v050-writer-source.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '\n' + source_styles + '</style>\n</head>')
    source = (ROOT / 'toolkit-v046-writer-layout.js').read_text(encoding='utf-8')
    # The bundle initializes Standards before Writer. Functions used by profile parsing
    # must be available before the initial profile loads.
    patch('function Xr(t){', '\n' + source + '\nfunction Xr(t){')
    patch('function vOe(){let t=document.getElementById("team-standards-open")',
        'function vOe(){toolkitWriterInstallStandardFormats();let t=document.getElementById("team-standards-open")')
    patch('writerMargins:gOe(t.writerMargins),presentationGrid:', 'writerMargins:gOe(t.writerMargins),writerHeadingAfter:toolkitWriterHeadingSpacing(t.writerHeadingAfter),presentationGrid:')
    patch('writerHeadingAfter:toolkitWriterHeadingSpacing(t.writerHeadingAfter),presentationGrid:', 'writerHeadingAfter:toolkitWriterHeadingSpacing(t.writerHeadingAfter),writerFormats:toolkitWriterStandardFormats(t.writerFormats),presentationGrid:')
    patch('blockedPairs:T,...Object.fromEntries(k.map($=>[$,U($)])),writerMargins:', 'blockedPairs:T,...Object.fromEntries(k.map($=>[$,U($)])),writerFormats:toolkitWriterReadStandardFormats(i),writerMargins:')
    patch('i.useMargins.checked=!!U.writerMargins;', 'toolkitWriterWriteStandardFormats(i,U);i.useMargins.checked=!!U.writerMargins;')
    patch('$.value=O[U]}X()', '$.value=O[U]}toolkitWriterRefreshStandardColors(i,j);X()')
    patch('color:(i&&le!==0?r.secondary:r.accent).slice(1)', 'color:toolkitWriterFormatColor(n,String(le+1),i&&le!==0?r.secondary:r.accent).slice(1)')
    patch('font:sE(r.font),color:r.color.slice(1),language:', 'font:sE(r.font),color:toolkitWriterFormatColor(n,"p",r.color).slice(1),language:')
    patch('function Q(W,le){', 'function Q(W,le,formatColor){')
    patch('else J.push(aet(ne,le,d))', 'else J.push(aet(ne,le,d,formatColor))')
    patch('function aet(t,e,n){', 'function aet(t,e,n,formatColor){')
    patch('o=Au(i?.color)?.slice(1),a=Au(r.highlight?.color)', 'o=Au(i?.color)?.slice(1)??formatColor,a=Au(r.highlight?.color)')
    patch('"headingScale","subtitleScale","leading","gap","radiusMode"', '"headingScale","subtitleScale","leading","gap","writerHeadingAfter","radiusMode"')
    patch('I("Form",x,A,t.headingFont,w,c,800);let z=A+w*1.05+g*t.gap;I("Farbe und Kontur",x,z,t.subtitleFont,b,br(t,l,t.colors[1],b>=18?3:4.5),600);let N=z+b*1.12+g*t.gap,',
          'const writerPreviewSettings={standard:t};'
          'const writerPreviewGap=key=>{const points=toolkitWriterFormatAfter(writerPreviewSettings,key);return o||points===null?g*t.gap:points*96/72};'
          'const writerPreviewColor=(key,fallback)=>o?fallback:toolkitWriterFormatColor(writerPreviewSettings,key,fallback);'
          'I("Form",x,A,t.headingFont,w,writerPreviewColor("1",c),800);'
          'let z=A+w*1.05+writerPreviewGap("1");'
          'I("Farbe und Kontur",x,z,t.subtitleFont,b,writerPreviewColor("2",br(t,l,t.colors[1],b>=18?3:4.5)),600);'
          'let N=z+b*1.12+writerPreviewGap("2"),')
    patch('I(V,x,L+g*t.leading*Q,t.bodyFont,g,c,400)', 'I(V,x,L+g*t.leading*Q,t.bodyFont,g,writerPreviewColor("p",c),400)')
    patch('paragraphStyles:dI(t.paragraphStyles),header:', 'paragraphStyles:dI(t.paragraphStyles),writerHeadingAfter:toolkitWriterHeadingSpacing(t.writerHeadingAfter),header:')
    patch('"--paragraph-gap":e.gap+"em","--subtitle-font":', '"--paragraph-gap":e.gap+"em","--writer-heading-after":toolkitWriterHeadingSpacingValue(t),...toolkitWriterFormatVariables(t),"--subtitle-font":')
    patch('case"page-setup":aat();break;', 'case"page-setup":aat();break;case"heading-spacing":toolkitWriterHeadingDialog();break;case"edit-header":$en("header");break;case"edit-footer":$en("footer");break;')
    patch('...W.attrs?.lineSpacing&&{spacing:{line:Math.round(W.attrs.lineSpacing*240)}}', '...toolkitWriterWordSpacing(W,n,le.quote)')
    patch('O=e.toJSON().content??[],T=[[]],M=w&&m.length>0;',
          'O=e.toJSON().content??[],T=[[]],M=w&&m.length>0,writerTocTargets=toolkitWriterWordTocTargets(O);')
    patch('children:Q(W.content??[],W.type==="codeBlock"),...W.type==="heading"',
          'children:toolkitWriterWordHeadingRuns(W,Q(W.content??[],W.type==="codeBlock",le.quote?toolkitWriterFormatColor(n,"quote",r.color).slice(1):undefined),writerTocTargets),...W.type==="heading"')
    toc_export = bundle.index('case"toc":{if(!W.attrs?.edits?.entries?.length)')
    following_node = bundle.index('case"pageBreak":return[new Fr', toc_export)
    bundle = bundle[:toc_export] + 'case"toc":return toolkitWriterWordToc(W.attrs,t.editor,writerTocTargets,Fw(a-l.left-l.right));' + bundle[following_node:]


    start = bundle.index('function JUe(t,e,n,r){')
    end = bundle.index(',eVe=xr.create({name:"footnote"', start)
    bundle = bundle[:start] + '''var $Ue=xr.create({
  name:"toc",group:"block",atom:true,
  addAttributes:()=>({edits:{default:null,rendered:false},settings:{default:null,rendered:false}}),
  parseHTML:()=>[{tag:"div[data-writer-toc]"}],
  renderHTML:()=>["div",{"data-writer-toc":"",class:"writer-toc"}],
  addNodeView(){return toolkitWriterTocView}
})''' + bundle[end:]
    patch('let c=Vp("Inhaltsverzeichnis",r.map(u=>u.text),i[s]?.edits);JUe(l,r.map((u,d)=>({...u,text:c.lines[d]})),c.title)',
          'toolkitWriterRenderTocExport(l,e,i[s],r)')
    patch('serializeFragment(t.content)),BQ(r),RQ(r,e)', 'serializeFragment(t.content)),BQ(r,e),RQ(r,e)')
    old = 't.type==="toc"||t.type==="bibliography"'
    node = bundle.index('function hI(')
    serialization = bundle.index('function ', node + 12)
    snippet = bundle[node:serialization]
    toc_import = 'e.attrs={edits:'
    if snippet.count(old) != 1 or snippet.count(toc_import) != 1:
        raise ValueError('The Writer archive parser changed.')
    snippet = snippet.replace(toc_import, 'e.attrs={...t.type==="toc"&&{settings:toolkitWriterTocSettings(n.settings)},edits:', 1)
    bundle = bundle[:node] + snippet + bundle[serialization:]
    patch('let z=O.type.name==="bibliography"&&T?Math.max(v-1,g+1):g+Number(b);',
          'let heading=O.type.name==="heading"&&toolkitWriterFormatRule(r,String(O.attrs.level));'
          'let newPage=heading?.pageStart&&T>0&&I+w>g*h+2;'
          'let z=O.type.name==="bibliography"&&T?Math.max(v-1,g+1):g+Number(b||newPage);')
    patch('let N=g*h+d-(I+w);B<=d&&B>N+1&&N<d-1&&x(T,I,!1);',
          'let N=g*h+d-(I+w);let fit=B;'
          'const after=heading?.keepNext||O.type.name==="image"?o.state.doc.nodeAt(T+O.nodeSize):null;'
          'const attached=O.type.name==="image"&&!N7(O.attrs.wrap)&&after?.attrs.captionFor&&after.attrs.captionFor===O.attrs.objectId&&after.attrs.group===O.attrs.group;'
          'if(heading?.keepNext||attached){const next=toolkitWriterNextBlock(o,T+O.nodeSize);'
          'if(next)fit=Math.min(d,Math.max(B,(next.top-j)/s-I+(attached?next.height:next.line)/s));}'
          'if(O.attrs.captionFor&&M.offsetParent&&getComputedStyle(M).position==="absolute")return;'
          'B<=d&&fit>N+1&&N<d-1&&x(T,I,!1);')
    start = bundle.index('let S=[];for(let j=0;j<A;j++)S.push(qen(r,j,A));')
    end = bundle.index('}Qa();var ft=', start)
    bundle = bundle[:start] + 'toolkitWriterPaintSheets(t,A,m),toolkitWriterApplySpacers(o,p),toolkitWriterPaintTocPages(t)' + bundle[end:]
    patch('function oA(t,e=!1){De&&De!==t&&(', 'function oA(t,e=!1){if(De!==t)toolkitWriterCloseTocOptions(false);De&&De!==t&&(')
    start = bundle.index('function $en(t){')
    end = bundle.index('function etn()', start)
    bundle = bundle[:start] + 'function $en(t){toolkitWriterEditPagePart(t)}' + bundle[end:]
    patch('a===De&&c&&$en(c.classList.contains("writer-page-header")?"header":"footer")',
          'a===De&&c&&toolkitWriterEditPagePart(c.classList.contains("writer-page-header")?"header":"footer",c)')
    patch(r'{label:"Kopfzeile",name:"header",kind:"textarea",value:t.header,maxLength:280},{label:"Fu\xDFzeile",name:"footer",kind:"textarea",value:t.footer,maxLength:280},', '')
    patch('margins:a,gutter:s,header:o.header,footer:o.footer,pageNumbers:', 'margins:a,gutter:s,pageNumbers:')
    header = replace(header, '>Ränder, Kopf- und Fußzeile…</button>', '>Seite einrichten…</button>')
    patch('n.textContent+=o5(t.settings.paragraphStyles,"article"),e.head.append(n);',
          'n.textContent+=o5(t.settings.paragraphStyles,"article")+' + json.dumps(styles.split('/* Writer controls */', 1)[0] + source_styles, ensure_ascii=False) + ',e.head.append(n);')
    return header, bundle
