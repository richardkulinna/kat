"""Preserve dimensions and ordered-list overrides in native documents."""
from pathlib import Path

def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError((a,bundle.count(a)))
        bundle=bundle.replace(a,b)
    for app in ('writer','slides','data'):
        i=header.index('<button type="button" id="'+app+'-table-borders"')
        j=header.index('</button>',i)+9
        button=header[i:j].replace('-table-borders','-table-dimensions').replace('grid-2x2','ruler').replace('Zellrahmen…','Zellgröße…')
        header=header[:j]+button+header[j:]
    anchor='function toolkitInstallTableCommands() {'
    edit(anchor,Path(__file__).with_name('toolkit-v086-tables.js').read_text()+'\n'+anchor+'''
  for(const name of ["slides","data","writer"])document.getElementById(name+"-table-dimensions").addEventListener("click",()=>dimensions86(name));
  document.addEventListener("dblclick",number86,true);''')
    edit('name:"listItem",','name:"listItem",addAttributes(){return {value:{default:null,parseHTML:el=>el.hasAttribute("value")?el.value:null}}},')
    edit('name:"tableRow",','name:"tableRow",addAttributes(){return {height86:{default:null,parseHTML:el=>parseInt(el.style.height)||null,renderHTML:a=>a.height86?{style:"height:"+a.height86+"px"}:{}}}},')
    edit('else if(t.type==="orderedList")e.attrs={start:', '''else if(t.type==="listItem"&&Number.isInteger(n.value))e.attrs={value:n.value};else if(t.type==="tableRow"&&n.height86)e.attrs={height86:ra(n.height86,null,1,4096)};else if(t.type==="orderedList")e.attrs={start:''')
    edit('t.tableStyle&&(s.tableStyle=toolkitTableTheme(t.tableStyle))','t.size86&&(s.size86=cleanSize86(t.size86)),t.tableStyle&&(s.tableStyle=toolkitTableTheme(t.tableStyle))')
    edit('toolkitPaintTableCell(u,toolkitPresentTableCell(table,o,l),true)', 'paintSize86(table,u,s,o,l),toolkitPaintTableCell(u,toolkitPresentTableCell(table,o,l),true)')
    edit('  if (!object.tableCells) return;','')
    edit('  object.tableCells = Object.fromEntries(Object.entries(object.tableCells)', '''  if(object.size86){
    const sizes=object.size86[change.axis];
    if(change.kind==="move")sizes.splice(target,0,...sizes.splice(at,1));
    if(change.kind==="remove")sizes.splice(at,1);
    if(change.kind==="insert")sizes.splice(at,0,null);
  }
  if(!object.tableCells)return;
  object.tableCells = Object.fromEntries(Object.entries(object.tableCells)''')
    edit('...t.tableStyles?.length&&','...t.size86&&{size86:t.size86},...t.tableStyles?.length&&')
    edit('tableStyles:toolkitDataNormalizeTableStyles(e.tableStyles)','size86:e.size86?cleanSize86(e.size86):null,tableStyles:toolkitDataNormalizeTableStyles(e.tableStyles)')
    edit('tableStyles:t.tableStyles??[]','size86:t.size86??null,tableStyles:t.tableStyles??[]')
    edit('e.tableStyles&&(t.tableStyles=e.tableStyles[r])','e.size86&&(t.size86=e.size86[r]),e.tableStyles&&(t.tableStyles=e.tableStyles[r])')
    for a,b in [
        ('CC(),a=t.column*n,s=t.row*r;', 'CC(),{x,y}=axes86(),a=x.pos[t.column],s=y.pos[t.row];n=x.size[t.column];r=y.size[t.row];'),
        ('let l=ve.frozenTop?r:0;s<','let l=ve.frozenTop?y.size[0]:0;s<'),
        ('s=Math.max(0,Math.floor(t.scrollTop/r)-1),l=Nk(Math.ceil((t.scrollTop+t.clientHeight)/r)+1,999),c=Math.max(0,Math.floor(t.scrollLeft/n)-1),u=Nk(Math.ceil((t.scrollLeft+t.clientWidth)/n)+1,79)', '{x:X86,y:Y86}=axes86(),s=Math.max(0,Y86.at(t.scrollTop)-1),l=Math.min(999,Y86.at(t.scrollTop+t.clientHeight)+2),c=Math.max(0,X86.at(t.scrollLeft)-1),u=Math.min(79,X86.at(t.scrollLeft+t.clientWidth)+2)'),
        ('f=i+n*80;Rk(Me("sheet"),0,0,f,o+r*1e3)','f=i+X86.pos[80];Rk(Me("sheet"),0,0,f,o+Y86.pos[1000])'),
        ('Rk(v,i+b*n,0,n,o)','Rk(v,i+X86.pos[b],0,X86.size[b],o)'),
        ('Rk(k,0,o+(v?t.scrollTop:b*r),f,r)','Rk(k,0,o+(v?t.scrollTop:Y86.pos[b]),f,Y86.size[b])'),
        ('Rk(x,t.scrollLeft,0,i,r)','Rk(x,t.scrollLeft,0,i,Y86.size[b])'),
        ('Rk(j,i+y*n,0,n,r)','Rk(j,i+X86.pos[y],0,X86.size[y],Y86.size[b])'),
        ('CC(),i=If.sheet.frozenTop','CC(),{x,y}=axes86(),i=If.sheet.frozenTop'),
        ('If.row*e;Rk(Me("editor"),n+If.column*t,r+i,t,e)','y.pos[If.row];Rk(Me("editor"),n+x.pos[If.column],r+i,x.size[If.column],y.size[If.row])'),
        ('ve.frozenTop&&l<a+i?0:Nk(Math.floor((l-a+e.scrollTop)/i),999),column:Nk(Math.floor((s-o+e.scrollLeft)/r),79)','ve.frozenTop&&l<a+axes86().y.size[0]?0:axes86().y.at(l-a+e.scrollTop),column:axes86().x.at(s-o+e.scrollLeft)'),
    ]:edit(a,b)
    i=bundle.index('function Iye(')
    j=bundle.index('function ',i+12)
    chunk=bundle[i:j]
    edit(chunk,chunk.replace('k*o-u','axes86().x.pos[k]-u').replace('v*a-c','axes86().y.pos[v]-c').replace('Math.max(0,a-O)','Math.max(0,axes86().y.size[0]-O)').replace('Math.max(0,O+A-a)','Math.max(0,O+A-axes86().y.size[0])'))
    return header,bundle
