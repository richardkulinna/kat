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
    header = replace(header, '<option value="auto">Automatisch</option>\n    <option value="plain">Keine (Klartext)</option>',
                     '<option value="auto">Automatisch (Text)</option>\n    <option value="plain">Keine (Text)</option>')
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
    start = 'function Cnt(t=120){'
    end = 'function Mnt('
    bundle = replace(bundle, bundle[bundle.index(start):bundle.index(end)], 'function Cnt(t){toolkitCodeSchedulePreview(t)}')
    start = 'function VZt(t){'
    end = 'function vk('
    bundle = replace(bundle, bundle[bundle.index(start):bundle.index(end, bundle.index(start))],
                     'function VZt(t){toolkitCodeHandleUpdate(t)}')
    bundle = replace(bundle, 'function yk(){document.dispatchEvent(new Event("kulinna:documents"))}',
                     'function yk(){toolkitCodePublishDocuments()}')
    bundle = replace(bundle, 'text:e.state.doc.toString(),savedText:e.savedText.toString(),named:e.named',
                     'text:toolkitCodeSourceText(e),savedText:toolkitCodeSourceText(e,e.savedText),named:e.named')
    bundle = replace(bundle, 'text:r.state.doc.toString(),savedText:r.dirty?r.savedText.toString():null,',
                     'text:toolkitCodeSourceText(r),savedText:r.dirty?toolkitCodeSourceText(r,r.savedText):null,')
    bundle = replace(bundle, 't?mK():fve=setTimeout(mK,200)',
                     't?mK():fve=setTimeout(mK,wi.some(item=>item.state.doc.length>=toolkitCodeLargeDocument)?550:200)')
    bundle = replace(bundle, 'plain:{name:"Klartext",extensions:["txt"]}', 'plain:{name:"Text",extensions:["txt"]}')
    bundle = replace(bundle, 'e==="plain"?"Klartext":"Quelltext"', 'e==="plain"?"Text":"Quelltext"')
    bundle = replace(bundle, r'vB.options[0].textContent=t?"Automatisch \xB7 "+vF(t):"Automatisch"',
                     'vB.options[0].textContent="Automatisch ("+vF(t||"plain")+")"')
    bundle = replace(bundle, r'for(let[i,o]of e)o.hidden=!Rne(i);for(let i of t)i.textContent=r?r.name+" \xB7 "+r.revision:"Kein Teamprofil aktiv"',
                     '''for(const [area,button] of e){const hidden=!Rne(area);if(button.hidden!==hidden)button.hidden=hidden}
const summary=r?r.name+" · "+r.revision:"Kein Teamprofil aktiv";
for(const node of t)if(node.textContent!==summary)node.textContent=summary''')
    start = 'function G5(){if(snt.hidden=!nt,'
    end = 'function QZt(){'
    if bundle.count(start) != 1 or bundle.count(end) != 1:
        raise ValueError('Code status anchor differs')
    bundle = bundle[:bundle.index(start)] + 'function G5(caretOnly=false){toolkitCodeUpdateStatus(caretOnly)}' + bundle[bundle.index(end):]
    return header, bundle
