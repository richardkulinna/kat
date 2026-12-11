"""Use true disjoint selection in the virtualized Data grid."""

from pathlib import Path


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Data selection anchor changed: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    base = Path(__file__).parent
    script = (base / "toolkit-v059-data-selection.js").read_text(encoding="utf-8")
    styles = (base / "toolkit-v059-data-selection.css").read_text(encoding="utf-8")
    header = replace(header, '</head>', '<style>\n' + styles + '\n</style>\n</head>')

    start = bundle.index('function YB(t,e,n=!1)')
    end = bundle.index('function nnn()', start)
    bundle = bundle[:start] + script + '''
function YB(axis, index, shift = false, additive = false) {
  if (axis !== "sheet") {
    toolkitDataSelectAxis(axis, index, shift, additive);
    return;
  }
  const {bottom, right} = Ost();
  toolkitDataSelectArea({top:0, left:0, bottom, right}, Fye());
}
''' + bundle[end:]

    edits = {
        've.selected=i,n||(ve.anchor=i),r&&tL(i)':
            've.selected=i,n||(ve.anchor=i,toolkitDataSelections.delete(ve)),r&&tL(i)',
        'let t=N1(),e=[];for(let n of ve.cells.keys()){let r=Math.floor(n/80),i=n%80;r>=t.top&&r<=t.bottom&&i>=t.left&&i<=t.right':
            'const selection=toolkitDataSelection();let e=[];for(let n of ve.cells.keys()){let r=Math.floor(n/80),i=n%80;selection.contains(r,i)',
        'N0(!0);let{top:e,left:n,bottom:r,right:i}=N1();':
            'N0(!0);const range=toolkitDataContiguousRange();if(!range)return;let{top:e,left:n,bottom:r,right:i}=range;',
        'let t=ve,e=N1(t);if(e.top===e.bottom)return;':
            'let t=ve,e=toolkitDataContiguousRange(t);if(!e||e.top===e.bottom)return;',
        'd=N1(),h=Hc(),f=i+n*80':
            'd=toolkitDataSelection(),h=Hc(),f=i+n*80',
        'b>=d.left&&b<=d.right),Rk(v,i+b*n':
            'd.column(b)),Rk(v,i+b*n',
        'b>=d.top&&b<=d.bottom),Rk(x,t.scrollLeft':
            'd.row(b)),Rk(x,t.scrollLeft',
        'b>=d.top&&b<=d.bottom&&y>=d.left&&y<=d.right&&j.setAttribute("aria-selected","true")':
            'd.contains(b,y)&&j.setAttribute("aria-selected","true")',
        'YB(r.dataset.axis,Number(r.dataset.index),n.shiftKey),t.focus':
            'YB(r.dataset.axis,Number(r.dataset.index),n.shiftKey,n.ctrlKey||n.metaKey),t.focus',
        't.focus({preventScroll:!0});let o=performance.now(),a=Lk':
            '''t.focus({preventScroll:!0});
if(n.ctrlKey||n.metaKey){toolkitDataSelectArea(Jv(i,i),i,{additive:true,shift:n.shiftKey});return}
let o=performance.now(),a=Lk''',
        'let t=N1(),e=qV({id:$e(),...HOe(t,Hc(),fc(t))})':
            'let t=toolkitDataContiguousRange();if(!t)return;let e=qV({id:$e(),...HOe(t,Hc(),fc(t))})',
        'let i=N1();(i.top!==i.bottom||i.left!==i.right)':
            'let i=toolkitDataContiguousRange();if(!i)return;(i.top!==i.bottom||i.left!==i.right)',
        '  const selection = N1();\n  const active = {...sheet.selected};':
            '  const selection = toolkitDataContiguousRange(sheet);\n  if (!selection) return;\n  const active = {...sheet.selected};',
        've.anchor={row:i.top,column:i.left},L1(i.bottom,i.right,!0,!1);':
            'toolkitDataSelections.delete(ve),ve.anchor={row:i.top,column:i.left},L1(i.bottom,i.right,!0,!1);',
        '  ve.anchor = {row: bounds.top, column: bounds.left};\n  L1(bounds.bottom, bounds.right, true);':
            '  toolkitDataSelections.delete(ve);\n  ve.anchor = {row: bounds.top, column: bounds.left};\n  L1(bounds.bottom, bounds.right, true);',
        'let h=s==="selection"?Jv(u.anchor,u.selected):Vtn(u);':
            '''const selection=s==="selection"&&toolkitDataSelection(u);
if(selection?.disjoint)return{error:toolkitDataSingleRangeMessage};
let h=selection?selection.bounds:Vtn(u);''',
        'let l=Jv(s.anchor,s.selected);return[{id:"sheet",label:"Gesamtes Blatt (belegte Zellen)"},{id:"selection",label:"Markierung "+fc(l),active:l.top!==l.bottom||l.left!==l.right}':
            '''const selection=toolkitDataSelection(s),l=selection.bounds;
return[{id:"sheet",label:"Gesamtes Blatt (belegte Zellen)"},...selection.disjoint?[]:[{id:"selection",label:"Markierung "+fc(l),active:selection.count>1}]''',
        'N0(!0),ve&&zp(e.dataset.copyTableTo,{provider:"data",documentId:ve.id,option:ve.selected.row!==ve.anchor.row||ve.selected.column!==ve.anchor.column?"selection":"sheet"})':
            '''N0(!0);
if(!ve||!toolkitDataContiguousRange())return;
zp(e.dataset.copyTableTo,{provider:"data",documentId:ve.id,option:toolkitDataSelection().count>1?"selection":"sheet"})''',
        'copy(){let i=t();if(!i)return;let o=e(),a=[],s=[],l=[],c=[];':
            'copy(){let i=t();if(!i||toolkitDataSelection(i).disjoint)return;let o=e(),a=[],s=[],l=[],c=[];',
        r'async paste(i){let o=t();if(!o)throw new Error("\xD6ffne zuerst ein Blatt.");let a={...o.selected},s=[],l=[],c=[],u=[],d=new Set':
            r'async paste(i){let o=t();if(!o)throw new Error("\xD6ffne zuerst ein Blatt.");if(toolkitDataSelection(o).disjoint)throw new Error(toolkitDataSingleRangeMessage);let a={...o.selected},s=[],l=[],c=[],u=[],d=new Set',
        'tst({current:()=>ve,bounds:N1,read:Hc,commit:Fu})':
            'tst({current:()=>ve,bounds:()=>toolkitDataSelection().bounds,read:Hc,commit:Fu})',
    }
    for old, new in edits.items():
        bundle = replace(bundle, old, new)

    start = bundle.index('function $B(){if(Vye()')
    end = bundle.index('function Hk()', start)
    bundle = bundle[:start] + '''function $B(){
  Vye();
  const selection=ve&&toolkitDataSelection();
  const range=selection?.bounds;
  const unavailable=!selection||selection.disjoint;
  Me("sort").disabled=Me("fill-down").disabled=unavailable||range.top===range.bottom;
  Me("fill-right").disabled=unavailable||range.left===range.right;
  if(!ve){
    Me("address").value=Me("expression").value=Me("selection").textContent=Me("summary").textContent="";
    return;
  }
  const {row,column}=ve.selected;
  const address=fc(selection.disjoint?selection.primary:range);
  Me("address").value=address;
  if(document.activeElement!==Me("expression"))Me("expression").value=ve.cells.get(tr(row,column))??"";
  Me("selection").textContent=selection.disjoint?"Mehrfachauswahl":address;
  Me("summary").textContent=toolkitDataSelectionSummary(ve,selection);
}
''' + bundle[end:]

    start = bundle.index('for(let n of["copy","cut"])t.addEventListener', bundle.index('function nnn()'))
    end = bundle.index('function Qye()', start)
    bundle = bundle[:start] + '''
for(const type of ["copy","cut"])t.addEventListener(type,event=>{
  if(ve&&event.target===t&&event.clipboardData)toolkitDataCopySelection(event,type==="cut");
});
t.addEventListener("paste",event=>{
  if(ve&&event.target===t&&event.clipboardData)toolkitDataPasteSelection(event);
});
}
''' + bundle[end:]
    return header, bundle
