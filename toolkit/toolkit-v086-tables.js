function cleanSize86(raw) {
  const clean=(key,count,min)=>Array.from({length:count},(_,i)=>{
    const v=raw?.[key]?.[i];
    return Number.isInteger(v)&&v>=min&&v<=4096?v:null;
  });
  const trim=a=>{while(a.length&&a.at(-1)==null)a.pop();return a};
  return {row:trim(clean("row",1000,12)),column:trim(clean("column",80,24))};
}
let axesCache86;
function axes86(){
  const {width,height}=CC();
  const raw=ve?.size86,prev=axesCache86;
  if(prev&&prev.raw===raw&&prev.width===width&&prev.height===height&&prev.zoom===Oh)return prev;
  function geometry(values,n,base){
    const size=[],pos=[0];
    for(let i=0;i<n;i++){
      size.push(values?.[i]?Math.round(values[i]*Oh/100):base);
      pos.push(pos[i]+size[i]);
    }
    function at(offset){
      let a=0,b=n;
      while(b-a>1){let m=(a+b)>>1;if(pos[m]>offset)b=m;else a=m}
      return a;
    }
    return {size,pos,at};
  }
  return axesCache86={raw,width,height,zoom:Oh,x:geometry(raw?.column,80,width),y:geometry(raw?.row,1000,height)};
}
function paintSize86(table,cell,tr,row,col){
  if(table?.size86?.row[row])tr.style.height=table.size86.row[row]+"px";
  if(!row&&table?.size86?.column[col])cell.style.width=table.size86.column[col]+"px";
}
async function dimensions86(app){
  const writer=app==="writer",data=app==="data";
  const sheet=data?ve:null,slide=app==="slides"?$a():null;
  const editor=writer?De?.editor:null,doc=editor?.state.doc;
  let row,column,width,height,table,start,map;
  if(writer){
    const sel=editor?.state.selection;
    const pos=sel?.$headCell??sel?.$from;
    let depth=pos?.depth;
    while(depth&&pos.node(depth).type.name!=="table")depth--;
    if(!depth)return $r("Setze den Cursor in eine Tabellenzelle.");
    table=pos.node(depth);start=pos.start(depth);map=So.get(table);
    const offset=sel.$headCell?pos.pos:pos.before(depth+2);
    const rect=map.findCell(offset-start);
    row=rect.top;column=rect.left;
    width=doc.nodeAt(offset).attrs.colwidth?.[0];
    height=table.child(row).attrs.height86;
  }else{
    if(data&&!sheet)return;
    if(!data&&slide?.type!=="table")return $r("Wähle eine Tabelle auf der Folie.");
    ({row,column}=data?sheet.selected:qfe(slide));
    width=(slide||sheet).size86?.column[column];
    height=(slide||sheet).size86?.row[row];
  }
  const field=(name,label,min,value)=>({name,label,type:"number",min,max:4096,value:value??"",prepare:el=>{el.required=false;el.placeholder="Automatisch"}});
  const settings=await Kt("Zellgröße",[
    field("width","Breite der Spalte "+(column+1)+" in px",24,width),
    field("height","Mindesthöhe der Zeile "+(row+1)+" in px",12,height),
    {message:"Leeres Feld setzt die Größe zurück."}
  ]);
  if(!settings)return;
  const w=Number(settings.width)||null,h=Number(settings.height)||null;
  if(w===(width??null)&&h===(height??null))return;
  if(writer){
    if(De?.editor!==editor||editor.isDestroyed||editor.state.doc!==doc)return;
    const tr=editor.state.tr;
    table.forEach((node,off,i)=>{
      if(i===row)tr.setNodeMarkup(start+off,undefined,{...node.attrs,height86:h});
    });
    if(w!==(width??null)){
      const offsets=new Set(Array.from({length:map.height},(_,i)=>map.map[i*map.width+column]));
      for(const off of offsets){
        const cell=doc.nodeAt(start+off);
        const cols=cell.attrs.colwidth?.slice()||Array(cell.attrs.colspan).fill(0);
        cols[column-map.findCell(off).left]=w||0;
        tr.setNodeMarkup(start+off,undefined,{...cell.attrs,colwidth:cols.some(Boolean)?cols:null});
      }
    }
    editor.view.dispatch(tr);editor.commands.focus();return;
  }
  const old=(sheet||slide).size86;
  if(old!==(data?ve:$a())?.size86)return;
  const next=cleanSize86(old);
  next.row[row]=h;next.column[column]=w;
  if(data&&sheet===ve)Fu(sheet,{size86:{old,value:next}});
  if(slide&&slide===$a())en(()=>{
    const adapt=(key,index,n,total,value)=>{
      const before=old?.[key]||[];
      const free=n-before.filter(Boolean).length;
      const used=before.reduce((s,v)=>s+(v||0),0);
      const prior=before[index]||Math.max(1,(total-used)/Math.max(1,free));
      return value?Math.max(24,total+value-prior):total;
    };
    slide.w=adapt("column",column,slide.rows[0].length,slide.w,w);
    slide.h=adapt("row",row,slide.rows.length,slide.h,h);
    slide.size86=next;
  });
}
async function number86(event){
  const editor=De?.editor;
  if(!editor||editor.isDestroyed||!editor.view.dom.contains(event.target))return;
  const li=event.target.closest("ol > li")||[...event.target.closest("ol")?.children??[]].find(el=>{
    const rect=el.getBoundingClientRect();
    return event.clientY>=rect.top&&event.clientY<rect.bottom;
  });
  if(!li)return;
  const box=li.getBoundingClientRect();
  if(event.clientX>box.left+3||event.clientX<box.left-100)return;
  const doc=editor.state.doc,position=editor.view.posAtDOM(li,0)-1;
  const node=doc.nodeAt(position);
  if(node?.type.name!=="listItem")return;
  event.preventDefault();event.stopImmediatePropagation();
  let current=li.parentElement.start-1;
  for(const item of li.parentElement.children){
    current=item.hasAttribute("value")?item.value:current+1;
    if(item===li)break;
  }
  const result=await Kt("Nummer ändern",[
    {type:"number",name:"number",label:"Nummer",value:current,min:-2147483648,max:2147483647,prepare:el=>{el.required=false}},
    {message:"Leer lassen, um die Nummerierung automatisch fortzusetzen."}
  ]);
  if(!result||De?.editor!==editor||editor.isDestroyed||doc!==editor.state.doc)return;
  const value=result.number===""?null:Number(result.number);
  editor.view.dispatch(editor.state.tr.setNodeMarkup(position,undefined,{...node.attrs,value}));
  editor.commands.focus();
}
