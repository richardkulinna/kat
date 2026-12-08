"""Add editor preferences, readable bracket markers and Markdown presentation."""

import json
from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Cannot add Code improvements at {old[:100]!r}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    styles = (ROOT / 'toolkit-v031-code.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '\n</style>\n</head>')
    helpers = (ROOT / 'toolkit-v031-code.js').read_text(encoding='utf-8')
    preview_css = (ROOT / 'toolkit-v031-code-markdown.css').read_text(encoding='utf-8')
    bundle = replace(bundle, 'function V_(t,e,n){',
                     f'const toolkitCodeMarkdownPreviewStyles={json.dumps(preview_css)};\nfunction V_(t,e,n,theme){{')
    bundle = replace(bundle, 'r="Markdown",i=U_(vLe(uue(Ni.parse(t,{async:!1}))))',
                     'r="Markdown",i=toolkitCodeMarkdownPreview(t,theme)')
    definitions = 'var pnt=new n2,mnt=new n2,codeTabs=new n2,gnt='
    bundle = replace(bundle, definitions, helpers + '\n' + definitions.replace('codeTabs=new n2,', 'codeTabs=new n2,codeEditing=new n2,'))
    bundle = replace(bundle, 'return e==="plain"?[]:[X9e(e),jAe(),AAe(),bAe()]',
                     'return e==="plain"?[]:[X9e(e),AAe(),e==="markdown"?toolkitCodeMarkdownSyntax:[]]')
    bundle = replace(bundle, 'codeTabs.of([Wi.tabSize.of(jf.tabWidth),Uv.of("\\t")]),Dt.contentAttributes',
                     'codeTabs.of([Wi.tabSize.of(jf.tabWidth),Uv.of("\\t")]),codeEditing.of(toolkitCodeEditing()),Dt.contentAttributes')
    bundle = replace(bundle, 'tabWidth:toolkitCodeTabWidth(t?.tabWidth)}}catch{return {fontSize:12,wrap:true,numbers:true,mono:true,tabWidth:4}}',
                     'tabWidth:toolkitCodeTabWidth(t?.tabWidth),...toolkitCodeConvenience(t)}}catch{return {fontSize:12,wrap:true,numbers:true,mono:true,tabWidth:4,...toolkitCodeConvenience()}}')
    bundle = replace(bundle, 'codeTabs.reconfigure([Wi.tabSize.of(jf.tabWidth),Uv.of("\\t")])]',
                     'codeTabs.reconfigure([Wi.tabSize.of(jf.tabWidth),Uv.of("\\t")]),codeEditing.reconfigure(toolkitCodeEditing())]')
    bundle = replace(bundle, 'document.addEventListener("kulinna:theme",()=>zn.dispatch({effects:bve.reconfigure(yve())}));',
                     '''document.addEventListener("kulinna:theme",()=>{
  zn.dispatch({effects:bve.reconfigure(yve())});
  if(nt&&zs(nt)==="markdown")Cnt(0);
});''')
    bundle = replace(bundle, 'V_(zn.state.doc.toString(),e,i=>Mnt(nt,i,"css"))',
                     'V_(zn.state.doc.toString(),e,i=>Mnt(nt,i,"css"),document.documentElement.dataset.theme)')
    bundle = replace(bundle, '(t.docChanged||t.selectionSet)&&G5(),am(t.startState)',
                     '(t.docChanged||t.selectionSet)&&G5(!t.docChanged),am(t.startState)')
    start = 'function G5(){if(snt.hidden=!nt,'
    end = 'function QZt(){'
    if bundle.count(start) != 1 or bundle.count(end) != 1:
        raise ValueError('Code status anchor differs')
    bundle = bundle[:bundle.index(start)] + 'function G5(caretOnly=false){toolkitCodeUpdateStatus(caretOnly)}' + bundle[bundle.index(end):]
    return header, bundle
