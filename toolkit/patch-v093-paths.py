"""Explore Data's parsed formula tree on demand, reusing the analysis dialog."""

def apply(header,bundle):
    anchor='el(content,"strong","Ergebnis "+_a(read(r,c)));return;'
    if bundle.count(anchor)!=1:
        raise ValueError("Formula explanation anchor")
    header=header.replace('</head>',STYLE+'</head>')
    return header,bundle.replace(anchor,anchor[:-7]+PATHS+'return;')

STYLE="""<style>
#data-analysis-dialog .formula-paths93 {margin-top:16px;overflow-wrap:anywhere}
#data-analysis-dialog .formula-paths93 nav {display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#data-analysis-dialog .formula-paths93 button {border:1px solid transparent;text-align:left;overflow-wrap:anywhere;padding:6px 8px;min-width:0;height:auto}
#data-analysis-dialog .formula-paths93 button:is(:hover,:focus-visible) {border-color:currentColor}
#data-analysis-dialog .formula-paths93 .source93 {display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid color-mix(in srgb,currentColor 16%,transparent);padding-block:4px}
#data-analysis-dialog .formula-paths93 .source93 button:first-child {flex:1 1 11rem;font-weight:600;white-space:normal}
#data-analysis-dialog .formula-paths93 h3 {margin-block:12px 4px}
</style>"""

PATHS=r"""
if(raw(r,c).startsWith("=")){
 const ui=el(content,"div");ui.className="formula-paths93";
 const title=el(ui,"h3","Formelpfad");
 title.tabIndex=-1;
 const body=el(ui,"div");
 const path=[{target:sheet,row:r,column:c}];
 const name=({target,row,column})=>(target!==sheet?target.workbookSheet+"!":"")+Ma(row,column);
 const key=({row,column})=>tr(row,column);
 const expression=node=>node.target.cells.get(key(node))??"";
 const value=node=>_a(Hc(node.target)(node.row,node.column))||"Leer";
 const open=node=>{
   if(!ei.includes(node.target))throw Error("Dieses Blatt ist nicht mehr geöffnet.");
   dialog.close();
   if(node.target!==ve)qk(node.target);
   L1(node.row,node.column);
   Me("scroll").focus({preventScroll:true});
 };
 // Walk only the requested formula. Even a whole-column range is paged.
 function* sources(root){
   const queue=[root];
   while(queue.length){
     const n=queue.pop();
     if(!n)continue;
     switch(n.kind){
       case "cell":yield n;break;
       case "range":
         for(let row=n.range.top;row<=n.range.bottom;row++)
           for(let column=n.range.left;column<=n.range.right;column++)
             yield {row,column,sheet:n.sheet};
         break;
       case "binary":queue.push(n.right,n.left);break;
       case "call":for(let i=n.args.length-1;i>=0;i--)queue.push(n.args[i]);break;
       case "unary":case "percent":queue.push(n.operand);break;
     }
   }
 }
 function paint(initial=false){
   body.replaceChildren();
   const current=path.at(-1), origin=current.target;
   const nav=el(body,"nav");nav.setAttribute("aria-label","Formelpfad");
   path.forEach((node,i)=>{
     if(i)el(nav,"span","→");
     if(node===current)el(nav,"b",name(node)).setAttribute("aria-current","step");
     else button(nav,name(node),()=>{path.length=i+1;paint()});
   });
   if(!initial)title.focus();
   if(path.length>1){
     el(body,"p",expression(current)+" · Ergebnis "+value(current));
     button(body,"Zur Zelle "+name(current),()=>open(current));
   }
   const formula=expression(current);
   if(!formula.startsWith("="))return;
   let tree;
   try{tree=LOe(formula.slice(1))}catch{el(body,"p","Diese Formel lässt sich nicht aufschlüsseln.");return}
   el(body,"p","Wähle einen Bezug, um zur Zelle zu springen. Mit „Weiter“ folgst du ihrer Formel.");
   const list=el(body,"div");
   const iterator=sources(tree);
   let pending=iterator.next();
   function page(){
     let i=0;
     while(i++<20){
       const {done,value:n}=pending;
       if(done){
         if(!list.children.length)el(list,"p","Diese Formel hat keine Zellbezüge.");
         return;
       }
       pending=iterator.next();
       const target=n.sheet?origin.workbookId&&ei.find(t=>t.workbookId===origin.workbookId&&t.workbookSheet?.toLowerCase()===n.sheet.toLowerCase()):origin;
       if(!target){el(list,"p",n.sheet+"!"+Ma(n.row,n.column)+" · Blatt nicht verfügbar");continue}
       const node={target,row:n.row,column:n.column};
       const item=el(list,"div");item.className="source93";
       const jump=button(item,name(node)+" · "+value(node),()=>open(node));
       jump.title="Zur Zelle "+name(node);
       if(path.some(prev=>prev.target===target&&key(prev)===key(node)))el(item,"span","Zirkelbezug");
       else if(expression(node).startsWith("=")){
         const follow=button(item,"Weiter →",()=>{path.push(node);paint()});
         follow.setAttribute("aria-label","Weiter zu den Bezügen von "+name(node));
       }
     }
     if(pending.done)return;
     const more=button(body,"Weitere Bezüge",()=>{more.remove();page()});
   }
   page();
 }
 paint(true);
}
"""
