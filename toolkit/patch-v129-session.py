"""Offer optional per-window restore without pruning omitted local checkpoints."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'129 session {key}: {bundle.count(key)}')
        bundle=bundle.replace(key,replacement,1)

    start='async function jet(t){'
    edit(start,(root/'session129.js').read_text()+'\n'+start)
    edit('const isolation = toolkitIsolationArea();\n    let early88;', '''const isolation = toolkitIsolationArea();
    if(!restoreOnlyThisWindow&&!nativeHome&&e?.rows?.length>1)
      await chooseSession129(e,isolation);
    let early88;''')
    edit('const rows = source.rows.filter(row => Met(row.workspace) && (!isolation', '''const rows = source.rows.filter(row => !later129.has(row.id) && Met(row.workspace) && (!isolation''')
    edit('for (const row of e?.rows??[]) {\n      if(recovery119.has(row.id))continue;', '''for (const row of e?.rows??[]) {
      if(later129.has(row.id)||recovery119.has(row.id))continue;''')
    edit('for(const id of queuedDrafts88.keys()){','''for(const id of queuedDrafts88.keys()){
        if(later129.has(Aet(vh,"writer",id)))continue;''')
    edit("await dr(e),vwe=n,ket=a,Cet()", """await dr(e),vwe=n,ket=a,Cet(),
  !loadingLater129&&later129.size&&[...later129.keys()].some(id=>n.has(id))&&(()=>{
    for(const key of later129.keys())if(n.has(key))later129.delete(key);
    notifyLater129();
  })()""")
    edit('for(const [id119,issue119] of recovery119){', '''for(const [key,row] of later129){
  if(!n.has(key)){
    r.push({...row,active:false});
    if(vwe.has(key))n.set(key,vwe.get(key));
  }
}
for(const [id119,issue119] of recovery119){''')
    edit('notify119();\nreturn document.addEventListener("kulinna:documents",_S)', '''notify119();
notifyLater129();
return document.addEventListener("kulinna:documents",_S)''')
    hook='recovery119.size>0&&{label:"Startprobleme beheben"'
    edit(hook,'''later129.size>0&&{label:"Übrige Dokumente öffnen",category:"Toolkit",icon:"folder-open",
      terms:"sitzung später alle wiederherstellen",run:loadLater129},
    '''+hook)
    edit('installToolkitDocumentRowPreviews();installToolkitOverviewScenes();', '''initStart129();
void toolkitLaunchView.then(()=>requestAnimationFrame(()=>{
  installToolkitDocumentRowPreviews();installToolkitOverviewScenes();
}));''')
    edit('  requestAnimationFrame(()=>later(idle119));','''  queueMicrotask(()=>toolkitLaunchView.then(()=>requestAnimationFrame(()=>later(idle119)),()=>{}));''')
    edit('...toolkitNativeOriginalActions(availableRecord, status),','''...toolkitNativeOriginalActions(availableRecord, status),
        ...localFileActions129(availableRecord,status),''')
    edit('originalStatus.textContent = toolkitNativeLocationLabels[location.locationState] ?? "Original nicht erreichbar";','''const copy129=record.blob instanceof Blob?" · Lokale Sicherung":"";
      originalStatus.textContent = (toolkitNativeLocationLabels[location.locationState] ?? "Original nicht erreichbar")+copy129;
      if(copy129)main.setAttribute("aria-label","Lokale Sicherung öffnen · "+toolkitHomeName(record,archive));''')
    edit('const label = missing ? "Datei fehlt" : !archive && record.dirty ? "Geändert" : "Gespeichert";','''const label = missing ? "Datei fehlt" : !archive && record.dirty ? "Geändert" :
    record.autosaveOnly82||record.browserArchivePreferred ? "Lokale Sicherung" :
    record.nativeFileId||record.browserFileHandle ? (record.blob instanceof Blob ? "Original + Sicherung" : "Original") : "Gespeichert";''')
    edit('items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items.filter',
         '''items: [{icon: "folder-open", label: !archive||!(availableRecord.nativeFileId||availableRecord.browserFileHandle)?"Öffnen":
          availableRecord.browserArchivePreferred||availableRecord.autosaveOnly82||availableRecord.exists===false&&availableRecord.blob instanceof Blob?
          "Lokale Sicherung öffnen":"Original öffnen", action: () => main.click()}, ...items.filter''')
    edit('if (record.nativeFileId) toolkitOfflineArchiveFiles.add(file);',
         'if (record.nativeFileId || record.browserFileHandle && !record.browserArchivePreferred) toolkitOfflineArchiveFiles.add(file);')
    # The settings panel is part of the shell markup, before the bundle.
    anchor='<div role="group" aria-labelledby="toolkit-setting-label-docs">'
    if header.count(anchor)!=1:raise ValueError('129 start options')
    pos=header.index('</fieldset>',header.index(anchor))
    end=header.rindex('</div>',0,pos)
    header=header[:end]+'''<label class="kit-setting-inline"><input type="checkbox" class="toolkit-setting-switch" role="switch" id="choose-start129"> Vor dem Öffnen auswählen</label>
        <p class="toolkit-interface-help">Bei mehreren Dokumenten wählst du beim Start je Fenster aus, welche du sofort brauchst. Die übrigen öffnest du später zusammen.</p>'''+header[end:]
    return header.replace('</head>','<style>'+(root/'session129.css').read_text()+'</style></head>',1),bundle
