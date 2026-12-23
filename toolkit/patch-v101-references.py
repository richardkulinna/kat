"""Write editing and References review. The visual caret is in the shell tail."""
from pathlib import Path


def finalize(html):
    def edit(key, replacement):
        nonlocal html
        if html.count(key) != 1:
            raise ValueError(f"Unexpected motion shell anchor {key[:70]}")
        html = html.replace(key, replacement)

    # Keep the animated caret without mutating ProseMirror nodes. An attribute on
    # the whole editor used to invalidate all descendants twice per keystroke.
    edit('n.id="kt-caret84",n.setAttribute("aria-hidden","true");let c=null,s,a=0;',
         '''n.id="kt-caret84",n.setAttribute("aria-hidden","true");
    let c=null,s,a=0,mask101;
    const mount101=document.createElement("span");
    mount101.style.display="contents";
    mount101.setAttribute("aria-hidden","true");''')
    edit('n.remove(),c.removeAttribute("data-glide84"),c=null',
         '''n.remove(),mask101?(mask101.cancel(),mask101=null):c.removeAttribute("data-glide84"),c=null''')
    edit('c=o,o.setAttribute("data-glide84",""),a=requestAnimationFrame(',
         '''c=o,(()=>{
      const block=o.matches(".writer-document")&&getSelection()?.focusNode?.parentElement?.closest("p,h1,h2,h3,h4,h5,h6,li,td,th");
      if(block&&o.contains(block))mask101=block.animate([{caretColor:"transparent"},{caretColor:"transparent"}],{duration:500,fill:"both"});
      else o.setAttribute("data-glide84","");
    })(),a=requestAnimationFrame(''')
    edit('document.body.append(n),s=n.animate([{transform:"translateX("',
         '''mount101.isConnected||document.body.append(mount101),mount101.append(n),s=n.animate([{transform:"translateX("''')
    return html


