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
    buttons = '''
      <button type="button" data-cmd="heading-spacing" data-ui-icon="ruler">Überschriftenabstand…</button>
      <button type="button" data-cmd="edit-header" data-ui-icon="panel-top" aria-label="Kopfzeile bearbeiten" title="Kopfzeile bearbeiten"></button>
      <button type="button" data-cmd="edit-footer" data-ui-icon="panel-bottom" aria-label="Fußzeile bearbeiten" title="Fußzeile bearbeiten"></button>'''
    anchor = '<button type="button" data-cmd="page-setup" data-ui-icon="ruler">Ränder, Kopf- und Fußzeile…</button>'
    header = replace(header, anchor, anchor + buttons)

    styles = (ROOT / 'toolkit-v046-writer-layout.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '</style>\n</head>')
    source = (ROOT / 'toolkit-v046-writer-layout.js').read_text(encoding='utf-8')
    # The bundle initializes Standards before Writer. Functions used by profile parsing
    # must be available before the initial profile loads.
    patch('function Xr(t){', '\n' + source + '\nfunction Xr(t){')
    patch('writerMargins:gOe(t.writerMargins),presentationGrid:', 'writerMargins:gOe(t.writerMargins),writerHeadingAfter:toolkitWriterHeadingSpacing(t.writerHeadingAfter),presentationGrid:')
    patch('"headingScale","subtitleScale","leading","gap","radiusMode"', '"headingScale","subtitleScale","leading","gap","writerHeadingAfter","radiusMode"')
    patch('let z=A+w*1.05+g*t.gap;', 'let z=A+w*1.05+(!o&&t.writerHeadingAfter!==null?t.writerHeadingAfter*96/72:g*t.gap);')
    patch('let N=z+b*1.12+g*t.gap,', 'let N=z+b*1.12+(!o&&t.writerHeadingAfter!==null?t.writerHeadingAfter*96/72:g*t.gap),')
    patch('paragraphStyles:dI(t.paragraphStyles),header:', 'paragraphStyles:dI(t.paragraphStyles),writerHeadingAfter:toolkitWriterHeadingSpacing(t.writerHeadingAfter),header:')
    patch('"--paragraph-gap":e.gap+"em","--subtitle-font":', '"--paragraph-gap":e.gap+"em","--writer-heading-after":toolkitWriterHeadingSpacingValue(t),"--subtitle-font":')
    patch('case"page-setup":aat();break;', 'case"page-setup":aat();break;case"heading-spacing":toolkitWriterHeadingDialog();break;case"edit-header":$en("header");break;case"edit-footer":$en("footer");break;')
    patch('...W.attrs?.lineSpacing&&{spacing:{line:Math.round(W.attrs.lineSpacing*240)}}', '...toolkitWriterWordSpacing(W,n)')
    patch('O=e.toJSON().content??[],T=[[]],M=w&&m.length>0;',
          'O=e.toJSON().content??[],T=[[]],M=w&&m.length>0,writerTocTargets=toolkitWriterWordTocTargets(O);')
    patch('children:Q(W.content??[],W.type==="codeBlock"),...W.type==="heading"',
          'children:toolkitWriterWordHeadingRuns(W,Q(W.content??[],W.type==="codeBlock"),writerTocTargets),...W.type==="heading"')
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
    patch('i.replaceChildren(...S),o.dispatch(o.state.tr.setMeta(AZ,Vr.create(o.state.doc,p)).setMeta("addToHistory",!1).setMeta("preventUpdate",!0))}Qa();var ft=',
          'i.replaceChildren(...S),o.dispatch(o.state.tr.setMeta(AZ,Vr.create(o.state.doc,p)).setMeta("addToHistory",!1).setMeta("preventUpdate",!0)),toolkitWriterPaintTocPages(t)}Qa();var ft=')
    patch('function oA(t,e=!1){De&&De!==t&&(', 'function oA(t,e=!1){if(De!==t)toolkitWriterCloseTocOptions(false);De&&De!==t&&(')
    start = bundle.index('function $en(t){')
    end = bundle.index('function etn()', start)
    bundle = bundle[:start] + 'function $en(t){toolkitWriterEditPagePart(t)}' + bundle[end:]
    patch('n.textContent+=o5(t.settings.paragraphStyles,"article"),e.head.append(n);',
          'n.textContent+=o5(t.settings.paragraphStyles,"article")+' + json.dumps(styles.split('/* Writer controls */', 1)[0], ensure_ascii=False) + ',e.head.append(n);')
    return header, bundle
