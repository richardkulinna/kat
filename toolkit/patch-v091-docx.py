"""Write 0.91. Stable native Word footnotes including multi-paragraph notes."""

def apply(header, bundle):
    def edit(key, value):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"Unexpected footnote export anchor: {key}")
        bundle = bundle.replace(key, value)

    # Count once per export. Keep the counter outside the enumerable Word notes.
    edit("function aet(t,e,n,formatColor)", """const noteIds91=new WeakMap();
function aet(t,e,n,formatColor)""")
    edit("""let u=Object.keys(n).length+1;return n[u]={children:t.attrs.text.split(`
`).map(d=>new Fr(d))},new HXe(u)""", r"""const u=(noteIds91.get(n)??Object.keys(n).length)+1;
noteIds91.set(n,u);
const lines=String(t.attrs?.text??"").replace(/\r\n?/g,"\n").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").split("\n");
n[u]={children:lines.map((text,index)=>new Fr({
    style:"FootnoteText",keepNext:false,pageBreakBefore:false,
    spacing:{before:0,after:0,line:240,lineRule:"auto"},
    children:[new pd({text:(index===0?" ":"")+text,size:20})]
}))};
return new HXe(u)""")
    edit('i.dataset.noteText=[...r.children].map(o=>o.textContent.trim()).filter(Boolean).join(',
         'i.dataset.noteText=[...r.children].map(o=>o.textContent.trim()).join(')
    edit("function det(t){let e=t.settings",PRINT91+"function det(t){let e=t.settings")
    edit("let f=het(t),p=Wme(f,e);","let f=het(t),p=Wme(f,e);writerPrintNotes91(f,t.editor);")
    edit("n.replaceChildren(r,f),bae(f,",'r.textContent+="@media print{html:root:has(#print-document),html:root body:has(#print-document),html:root body #print-document{background:white!important}}",n.replaceChildren(r,f),bae(f,')
    return header,bundle

PRINT91 = """
function writerPrintNotes91(article,editor){
  article.style.setProperty("background-color","var(--document-paper,#fff)","important");
  const block=article.querySelector(":scope > .writer-footnotes");
  if(!block)return;
  block.style.setProperty("background","transparent","important");
  const notes=B7(editor), breaks=[...article.querySelectorAll(":scope > [data-page-break]")];
  const refs=[...article.querySelectorAll(lh(editor).placement==="footnote"?
    "sup[data-note-text],[data-writer-citation]":"sup[data-note-text]")];
  if(!breaks.length || refs.length!==notes.length)return;
  let start=0;
  for(const end of [...breaks,block]){
    let limit=start;
    while(limit<refs.length && refs[limit].compareDocumentPosition(end)&Node.DOCUMENT_POSITION_FOLLOWING)limit++;
    if(limit===start)continue;
    const section=block.cloneNode(false);
    cI(section,notes.slice(start,limit));
    section.querySelector("ol").start=start+1;
    end.before(section);start=limit;
  }
  block.remove();
}
"""