def apply(header, bundle):
    root = Path(__file__).parent

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"Unexpected Write/References anchor {key[:80]}")
        bundle = bundle.replace(key, replacement)

    # Plain text input does not affect the bibliography or the citation order.
    # Footnote offsets still depend on the exact text length and use the full path.
    edit('if(!e.some(h=>h.docChanged||h.getMeta("initializeSources")||h.getMeta("citationRefresh")))return null;',
         '''if(!e.some(h=>h.getMeta("initializeSources")||h.getMeta("citationRefresh")||
             h.docChanged&&(!plain91(h)||plain91(h).next.attrs.captionFor)))return null;''')
    edit('  const change=transaction&&plain91(transaction);',
         '''  const change=transaction&&plain91(transaction);
  const cached101=change&&HUe.get(current.editor);
  if(cached101&&cached101.document===transaction.before&&cached101.placement!=="footnote"&&transaction.doc===doc)
    cached101.document=doc;''')
    edit('let i=e.attrs,o=()=>{GUe(r,lh(t),i,n()),r.title="Quelle: "+hi(Ei(i))}',
         '''let i=e.attrs,last101,o=()=>{
        const context=lh(t),pos=n(),title="Quelle: "+hi(Ei(i));
        const key=JSON.stringify([context.showInline&&context.inline(i),context.superscript,
          context.placement==="footnote"&&context.marker(pos),title]);
        if(last101===key)return;
        last101=key;GUe(r,context,i,pos);r.title=title
      }''')
    edit('let e=De===t;t.tab.dataset.selected=String(e),t.tabButton.textContent=t.title+(t.dirty?" *":""),',
         '''let e=De===t;const label101=t.title+(t.dirty?" *":"");
    if(t.tab.dataset.selected===String(e)&&t.tabButton.textContent===label101&&t.tabButton.title===t.title&&
       t.tabButton.tabIndex===(e?0:-1)&&t.tabButton.getAttribute("aria-selected")===String(e)){
      const hide=Ui.length<2&&!t.dirty;
      if(Qot.hidden!==hide)Qot.hidden=hide;
      return;
    }
    t.tab.dataset.selected=String(e),t.tabButton.textContent=label101,''')
    edit(r'document.getElementById("writer-free-label").textContent=r?"In Textfluss zur\xFCck":"Frei positionieren";',
         '''const freeLabel101=document.getElementById("writer-free-label"),label101=r?"In Textfluss zurück":"Frei positionieren";
    if(freeLabel101.textContent!==label101)freeLabel101.textContent=label101;''')
    edit(',a.replaceChildren(...s),a.disabled=s.length===1}a.value=r?String(n.pos):""',
         ''';if(a.options.length!==s.length||s.some((option,index)=>option.value!==a.options[index].value||option.text!==a.options[index].text))
       a.replaceChildren(...s);
    a.disabled=s.length===1}a.value=r?String(n.pos):""''')

    # Keep manual deletions in the local reference model and KREF backups.
    script=(root/"refs-101.js").read_text(encoding="utf-8")
    review=(root/"refs-101-review.js").read_text(encoding="utf-8")
    css=(root/"refs-101.css").read_text(encoding="utf-8")
    edit('function _s(t={}){t??={};',script+'\nfunction _s(t={}){t??={};')
    edit('return{id:e,csl:n,.../^[a-f0-9]{40}', 'return{id:e,csl:n,...(fields101(t).length?{manual101:fields101(t)}:{}),.../^[a-f0-9]{40}')
    edit('await dl(e),vi=e.id,li=null,el=!1,xh(),$l(),Pr(', 'await dl(protect101(e,n)),vi=e.id,li=null,el=!1,xh(),$l(),Pr(')
    edit('let o=qZ(),a=_s({...o,csl:{...o.csl,...i}});',
         '''let o=protect101(qZ(),Ah());
    const live101=hye(o.csl);
    if(!live101||live101.key!==n.key||live101.provider!==n.provider){
      Pr("Die Kennung wurde geändert. Bitte suche noch einmal.");return;
    }
    let a=_s({...o,csl:enrich101(o,i)});''')
    edit(r'Die gefundenen Publikationsangaben werden in die Quelle \xFCbernommen. Sammlung, Notizen und Anh\xE4nge bleiben erhalten.',
         'Nur fehlende Angaben werden ergänzt. Deine Korrekturen und bewusst geleerten Felder bleiben erhalten.')
    edit('s=cEe(i.csl,t.csl),l=i.imageIdentity','s=enrich101(i,t.csl),l=i.imageIdentity')
    edit('  const merged = _s({...current, csl, notes, ...(candidate.credit && {credit: candidate.credit})});',
         '''  const same101=keepEdits101(protect101(current,Ah()),csl);
  const merged = _s({...current, ...(!same101&&{manual101:[]}), csl, notes, ...(candidate.credit && {credit: candidate.credit})});''')
    edit('...undo.written, csl: undo.before.csl, credit: undo.before.credit',
         '...undo.written, manual101: undo.before.manual101, csl: undo.before.csl, credit: undo.before.credit')

    # Match the entire batch, including records from earlier in the same file.
    edit('let o=new Set,a=new Map;for(let{csl:d}of ou.values())rEe(d,o,a);let s=new Map,l=0,c=0,u=0;',
         '''let o=new Set,a=new Map;const index101=["ris","bib","bibtex"].includes(e)?sourceIndex101():null;
    if(!index101)for(let{csl:d}of ou.values())rEe(d,o,a);let s=new Map,l=0,c=0,u=0;''')
    edit('if(!r&&mkt(d.csl,o,a)){','''if(index101){
      const kept=index101.match(d.csl,s);
      if(kept){
        const csl=enrich101(kept,d.csl);
        if(JSON.stringify(csl)!==JSON.stringify(kept.csl)){
          const item={...kept,csl};
          s.set(kept.id,{item,pdf:null});
          index101.add(item);
          c++;
        }else u++;
        continue;
      }
      index101.add(d);
    }else if(!r&&mkt(d.csl,o,a)){''')
    edit('w=cEe(g.csl,d.csl);','w=enrich101(g,d.csl);')
    edit('rEe(d.csl,o,a),h||(d.attachment=null)','index101||rEe(d.csl,o,a),h||(d.attachment=null)')
    edit('return s.size&&ax([...s.keys()]),{added:l,restored:c,ignored:u,first:s.keys().next().value}',
         '''return s.size&&ax([...s.keys()]),{added:l,restored:c,ignored:u,first:s.keys().next().value,
       match101:index101&&[...index101.reasons].join(" oder ")}''')
    edit('a||=d.first,d.lookupState&&cx[d.lookupState]&&s.push(cx[d.lookupState])',
         '''a||=d.first,d.match101&&s.push("Abgleich über "+d.match101+". Vorhandene Angaben bleiben erhalten."),d.lookupState&&cx[d.lookupState]&&s.push(cx[d.lookupState])''')
    edit('    const style=va("refs-preview-style");',review+'\n    const style=va("refs-preview-style");')
    edit('const positions=citations91.filter(x=>x.id===r.id);','const positions=(byId101.get(r.id)||[]).map(pos=>({pos}));')
    edit('    add(duplicatesPanel,"p",groups.length?', '''    add(duplicatesPanel,"small","Bei RIS und BibTeX gleichen wir DOI, Buch-ISBN oder Titel, Autor und Jahr ab. Mehrdeutige Einträge bleiben getrennt.");
    add(duplicatesPanel,"p",groups.length?''')
    if header.count("</head>")!=1:
        raise ValueError("Missing HTML head")
    return header.replace("</head>","<style>"+css+"</style></head>"),bundle
