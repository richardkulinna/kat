"""Use the existing Documents extractors and jump handlers from the command palette."""
SEARCH=r"""
const filter89=document.createElement('select');
filter89.id='command-workspace89';
filter89.setAttribute('aria-label','Dokumente nach App filtern');
o.querySelector('.command-footer').prepend(filter89);
function scope89(){return toolkitDocumentVersionScope()+'|'+toolkitAccountDisplayState()}
let entries89=[],reading89=0,task89,last89,restore89,owner89;
function reset89(){
  task89?.abort();++reading89;entries89=[];restore89=null;
}
o.addEventListener('close',()=>{if(!o.open)reset89()});
document.addEventListener('kulinna:account-change',()=>{reset89();last89=null;if(o.open)o.close()});
document.addEventListener('kulinna:archive-changed',()=>{if(o.open){reset89();load89();g()}});
function start89(){
  owner89=scope89();
  filter89.replaceChildren(new Option('Alle Apps',''));
  for(const key of Object.keys(t))if(key!=='home'&&toolkitAccountHasAccess(key)&&
    (!toolkitIsolationArea()||key===toolkitIsolationArea()))filter89.add(new Option(e[key]?.name||key,key));
  load89();
}
async function load89(){
  const id=++reading89;
  try{
    const [files,trash]=await Promise.all([Br('documents'),xwe(toolkitTrashPrefix)]);
    if(id!==reading89||owner89!==scope89()||!o.open)return;
    const keys=toolkitTrashedDocumentKeys(trash);
    const allowed=new Set(Array.from(filter89.options,x=>x.value));
    const valid=row=>allowed.has(row.workspace)&&!row.deletedAt&&!row.template&&
      (!row.username||row.username===toolkitCurrentAccountPolicy()?.username)&&!toolkitDocumentInTrash(row,keys);
    entries89=toolkitSearchCatalog(files.filter(valid),t,e).entries.filter(x=>valid(x.record));
    for(const entry of entries89)entry.name89=Xke(entry.filename+' '+(entry.record.title||''));
    if(a.value||filter89.value)g();
  }catch{if(id===reading89)filter89.title='Lokale Dateien konnten nicht geladen werden.'}
}
filter89.onchange=()=>{a.focus();g()};
function item89(entry,match){
  const where=toolkitSearchLocationLabel(match?.section.location);
  return {label:entry.filename+(where?' · '+where:'')+(match?' — '+toolkitSearchSnippet(match).textContent:''),
    category:entry.label,icon:Yv[entry.workspace],key89:entry.key+':'+(match?'content':'name'),
    run:()=>{if(owner89===scope89())commandOpen89?.(entry,match)}};
}
function g(){
  task89?.abort();
  const controller=task89=new AbortController(),signal=controller.signal;
  const raw=a.value.trim(),query=raw.replace(/^@/,'').trim(),app=filter89.value;
  const commands=app?[]:toolkitCommandResults(c,a.value);
  if(/^[>#]/.test(raw)||(!raw&&!app)||owner89!==scope89())return show89(commands);
  const tokens=Xke(query).split(/\s+/).slice(0,12);
  const candidates=entries89.filter(entry=>!app||entry.workspace===app);
  const names=[];
  for(const entry of candidates){
    if(tokens.every(token=>entry.name89.includes(token)))names.push(item89(entry));
    if(names.length>=40)break;
  }
  const combined=[...names,...commands.filter(x=>!names.length||!x.category.startsWith('Dokument'))];
  show89(combined);
  if(!query||names.length===40)return;
  const patterns=query.split(/\s+/).slice(0,12).map(x=>new RegExp(x.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&'),'iu'));
  setTimeout(async()=>{
    let tick=performance.now(),painted=combined.length;
    for(const entry of candidates){
      if(signal.aborted||!o.open||owner89!==scope89())return;
      try{
        const data=await commandIndex89(entry,signal);
        if(signal.aborted)return;
        const match=toolkitSearchFind(data.sections,patterns);
        if(match)combined.push(item89(entry,match));
      }catch{if(signal.aborted)return}
      if(combined.length>=80)break;
      if(performance.now()-tick>8){
        if(painted!==combined.length){show89(combined,true);painted=combined.length}
        await new Promise(resolve=>setTimeout(resolve,0));tick=performance.now();
      }
    }
    if(!signal.aborted&&o.open&&painted!==combined.length)show89(combined,true);
  },140);
}
document.addEventListener('keydown',event=>{
  if(!last89||event.key!=='ArrowLeft'||!event.altKey||event.defaultPrevented||
     document.querySelector('dialog:modal')||last89.scope!==scope89())return;
  event.preventDefault();event.stopPropagation();
  const saved=last89;last89=null;w();restore89=saved;a.value=saved.query;filter89.value=saved.app;g();
},true);
function show89(list,keep=false){
  const pos=keep?d:0,scroll=keep?s.scrollTop:0;
  u=list.slice();
"""
def apply(header,bundle):
    def edit(anchor,value):
        nonlocal bundle
        assert bundle.count(anchor)==1,anchor
        bundle=bundle.replace(anchor,value,1)
    edit('function toolkitInstallFullText({apps, catalog, openArchive, go}) {','var commandOpen89,commandIndex89;\nfunction toolkitInstallFullText({apps, catalog, openArchive, go}) {\n  commandOpen89=activate;commandIndex89=index;\n  document.addEventListener("kulinna:account-change",()=>{cache.clear();cacheLength=0});')
    edit('function g(){u=toolkitCommandResults(c,a.value),s.replaceChildren',SEARCH+'s.replaceChildren')
    edit('m(0)}function w(){document.querySelector("dialog:modal")||(c=p()',"""m(Math.min(pos,Math.max(0,u.length-1)));s.scrollTop=scroll;
    if(restore89){
      const idx=u.findIndex(x=>x.key89===restore89.key);
      if(idx>=0){m(idx);s.scrollTop=restore89.scroll;restore89=null}
    }
    }function w(){document.querySelector("dialog:modal")||(start89(),c=p()""")
    edit('k&&(toolkitRememberCommand(k),h(),o.close(),k.run())',"""if(k?.key89){
      last89={query:a.value,app:filter89.value,scroll:s.scrollTop,key:k.key89,scope:owner89};
      h();o.close();k.run();return;
    }k&&(toolkitRememberCommand(k),h(),o.close(),k.run())""")
    edit('const contents = xml(relations.get(eEt(sheet)));','''const contents = xml(relations.get(eEt(sheet)));
    if(book)collector.add(sheet.getAttribute("name"),{kind:"cell",address:"A1",sheet:sheet.getAttribute("name"),sheetIndex:index});''')
    edit('function toolkitSearchData(sheet, add, sheetName) {','''function toolkitSearchData(sheet, add, sheetName) {
  const name=sheetName||sheet?.workbookSheet||sheet?.title;
  if(name)add(name,{kind:"cell",sheet:name,address:"A1"});''')
    return header.replace('</head>','''<style>#command-workspace89{max-width:35%;color:inherit;background:transparent;border:0;font:inherit}#command-workspace89 option{background:Canvas;color:CanvasText}#command-results li span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#command-palette .command-footer{gap:8px;flex-wrap:wrap}</style></head>''').replace('Auswählen &nbsp; <kbd>Enter</kbd> Öffnen','Auswählen &nbsp; <kbd>Enter</kbd> Öffnen · Alt+← Zurück'),bundle

if __name__=="__main__":
    from pathlib import Path
    import sys
    p=Path(sys.argv[1])
    source=p.read_text();i=source.index("</head>")+7; p.write_text("".join(apply(source[:i],source[i:])))
