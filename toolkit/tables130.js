// Copy appearance, never content, spans or identities from the adjacent cell.
function inherit130(cell, keepWidth) {
  const {kulinnaCell, align, colwidth, colspan} = cell.attrs;
  return {kulinnaCell, align, ...(keepWidth && colspan===1 && {colwidth})};
}

function editColors130(existing, edit) {
  const fill = Object.hasOwn(edit,'fill') ? edit.fill : existing?.fill;
  const manualText = edit.manualText ?? existing?.manualText ?? false;
  const text = manualText ? edit.text ?? existing?.text : toolkitTableHaveTextContrast(fill);
  return {...existing, borders:existing?.borders??{}, fill, manualText, text};
}

async function tableColors130(app) {
  const writer = app==='writer', slides = app==='slides';
  const owner = writer ? De?.editor : slides ? $a() : ve;
  if (!owner || (slides && owner.type!=='table')) return;
  const doc = writer && owner.state.doc;
  const cells = writer && toolkitWriterTablePositions(owner,false);
  if (writer && !cells.length) return;
  const pos = slides ? qfe(owner) : !writer && owner.selected;
  const key = pos && pos.row+':'+pos.column;
  const prior = writer ? cells[0].node.attrs.kulinnaCell :
    slides ? toolkitPresentTableCell(owner,pos.row,pos.column) : toolkitDataTableCell(owner,pos.row,pos.column);
  const input = await Kt("Zellfarben",[
    {name:"fill",type:"color",label:"Hintergrund",value:prior?.fill??"#ffffff"},
    {name:"ink",label:"Schriftfarbe",options:toolkitTableSelectOptions([["keep","Beibehalten"],["auto","Automatischer Kontrast"],["fixed","Eigene Farbe"]])},
    {name:"text",type:"color",label:"Eigene Schriftfarbe",value:prior?.text??"#0f1728"}
  ]);
  if (!input) return;
  const edit = {fill:input.fill,...input.ink==="fixed"?{manualText:true,text:input.text}:input.ink==="auto"?{manualText:false}:{}};
  if (writer && owner===De?.editor && !owner.isDestroyed && owner.state.doc===doc) {
    toolkitWriterApplyTableStyle(owner,cells,existing=>editColors130(existing,edit));
  } else if (slides && owner===$a()) {
    en(()=>{
      const previous = owner.tableCells?.[key];
      const next = editColors130(previous,edit);
      if (!(edit.manualText??Boolean(previous?.text))) delete next.text;
      else next.text=edit.text??previous.text;
      owner.tableCells={...owner.tableCells,[key]:next};
    });
  } else if (app==='data' && owner===ve) {
    const old = owner.tableStyles??[];
    const {row,column}=pos;
    const next = old.filter(r=>!(r.colors && r.top===row && r.bottom===row && r.left===column && r.right===column));
    if(next.length>=128)return $r("Das Tabellenblatt enthält bereits 128 formatierte Bereiche.");
    next.push({top:row,left:column,bottom:row,right:column,colors:editColors130(prior,edit)});
    Fu(owner,{tableStyles:{old,value:toolkitDataNormalizeTableStyles(next)}});
  }
}

// Keep controls outside the editable DOM, so copies, exports and undo remain clean.
document.addEventListener('DOMContentLoaded',()=>{
  const gear=document.createElement('button');
  gear.id='table-gear130';
  gear.type='button';
  gear.title='Tabelle formatieren';
  gear.setAttribute('aria-label',gear.title);
  gear.dataset.toolkitNoIcon='';
  gear.append(kv('settings'));
  gear.hidden=true;
  document.body.append(gear);
  let app,frame;
  const hide=()=>{cancelAnimationFrame(frame);gear.hidden=true};
  document.addEventListener('pointerdown',event=>{
    if(gear.contains(event.target))return;
    hide();
  },true);
  document.addEventListener('pointerup',event=>{
    if(event.button!==0)return;
    const cell=event.target.closest?.('.writer-document :is(td,th),#slides-stage [data-table-cell],#data-workspace .data-grid-cell');
    if(!cell)return;
    app=cell.closest('.writer-document')?'writer':cell.closest('#slides-stage')?'slides':'data';
    frame=requestAnimationFrame(()=>{
      const target=app==='data'?document.querySelector('.data-current-cell'):cell.closest('table');
      if(!target?.isConnected)return;
      const rect=target.getBoundingClientRect();
      gear.style.left=Math.max(2,Math.min(innerWidth-34,rect.right+4))+'px';
      gear.style.top=Math.max(2,Math.min(innerHeight-34,rect.top<0?event.clientY:rect.top))+'px';
      gear.hidden=false;
    });
  },true);
  document.addEventListener('scroll',hide,true);
  window.addEventListener('resize',hide);
  document.addEventListener('kulinna:workspace-changed',hide);
  document.addEventListener('kulinna:documents',hide);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
  gear.addEventListener('mousedown',e=>e.preventDefault());
  gear.addEventListener('click',async()=>{
    hide();
    const area=app;
    const answer=await Kt("Tabelle formatieren",[{name:"setting",label:"Bereich",options:toolkitTableSelectOptions([
      ["colors","Zellfarben"],["lines","Rahmen und Linien"],["size","Zeilenhöhe und Spaltenbreite"],["theme","Tabellenvorlage"]
    ])}],"Weiter");
    if(!answer||document.body.dataset.activeWorkspace!==area)return;
    if(answer.setting==='colors')return tableColors130(area);
    if(answer.setting==='size')return dimensions86(area);
    const format={writer:toolkitWriterFormatTable,slides:toolkitPresentFormatTable,data:toolkitDataFormatTable}[area];
    return format(answer.setting==='lines');
  });
});
