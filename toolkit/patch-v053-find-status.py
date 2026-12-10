"""Refine Find editing and render the line jump in Code's top panels."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'Find patch expected one match for {old[:90]!r}')
    return text.replace(old, new, 1)


def apply(header, bundle):
    header = replace(header, 'data-cmd="close-find" data-ui-icon="x" aria-label="Suche schließen" title="Suche schließen (Esc)"></button>',
        'data-cmd="close-find" data-toolkit-no-icon data-toolkit-close-symbol aria-label="Suche schließen" title="Suche schließen (Esc)">×</button>')
    header = replace(header, 'id="slides-find-title">Suchen und Ersetzen</h2><button type="button" data-icon="x" aria-label="Schließen" data-slide-dialog-close></button>',
        'id="slides-find-title">Suchen und Ersetzen</h2><button type="button" data-toolkit-no-icon data-toolkit-close-symbol aria-label="Suche schließen" data-slide-dialog-close>×</button>')
    source = (ROOT / 'toolkit-v053-find.js').read_text(encoding='utf-8')
    anchor = 'var Ok=new Nr("writerFind"),'
    bundle = replace(bundle, anchor, source + '\n' + anchor)
    start = bundle.index('function aot(')
    end = bundle.index('var sot=ir.create', start)
    bundle = bundle[:start] + 'function aot(t,e,n,r){return toolkitWriterFindMatches(t,e,n,r)}' + bundle[end:]
    bundle = replace(bundle, 'decorations(t){let e=Ok.getState(t);return Vr.create(t.doc,e.matches.map(({from:n,to:r},i)=>Na.inline(n,r,{class:i===e.index?"writer-search-current":"writer-search-hit"})))}',
        'decorations:toolkitWriterFindDecorations')
    bundle = replace(bundle, 'function OZ(){Object.assign(De.find,{query:Tk.value,matchCase:Kbe.checked,wholeWord:Zbe.checked,resultsVisible:!0}),IZ(),Tbe(De.editor,De.find.query,De.find.matchCase,De.find.wholeWord)}',
        'function OZ(){toolkitWriterFindCapture(De);toolkitFlushWriterFind(De)}')
    bundle = replace(bundle, 'Tk.addEventListener("input",OZ)', 'Tk.addEventListener("input",toolkitScheduleWriterFind)')
    bundle = replace(bundle, 'function vZ(t,e=1){let{matches:n,index:r}=dC(t);',
        'function vZ(t,e=1){if(t===De?.editor)toolkitFlushWriterFind(De);let{matches:n,index:r}=dC(t);')
    bundle = replace(bundle, 'function cot(t,e,n){let{matches:r,index:i,query:o,matchCase:a,wholeWord:s}=dC(t),',
        'function cot(t,e,n){if(t===De?.editor)toolkitFlushWriterFind(De);let{matches:r,index:i,query:o,matchCase:a,wholeWord:s}=dC(t),')
    bundle = replace(bundle, 'case"close-find":De.find.mode=null,MZ(),Tbe(e,"",!1,!1),L0();',
        'case"close-find":De.find.mode=null,toolkitFlushWriterFind(De),rA.removeAttribute("aria-busy"),MZ(),Tbe(e,"",!1,!1),L0();')
    bundle = replace(bundle, 'rA.addEventListener("click",i=>{let o=i.target.closest("[data-result]");',
        'rA.addEventListener("click",i=>{if(rA.getAttribute("aria-busy")==="true")return;let o=i.target.closest("[data-result]");')
    bundle = replace(bundle, 'zB.hidden=!t.mode,Tk.value=t.query,',
        'zB.hidden=!t.mode,toolkitWriterSearchPending.has(De)?rA.setAttribute("aria-busy","true"):rA.removeAttribute("aria-busy"),Tk.value!==t.query&&(Tk.value=t.query),')
    # Bounded source neighborhoods avoid rebuilding an entire long paragraph for each of the 80 excerpts.
    start = bundle.index('function lot(')
    end = bundle.index('function cot(', start)
    bundle = bundle[:start] + r'''function lot(doc,{from,to}){
  const pos=doc.resolve(from),block=pos.parent,offset=pos.parentOffset,end=offset+to-from;
  const line=block.textBetween(Math.max(0,offset-42),Math.min(block.content.size,end+42)," ","\uFFFC");
  const start=offset-Math.max(0,offset-42),length=to-from;
  const left=[...line.slice(0,start)],right=[...line.slice(start+length)];
  return [(offset>42||left.length>34?"…":"")+left.slice(-34).join(""),line.slice(start,start+length),
    right.slice(0,38).join("")+(end+42<block.content.size||right.length>38?"…":"")].map(s=>s.replace(/[\s\uFFFC]+/gu," "));
}''' + bundle[end:]

    bundle = replace(bundle, 'if(n&&n!=t.root.activeElement){let r=Jwe(t.state,e.query.spec);r.valid&&t.dispatch({effects:fB.of(r)}),n.focus(),n.select()}',
        'if(n){n.focus();n.select()}')
    bundle = replace(bundle, 'name:"close",onclick:()=>Utt(e),"aria-label":Tf(e,"close"),type:"button"',
        'name:"close",onclick:()=>Utt(e),"aria-label":Tf(e,"close"),"data-toolkit-no-icon":"","data-toolkit-close-symbol":"",type:"button"')
    bundle = replace(bundle, 't.focus()}),{dom:e}}function BZt(', 't.focus()}),{dom:e,top:true}}function BZt(')
    bundle = replace(bundle, ',{key:"Mod-Alt-g",run:vZt}', '')
    bundle = replace(bundle, 'e!=t.startState.field(mk)||t.docChanged||t.selectionSet||t.viewportChanged',
        'e.panel!==t.startState.field(mk).panel||!toolkitSameCodeQuery(e.query.spec,t.startState.field(mk).query.spec)||t.docChanged||t.selectionSet||t.viewportChanged')
    return header, bundle
