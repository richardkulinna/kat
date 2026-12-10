"""Keep Data media and their attached sources together during canvas transforms."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Data group anchor changed: {old[:120]!r} ({bundle.count(old)})")
        bundle = bundle.replace(old, new, 1)

    script = (ROOT / 'toolkit-v051-data-groups.js').read_text(encoding='utf-8')
    styles = (ROOT / 'toolkit-v051-data-groups.css').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + styles + '</style>\n</head>', 1)
    patch('function Iye(t,e,n,r,i){', script + '\nfunction Iye(t,e,n,r,i){')
    patch('captionColumn:o(t.captionColumn,80),...typeof t.generatedCaption',
          'captionColumn:o(t.captionColumn,80),...toolkitDataCaptionGeometry(t.captionGeometry)&&{captionGeometry:toolkitDataCaptionGeometry(t.captionGeometry)},...typeof t.generatedCaption')
    patch('let B=uA(b,v,k),z=B.column*o-u+3,N=(e.frozenTop&&B.row===0?0:B.row*a-c)+3;',
          'let B=toolkitDataCaptionPlacement(b,w,o/i,a/i),z=k*o-u+3+B.x*i,N=(e.frozenTop&&!v&&c>0?0:v*a-c)+3+B.y*i;')
    patch('if(z<d&&z+320*i>0&&N<h&&N+400*i>0)', 'if(z<d&&z+B.width*i>0&&N<h&&N+400*i>0)')
    patch('H.textContent!==b.caption&&(H.textContent=b.caption),Object.assign(H.style,{left:z+"px",top:N+"px",width:300*i+"px",fontSize:11*i+"px"})',
          'toolkitDataRenderCaption(H,b.caption,B,i),Object.assign(H.style,{left:z+"px",top:N+"px"})')
    patch('for(let[w,b]of VZ)f.has(w)||(b.button.remove(),VZ.delete(w))}var xC=',
          'for(let[w,b]of VZ)f.has(w)||(b.button.remove(),VZ.delete(w));toolkitDataGroupFrame(t,e,e&&tr(e.selected.row,e.selected.column))}var xC=')
    patch('let c=uA(s,l.row,l.col);if(Bye(c.column,c.row)!==n)continue;let u=document.createElement("span");u.className="data-layout-caption",u.textContent=s.caption,Rye(u,(c.column-o.col)*Mr.cellWidth+3,(c.row-o.row)*Mr.cellHeight+3,300),t.append(u)',
          'let c=toolkitDataCaptionPlacement(s,a,Mr.cellWidth,Mr.cellHeight);'
          'let column=Nk(l.col+Math.floor(c.x/Mr.cellWidth),79),row=Nk(l.row+Math.floor(c.y/Mr.cellHeight),999);'
          'if(Bye(column,row)!==n)continue;let u=document.createElement("span");u.className="data-layout-caption";if(i)u.dataset.captionKey=a;'
          'toolkitDataRenderCaption(u,s.caption,c,1),Rye(u,(l.col-o.col)*Mr.cellWidth+3+c.x,(l.row-o.row)*Mr.cellHeight+3+c.y,c.width),t.append(u)')
    patch('let a=n(o);if(!a)return;let s=i.clientX,l=i.clientY,c=i.target.closest(".data-layout-resize")',
          'let a=n(o);if(!a)return;const linked=toolkitDataGroupContext(o,a);let s=i.clientX,l=i.clientY,c=i.target.closest(".data-layout-resize")')
    patch('x={rotation:I,dx:b.x,dy:b.y},o.style.rotate=I+"deg";return',
          'x={rotation:I,dx:b.x,dy:b.y},o.style.rotate=I+"deg";toolkitDataGroupImagePreview(linked,a.item,{...a.item,...x},m);return')
    patch('o.style.translate=(P.x-b.x)*m+"px "+(P.y-b.y)*m+"px"},A=j=>',
          'o.style.translate=(P.x-b.x)*m+"px "+(P.y-b.y)*m+"px";toolkitDataGroupImagePreview(linked,a.item,{...a.item,...x},m)},A=j=>')
    patch('o.ownerDocument.removeEventListener("keydown",S),k?.remove(),o.style.translate="",o.style.rotate=b.rotation+"deg",c&&(o.style.width=g,o.style.height=w),j.type==="pointerup"&&v&&r(a,x.dx,x.dy,{duplicate:h,...x})',
          'o.ownerDocument.removeEventListener("keydown",S),k?.remove(),o.style.translate="",o.style.rotate=b.rotation+"deg",'
          'c&&(o.style.width=g,o.style.height=w),toolkitDataResetImagePreview(linked),'
          'linked&&toolkitDataGroupFrame(linked.layer,linked.sheet,linked.key),j.type==="pointerup"&&v&&r(a,x.dx,x.dy,{duplicate:h,...x,linked})')
    patch('if(Number.isFinite(d.rotation)&&(f.rotation=d.rotation),d.size&&Object.assign(f,{size:d.size,ratio:d.ratio}),d.duplicate)',
          'if(Number.isFinite(d.rotation))f.rotation=d.rotation;if(d.size)Object.assign(f,{size:d.size,ratio:d.ratio});'
          'if(l.caption){const cells=toolkitDataGroupCells(ve,d.linked?.layout);const caption=d.linked?.base??toolkitDataCaptionPlacement(l,s,cells.width,cells.height);'
          'f.captionGeometry=d.linked?.isolated?caption:toolkitDataTransformCaption(l,f,caption)}if(d.duplicate)')
    patch('dx:c+(p-h%80)*Mr.cellWidth,dy:u+(m-Math.floor(h/80))*Mr.cellHeight}}return Fu(ve,{media:',
          'dx:c+(p-h%80)*Mr.cellWidth,dy:u+(m-Math.floor(h/80))*Mr.cellHeight};'
          'if(f.captionGeometry)f.captionGeometry={...f.captionGeometry,x:f.captionGeometry.x+(p-h%80)*Mr.cellWidth,'
          'y:f.captionGeometry.y+(m-Math.floor(h/80))*Mr.cellHeight}}return Fu(ve,{media:')
    patch('return c&&{key:l,item:c,scale:Oh/100,cssScale:Oh/100}',
          'return c&&{sheet:ve,key:l,item:c,scale:Oh/100,cssScale:Oh/100}')
    patch('x=>(m=Number(x.dataset.objectKey),{scale:g,key:m,item:t.media.get(m)})',
          'x=>(m=Number(x.dataset.objectKey),{sheet:t,scale:g,key:m,item:t.media.get(m)})')
    patch('s("[data-print]").onclick=i,Lye(u,', 's("[data-print]").onclick=i,toolkitDataBindLinkedGroups(u,()=>t,(key,refresh)=>{m=key;w(refresh===true)}),Lye(u,')
    patch('Number(I.dataset.objectKey)===m?"true":"false");let j=S&&WZ(m)',
          'Number(I.dataset.objectKey)===m?"true":"false");toolkitDataGroupFrame(u,t,m);let j=S&&WZ(m)')
    patch('a({...c,captionRow:l.row-ve.selected.row,captionColumn:l.column-ve.selected.column})',
          'a({...c,captionGeometry:undefined,captionRow:l.row-ve.selected.row,captionColumn:l.column-ve.selected.column})')
    start = bundle.index('Me("media-layer").addEventListener("pointerdown",s=>{let l=s.target.closest("[data-caption-key]")')
    end = bundle.index('Me("media-layer").addEventListener("click"', start)
    bundle = (bundle[:start] + 'toolkitDataBindLinkedGroups(Me("media-layer"),()=>ve,key=>{'
              'L1(Math.floor(key/80),key%80,!1,!1);Me("tab-insert").click();Me("scroll").focus({preventScroll:true})}),' + bundle[end:])
    return header, bundle
