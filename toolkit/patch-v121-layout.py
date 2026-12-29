"""Reflow a changed paragraph up to a stable page boundary in Write."""


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f'Write layout 121 anchor {key[:100]}')
        bundle = bundle.replace(key, replacement, 1)

    # Text marks on ordinary text leave the source order untouched, too.
    edit('if(step?.slice&&Number.isInteger(step.from)&&Number.isInteger(step.to)&&',
         '''if(step?.mark&&Number.isInteger(step.from)&&Number.isInteger(step.to)&&step.from<step.to){
    const from=tr.before.resolve(step.from),to=tr.before.resolve(step.to);
    if(from.depth===1&&from.parent.type.name==="paragraph"&&from.sameParent(to)&&
       from.parent.content.cut(from.parentOffset,to.parentOffset).content.every(node=>node.isText)){
      const old=from.parent,next=tr.doc.child(from.index(0));
      if(old.sameMarkup(next))result={old,next,pos:from.before()};
    }
  }else if(step?.slice&&Number.isInteger(step.from)&&Number.isInteger(step.to)&&''')
    edit('const single=change&&large&&(!old||old.current===current&&old.change?.next===change.old);',
         'const single=change&&(!old||old.current===current&&old.change?.next===change.old);')

    # Capture the available space once, alongside the normal pagination
    # measurements. A run is eligible only between two explicit boundaries.
    edit('function jot(t){let{paper:e,editor:n,settings:r,sheets:i}=t;',
         SOURCE + 'function jot(t){let{paper:e,editor:n,settings:r,sheets:i}=t;')
    edit('function Fen(t,e,n){return Na.widget(t,()=>{let r=document.createElement(n?"span":"div");',
         '''function Fen(t,e,n){const gap121={base:e,size:e};return Na.widget(t,()=>{
         let r=document.createElement(n?"span":"div");gap121.widget=r;''')
    edit('r.style.height=e+"px",r.setAttribute("aria-hidden","true"),r},{side:-1,key:[t,e,n].join(":")})',
         'r.style.height=gap121.size+"px",r.setAttribute("aria-hidden","true"),r},{side:-1,key:[t,e,n].join(":"),gap121})')
    edit('a.classList.add("writer-measuring");try{let j=a.getBoundingClientRect().top;',
         '''a.classList.add("writer-measuring");try{
         for(const gap of activeGaps121.get(o)||[]){
           gap.size=gap.base;
           if(gap.widget?.isConnected)gap.widget.style.height=gap.size+"px";
         }
         activeGaps121.delete(o);
         let j=a.getBoundingClientRect().top;''')
    edit('const blocks=toolkitWriterPageBlockElements(o);o.state.doc.forEach((O,T,index)=>{',
         '''const blocks=toolkitWriterPageBlockElements(o);
    let page121={valid:!f&&!!blocks,zoom:s};
    o.state.doc.forEach((O,T,index)=>{''')
    edit('if(!(M instanceof HTMLElement))return;if(O.type.name==="positioned")',
         '''if(!(M instanceof HTMLElement)){page121.valid=false;return}
      if(O.type.name!=="paragraph"&&O.type.name!=="pageBreak")page121.valid=false;
      if(O.type.name==="positioned")''')
    edit('if(O.type.name==="pageBreak"){b&&x(T,I,!1),b=!0;return}',
         'if(O.type.name==="pageBreak"){if(b)page121.valid=false;b&&x(T,I,!1),b=!0;return}')
    edit('z>g&&x(T,I,!1,z),b=!1;let N=g*h+d-(I+w);',
         '''if(z>g){
        const previous=w;
        x(T,I,!1,z);
        if(b&&O.type.name==="paragraph"){
          page121.anchor=M;
          page121.gap=w-previous;
          page121={valid:!f&&!!blocks,zoom:s};
        }
      }
      b=!1;let N=g*h+d-(I+w);
      const local121=block91.get(M);
      if(!local121||B>N||O.attrs.captionFor)page121.valid=false;
      if(page121.valid){
        local121.page=page121;
        page121.remaining=N-B;
      }''')
    edit('if(box.width!==m.width||box.height!==m.height)return false;',
         '''if(box.width!==m.width)return false;
  if(box.height!==m.height&&!resizeParagraph121(current,m,box))return false;''')
    return header, bundle


SOURCE = r'''
const activeGaps121=new WeakMap();
// The editor already rewrapped the affected paragraph. Absorb its exact CSS
// height difference in the spacer before the next page, preserving that
// page's start, the entire bibliography, and the mapped selection. A soft
// break, overflow, composed text or a mixed-layout page takes the full path.
function resizeParagraph121(current,block,rect){
  const page=block.page;
  if(!page?.valid||!page.anchor?.isConnected||!page.gap||!current.notes.hidden||
     page.zoom!==(parseFloat(current.paper.style.getPropertyValue("--writer-zoom"))||1))return false;
  const delta=(rect.height-block.height)/page.zoom;
  if(!Number.isFinite(delta)||page.remaining-delta<2||page.gap-delta<2)return false;
  const view=current.editor.view;
  if(!view.dom.contains(page.anchor))return false;
  const pos=view.posAtDOM(page.anchor,0)-1;
  const set=AZ.getState(view.state);
  const found=set?.find(pos,pos);
  if(found?.length!==1||found[0].from!==pos||found[0].to!==pos)return false;
  const gap=found[0].spec.gap121;
  if(gap?.size!==page.gap||gap.widget!==page.anchor.previousElementSibling)return false;
  const size=page.gap-delta;
  // The decoration's logical position was mapped by ProseMirror. Only its
  // visual size changes. Do not redispatch a document-wide decoration set.
  if(!activeGaps121.has(view))activeGaps121.set(view,new Set());
  activeGaps121.get(view).add(gap);
  gap.size=size;
  gap.widget.style.height=size+"px";
  page.remaining-=delta;
  page.gap=size;
  block.height=rect.height;
  return true;
}
'''
