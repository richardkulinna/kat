"""Incremental citation and paragraph invalidation for Write."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    edit('function QUe(t,e){let n=({transaction:r})=>{(r.docChanged||r.getMeta("citationRefresh"))&&e()}',SOURCE+'''function QUe(t,e){let n=({transaction:r})=>{(r.getMeta("citationRefresh")||r.docChanged&&!plain91(r))&&e()}''')
    edit('let P=M.getBoundingClientRect(),I=(P.top-j)/s,B=P.height/s;', '''let P=M.getBoundingClientRect(),I=(P.top-j)/s,B=P.height/s;
if(O.type.name==="paragraph"&&!f&&B<=d)block91.set(M,{node:O,width:P.width,height:P.height});else block91.delete(M);''')
    edit('toolkitWriterDetailWork = {current, started:initial};','''const change=transaction&&plain91(transaction);
  const old=toolkitWriterDetailWork;
  const single=change&&large&&(!old||old.current===current&&old.change?.next===change.old);
  toolkitWriterDetailWork = {current,started:initial,change:single?change:null,base:old?.base||transaction?.before};''')
    edit('''toolkitWriterCancelDetailWork();
    if (current === De && !aa.hidden && !current.editor.isDestroyed) Kot();''','''const work=toolkitWriterDetailWork;
    toolkitWriterCancelDetailWork();
    if (current === De && !aa.hidden && !current.editor.isDestroyed&&!refresh91(current,work)) Kot();''')
    edit("De.headings.map(({text:r,level:i,pos:o})=>{","De.headings.map((heading91)=>{let {text:r,level:i}=heading91;")
    edit('a.addEventListener("click",()=>De.editor.chain().focus().setTextSelection(o).scrollIntoView().run()),a});cI','a.addEventListener("click",()=>De.editor.chain().focus().setTextSelection(heading91.pos).scrollIntoView().run()),a});cI')
    return header,bundle

SOURCE=r"""
// One shared decision per transaction across all citation node views.
// A text replacement inside one paragraph cannot change citation order or
// content. Footnote positions are resolved against the new doc by lh().
const decisions91=new WeakMap();
function plain91(tr){
  if(decisions91.has(tr))return decisions91.get(tr);
  const step=tr.steps.length===1&&tr.steps[0];
  let result=false;
  if(step?.slice&&Number.isInteger(step.from)&&Number.isInteger(step.to)&&
     !step.slice.openStart&&!step.slice.openEnd&&step.to>=step.from){
    const from=tr.before.resolve(step.from),to=tr.before.resolve(step.to);
    if(from.depth===1&&from.parent.type.name==="paragraph"&&from.sameParent(to)&&
       step.slice.content.content.every(n=>n.isText)&&
       from.parent.content.cut(from.parentOffset,to.parentOffset).content.every(n=>n.isText)){
      const old=from.parent, next=tr.doc.child(from.index(0));
      if(old.sameMarkup(next))result={old,next,pos:from.before()};
    }
  }
  decisions91.set(tr,result);
  return result;
}
const block91=new WeakMap();
function refresh91(current,work){
  if(!work?.change||current.settings.lineNumbers||current.editor.view.composing)return false;
  const {editor}=current,{pos,next}=work.change;
  const node=editor.view.nodeDOM(pos),m=node&&block91.get(node);
  const doc=editor.state.doc,metrics=toolkitWriterMetrics.get(current);
  if(!m||metrics?.doc!==work.base||work.base.nodeAt(pos)!==m.node||doc.nodeAt(pos)!==next||
     !m.node.content.content.every(n=>n.isText||n.type.name==="citation")||
     !ft("writer-comments").hidden||node.querySelector(".writer-page-spacer"))return false;
  const box=node.getBoundingClientRect();
  if(box.width!==m.width||box.height!==m.height)return false;
  // Same paragraph box, same layout. Shift following outline targets in place.
  const delta=next.nodeSize-m.node.nodeSize;
  const count=n=>nye(n.textBetween(0,n.content.size));
  metrics.words+=count(next)-count(m.node);
  current.words=metrics.words;
  if(delta)for(const h of metrics.headings)if(h.pos>pos)h.pos+=delta;
  metrics.doc=doc;
  m.node=next;
  Zot();pC();toolkitWriterAfterLayout(current);
  return true;
}
"""
