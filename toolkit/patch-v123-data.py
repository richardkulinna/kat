"""Reuse visible CSV cells without disturbing the exact-decimal evaluator."""


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"CSV 123 anchor {key[:100]}")
        bundle = bundle.replace(key, replacement, 1)

    # A cached subset is valid for any longer literal containing that string,
    # including a prefix inserted at the beginning of a previously typed term.
    edit('prefix.length>depth111&&needle.startsWith(prefix)',
         'prefix.length>depth111&&needle.includes(prefix)')
    edit('if(rows||change||column!==col)filters111.clear();',
         'if(rows||change?.col===col||column!==col)filters111.clear();')
    edit('    const result=indexes.subarray(0,used);',
         '    const result=indexes.subarray(0,used), total123=display(sum);')
    edit('indexes:result.slice(),count,total:display(sum)', 'indexes:result.slice(),count,total:total123')
    edit('indexes:result,count,total:display(sum)', 'indexes:result,count,total:total123')
    # Data rows are ordinary text. They must not acquire transient animations
    # or get removed and reinserted on every keystroke.
    edit('#csv93 [role=status],[contenteditable],textarea,pre,',
         '#csv93 [role=status],#csv93 [role=table],[contenteditable],textarea,pre,')
    edit('''  function paint(){
    if(!headers||grid.hidden)return;
    const pos=grid.scrollTop, bottom111=pos+grid.clientHeight;''',
         '''  let reset123=false;
  function paint(reset){
    if(!headers||grid.hidden)return;
    const old=grid.scrollTop,pos=reset===true?0:old,bottom111=pos+grid.clientHeight;
    if(old!==pos)grid.scrollTop=pos;''')
    start = bundle.index('    function line(fields,n,rowID){', bundle.index('function csv93(){'))
    end = bundle.index('    const target=canvas.querySelector(', start)
    edit(bundle[start:end], r'''    let linkedRows123=0;
    function slot(){
      const old=canvas.children[linkedRows123++];
      if(old)return old;
      const row=document.createElement('div');
      canvas.append(row);
      return row;
    }
    function line(fields,n,rowID){
      const row=slot();
      if(!row.hasAttribute('role'))row.setAttribute('role','row');
      if(row.getAttribute('aria-rowindex')!==String(n))row.setAttribute('aria-rowindex',n);
      const h=heights.has(rowID)?heights.get(rowID)+'px':'';
      if(row.style.height!==h)row.style.height=h;
      for(let j=0;j<fields.length;j++){
        let cell=row.children[j];
        if(!cell){
          cell=document.createElement('span');
          cell.setAttribute('role',n===1?'columnheader':'cell');
          if(n!==1)cell.tabIndex=-1;
          cell.append(document.createTextNode(''));
          row.append(cell);
        }
        const label=fields[j],w=columns[j]+'px';
        const changed=cell.firstChild.data!==label;
        if(changed){cell.firstChild.data=label;cell.title=label}
        if(cell.style.width!==w)cell.style.width=w;
        if(n===1)continue;
        const key=rowID*80+j,ref=String(key);
        if(changed||cell.dataset.key!==ref){
          cell.dataset.key=ref;
          cell.setAttribute('aria-label',name(key)+' '+label);
        }
        if(cell.tabIndex!==-1)cell.tabIndex=-1;
        cell.classList.toggle('changed102',edits.has(key));
        cell.classList.toggle('selected102',key===selected);
      }
    }
    line(headers,1);
    const space=slot(),offset=topAt(start)+'px';
    if(space.style.height!==offset)space.style.height=offset;
    for(let i=start;i<indexes.length&&(i<start+22||topAt(i)<bottom111+64);i++)
      line(rows[indexes[i]],i+2,indexes[i]);
    while(canvas.childElementCount>linkedRows123)canvas.lastElementChild.remove();
    const totalHeight=(topAt(indexes.length)+32)+'px',totalWidth=columns.reduce((a,b)=>a+b,0)+'px';
    if(canvas.style.height!==totalHeight)canvas.style.height=totalHeight;
    if(canvas.style.width!==totalWidth)canvas.style.width=totalWidth;
    if(grid.getAttribute('aria-rowcount')!==String(indexes.length+1))
      grid.setAttribute('aria-rowcount',indexes.length+1);
''')
    edit("    grid.setAttribute('aria-busy','true');\n    if(!maintain)grid.scrollTop=0;",
         """    reset123=!maintain;
    grid.setAttribute('aria-busy','true');""")
    edit("        indexes=data.indexes;layout();paint();", "        indexes=data.indexes;layout();paint(reset123);")
    edit("""        status.textContent=number(indexes.length)+' Zeilen · '+number(data.count)+' Zahlen · Summe '+data.total;""",
         """        const line123=number(indexes.length)+' Zeilen · '+number(data.count)+' Zahlen · Summe '+data.total;
        if(status.firstChild?.nodeType===3)status.firstChild.data=line123;
        else status.textContent=line123;""")
    return header.replace('</head>', '''<style id="csv123">
html body dialog#csv93 [role=table]{contain:layout paint style}
</style></head>''', 1), bundle
