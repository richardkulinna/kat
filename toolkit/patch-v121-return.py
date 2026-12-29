"""Return to the same selection after correcting a linked reference."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){','''var editingSource121;
function releaseSource121(){
  const link=editingSource121;
  editingSource121=null;
  if(!link)return;
  link.editor.off("transaction",link.map);
  link.editor.off("destroy",releaseSource121);
  return link;
}
function visitSource121(t,id){
  if(t==="references"&&_u==="references"){
    if(id&&editingSource121?.source!==id)releaseSource121();
    return;
  }
  const last=releaseSource121();
  if(t==="writer"&&_u==="references"&&last&&last.editor===De?.editor)return last;
  if(t!=="references"||_u!=="writer"||!id||!De||De.placeholder||De.editor.isDestroyed)return;
  const editor=De.editor;
  const link={source:_n(id)?.id||id,editor,selection:editor.state.selection.getBookmark()};
  link.map=({transaction})=>{
    if(transaction.docChanged)link.selection=link.selection.map(transaction.mapping);
  };
  editor.on("transaction",link.map);
  editor.on("destroy",releaseSource121);
  editingSource121=link;
}
function resumeSource121(link){
  const editor=link?.editor;
  if(!editor||editor.isDestroyed||_u!=="writer"||editor!==De?.editor)return;
  const {state,view}=editor,selection=link.selection.resolve(state.doc);
  view.dispatch(state.tr.setSelection(selection).setMeta("addToHistory",false).scrollIntoView());
  view.focus();
  requestAnimationFrame(()=>{
    if(editor!==De?.editor||editor.isDestroyed||!view.hasFocus()||!editor.state.selection.eq(selection))return;
    const scroller=va("writer-scroll");
    if(!scroller)return;
    const port=scroller.getBoundingClientRect(),caret=view.coordsAtPos(selection.head);
    if(caret.top<port.top+36||caret.bottom>port.bottom-24){
      scroller.scrollBy({top:caret.top-port.top-port.height*.35,behavior:"instant"});
    }
  });
}
function corrected121(record){
  const link=editingSource121;
  if(!link||link.source!==record.id)return;
  setTimeout(()=>{
    if(editingSource121!==link||link.editor!==De?.editor||link.editor.isDestroyed||
        _u!=="references"||vi!==link.source||li||vC()||document.querySelector("dialog[open]"))return;
    us("writer",{focus:false});
  },0);
}
document.addEventListener("kulinna:account-change",releaseSource121);
function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){''')
    edit('if(t!==_u)switching98();if(t!=="home")caller91=null;', '''const back121=visitSource121(t,e);
if(t!==_u)switching98();if(t!=="home")caller91=null;''')
    edit('r&&i.focus?.(e,n)}function e4(t)', 'back121?resumeSource121(back121):r&&i.focus?.(e,n)}function e4(t)')
    edit('toolkitDocumentVersions.referenceChanged(t.id),t}async function aEe','toolkitDocumentVersions.referenceChanged(t.id),n&&corrected121(t),t}async function aEe')
    edit('  for(const row of rows){\n    const li=add(list,"li","");','''  let start121=0;
  function show121(){
    more121.remove();
    const batch=document.createDocumentFragment(),end=Math.min(start121+24,rows.length);
    for(;start121<end;start121++){
    const row=rows[start121];
    const li=add(batch,"li","");''')
    edit('    add(li,"div",row.context);\n  }\n  const actions=add(dlg,','''    add(li,"div",row.context);
    }
    list.append(batch);
    if(start121<rows.length){
      more121.textContent="Weitere Fundstellen ("+(rows.length-start121)+")";
      list.after(more121);
    }
  }
  const more121=add(dlg,"button","");
  more121.onclick=show121;
  show121();
  const actions=add(dlg,''')
    edit('  more121.onclick=show121;', '''  more121.onclick=()=>{
    const index=start121;
    show121();
    const row=list.children[index];
    if(row){row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:"start"});}
  };''')
    edit('accept=add(actions,"button","Übernehmen");','accept=add(actions,"button","Übernehmen");cancel.autofocus=true;')
    return header.replace('</head>','''<style>
#source-impact109[open]{display:flex;flex-direction:column;gap:var(--x,8px);padding:clamp(14px,calc(2 * var(--x,8px)),24px)}
#source-impact109 :is(h2,p,ol,footer){margin:0}
#source-impact109 ol{overflow:auto;scrollbar-gutter:stable;min-height:min(20dvh,7rem);overscroll-behavior:contain}
#source-impact109 ol li{scroll-margin-block:var(--x,8px)}
#source-impact109 ol li+li{border-top:1px solid color-mix(in srgb,currentColor 14%,transparent);padding-top:var(--x,8px)}
#source-impact109 ol li small{line-height:1.55}
#source-impact109 button,#source-impact109 footer{flex-shrink:0}
#source-impact109 footer{align-items:center}
#source-impact109 p{max-height:12dvh;overflow:auto;flex-shrink:0}
</style></head>''',1),bundle
