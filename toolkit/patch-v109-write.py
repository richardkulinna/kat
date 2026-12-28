"""Write 0.109: review actual citation locations and preview local source edits."""
from pathlib import Path


def apply(header, bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(f'Write 109 anchor {key[:100]}')
        bundle=bundle.replace(key,replacement)
    # A numeric reference can have a locator even if the style omits it.
    # Preserve each note's locator, including across mode changes and exports.
    edit('function bg(t,e="apa"){let n=', 'function bg(t,e="apa",Ei=resolveCitation109){let n=')
    edit('return{inline:g,full:m,number:f,', '''function inline109(ref,mode="auto"){
  const label=g(ref,mode);
  if(!ref.locator||mode==="full"||!Ei(ref))return label;
  if(mode==="number"||mode==="brackets"||o)
    return label+", S. "+ref.locator;
  if(n==="vancouver"&&!/(?:S\\.|p{1,2}\\.|Seite)\\s*/iu.test(label))
    return label+", S. "+ref.locator;
  return label;
}
return{inline:inline109,full:m,number:f,''')
    edit('function Ei(t){return _n(t.sourceId)?.csl??t.fallback}', 'function Ei(t){return _n(t.sourceId)?.csl??t.fallback}function resolveCitation109(t){return Ei(t)}')
    # Keep one multi-line note together, but allow a page break between notes.
    edit('style:"FootnoteText",keepNext:false,pageBreakBefore:false,',
         'style:"FootnoteText",keepLines:true,keepNext:index+1<lines.length,pageBreakBefore:false,')
    edit('g=Math.max(g,Math.floor((I+w+B-1)/h))})}finally', '''g=Math.max(g,Math.floor((I+w+B-1)/h))});
    if(!t.notes.hidden){
      const notes=[...t.notes.querySelectorAll("li")];
      const rects=notes.map(item=>item.getBoundingClientRect());
      const gap=rects.length?(rects[0].top-t.notes.getBoundingClientRect().top)/s:0;
      const pads=rects.map(({top,height},idx)=>{
        const heading=idx===0?gap:0;
        const start=(top-j)/s+w-heading;
        const size=height/s+heading;
        const remaining=g*h+d-start;
        const pad=remaining+1<Math.min(d,size)?Math.max(0,Math.ceil((g+1)*h-start)):0;
        w+=pad;
        g=Math.max(g,Math.floor((start+size+pad-1)/h));
        return pad;
      });
      t.notes.style.setProperty("--note109",(pads[0]||0)+"px");
      notes.forEach((item,idx)=>{if(idx)item.style.setProperty("--note109",pads[idx]+"px")});
    }
  }finally''')
    # Reuse the read-only library view. Match literal placeholders individually.
    edit('const editor91=writeEditor(),citations91=[],issues91=[],lists91=[];',
         'const editor91=writeEditor(),citations91=[],issues91=[],lists91=[],media109=new Set();')
    edit('if(node.type.name==="bibliography")lists91.push(pos);','''if(node.type.name==="bibliography")lists91.push(pos);
      if(node.type.name==="image"){
        const credit=Qq({...attrs,kind:"image"});
        const source=credit&&vkt(credit,false);
        if(source)media109.add(source.id);
      }''')
    i=bundle.index('      if(node.isText&&(/\\[(?:\\s*|\\?|beleg fehlt')
    j=bundle.index('    });',i)
    edit(bundle[i:j],r'''      if(node.isText){
        for(const m of node.text.matchAll(/\[\s*(?:\?|beleg fehlt|quelle fehlt|quelle|citation needed|todo|platzhalter|\.{3}|…)?\s*\]|\{\{[^{}\n]{1,120}\}\}/giu))
          issues91.push(["Platzhalter "+m[0],pos+m.index,m[0].length]);
        if(node.marks.some(mark=>mark.type.name==="link"&&!mark.attrs.href?.trim()))
          issues91.push(["Offener Verweis",pos,node.nodeSize]);
      }
''')
    edit('function jump91(pos,row){','function jump91(pos,row,length){')
    edit('modal.close();us("writer",{focus:false});\n      if(De?.editor!==editor91','modal.close();if(_u!=="writer"||document.body.dataset.overview)us("writer",{focus:false});\n      if(De?.editor!==editor91')
    edit('if(node.isText)cmd.setTextSelection({from:pos,to:pos+node.nodeSize});',
         'if(node.isText)cmd.setTextSelection({from:pos,to:pos+(length||node.nodeSize)});')
    edit('for(const [label,pos] of issues91)button(summary91,label+" · "+pos,()=>jump91(pos));',
         '''for(const [label,pos,length] of issues91){
      const doc=editor91.state.doc;
      const context=doc.textBetween(Math.max(0,pos-25),Math.min(doc.content.size,pos+(length||1)+25)," ").trim();
      const entry=button(summary91,label+(context?" · "+context:""),()=>jump91(pos,undefined,length));
      entry.className="issue109";
    }''')
    edit('filter.add(new Option("Zitiert ("+inText+")","cited"));','''filter.add(new Option("Zitiert ("+inText+")","cited"));
      if(editor91){
        const unused=rows101.filter(row=>!row.positions.length&&!media109.has(row.id)).length;
        filter.add(new Option("Nicht verwendet ("+unused+")","unused"));
        if(unused){
          const jump=button(summary91,"Nicht verwendet · "+unused,()=>{
            filter.value="unused";search.value="";limit=5;draw();
            filter.focus();section.scrollIntoView({block:"start"});
          });
          jump.id="unused109";
          add(summary91,"small","Alle Bibliotheksquellen ohne Verweis im aktuellen Text. Quellen für andere Arbeiten kannst du behalten.");
        }
      }''')
    edit('filter.value==="cited"?row.positions.length:row.missing.length',
         'filter.value==="cited"?row.positions.length:filter.value==="unused"?!row.positions.length&&!media109.has(row.id):row.missing.length')
    # Reuse the index from the initial pass instead of traversing the entire
    # document and creating another button for every citation on opening.
    i=bundle.index('    const write=q(".ra-write");')
    j=bundle.index('    const duplicatesPanel=q(".ra-duplicates")',i)
    edit(bundle[i:j],'''    const write=q(".ra-write");
    if(!citations91.length)add(write,"p",editor91?"Keine verknüpften Belege im Haupttext.":"Öffne ein Dokument in Write, um die Verknüpfungen zu prüfen.");
    else {
      let offset=0;
      const more=button(write,"Weitere Belege anzeigen",drawCitations109);
      function drawCitations109(){
        const batch=citations91.slice(offset,offset+12);
        for(const {pos,id} of batch){
          const node=editor91.state.doc.nodeAt(pos),r=_n(id);
          const issue=!r?"Quelle fehlt":node.attrs.annotationId&&!r.annotations?.some(a=>a.id===node.attrs.annotationId)?"Seitenbeleg fehlt":
            r.attachment?.pages&&Number(node.attrs.locator)>r.attachment.pages?"Seite außerhalb der PDF":"Verknüpft";
          button(write,issue+" · "+hi(r||node.attrs.fallback),()=>jump91(pos));
        }
        offset+=batch.length;
        more.hidden=offset>=citations91.length;
        write.append(more);
      }
      drawCitations109();
    }
''')
    # Source previews are read-only and never touch the persisted library.
    key='async function Atn(t){'
    edit(key,Path(__file__).with_name('write-109.js').read_text()+'\n'+key)
    edit('),await dl(protect101(e,n)),vi=e.id,',''');
      if(!await approveSource109(e))return;
      await dl(protect101(e,n)),vi=e.id,''')
    edit('await dl(_s({...r,csl:{...r.csl,title:n}})),el=Nu=!1', '''const next=_s({...r,csl:{...r.csl,title:n}});
    if(!await approveSource109(next))return;
    await dl(next),el=Nu=!1''')
    edit('li?li=a:await dl(a),el=!1','if(!li&&!await approveSource109(a))return;li?li=a:await dl(a),el=!1')
    edit('li?li=s:await dl(s),el=!1','if(!li&&!await approveSource109(s))return;li?li=s:await dl(s),el=!1')
    edit('else await dl(merged);','else if(await approveSource109(merged))await dl(merged);else return;')
    return header.replace('</head>','''<style id="write109">
.writer-footnotes li{break-inside:avoid;page-break-inside:avoid;overflow-wrap:anywhere}
.writer-footnotes strong{break-after:avoid}
.writer-footnotes li:first-child{break-before:avoid}
@media screen{
.writer-paper .writer-footnotes{margin-block-start:calc(1.3em + var(--note109,0px))}
.writer-paper .writer-footnotes li+li{margin-block-start:var(--note109,0px)}
.writer-paper:has(.writer-measuring) .writer-footnotes{margin-block-start:1.3em}
.writer-paper:has(.writer-measuring) .writer-footnotes li+li{margin-block-start:0}
}
html:root body dialog#refs-audit-dialog[open]{--x101:var(--x,8px)}
#refs-audit-dialog .issue109{display:block;text-align:start;white-space:normal;overflow-wrap:anywhere;max-width:100%}
#source-impact109{width:min(38rem,94vw);max-height:86dvh;overflow:auto;overflow-wrap:anywhere}
#source-impact109 h2{margin-block:0 .5em}
#source-impact109 li{margin-block:1em}
#source-impact109 small{display:block}
#source-impact109 footer{display:flex;flex-wrap:wrap;justify-content:end;gap:var(--x,8px)}
</style></head>''',1),bundle
