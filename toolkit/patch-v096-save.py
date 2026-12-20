"""Only acknowledge verified saves. Keep a recoverable checkpoint across failed autosaves."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Unexpected save anchor {old[:80]}")
        bundle=bundle.replace(old,new,1)
    start=bundle.index('async function toolkitWriteBrowserSave(')
    stop=bundle.index('function installToolkitNativeFiles()',start)
    edit(bundle[start:stop],'''// Compare bounded slices, including the last partial chunk. Never replace a
// file after a failed read-back, since another program may have changed it.
async function toolkitCheckWrite96(actual,expected,notice){
  if(!(actual instanceof Blob)||actual.size!==expected.size)throw new Error(notice);
  const step=2*1024*1024;
  for(let offset=0;offset<actual.size;offset+=step){
    const pair=await Promise.all([actual,expected].map(file=>file.slice(offset,offset+step).arrayBuffer()));
    const a=new Uint8Array(pair[0]),b=new Uint8Array(pair[1]);
    if(a.length!==b.length)throw new Error(notice);
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])throw new Error(notice);
  }
}
async function toolkitConfirmed96(read,blob){
  const notice="Schreibvorgang nicht bestätigt. Prüfe die Datei und speichere bei Bedarf unter einem neuen Namen.";
  try {
    const actual=await read();
    await toolkitCheckWrite96(actual,blob,notice);
    return actual;
  }catch{throw new Error(notice)}
}
async function toolkitWriteBrowserSave(handle, blob, filename, prior) {
  if (!handle?.name || whe(handle.name) !== whe(filename)) throw new Error("Der Dateiname muss die ausgewählte Endung behalten.");
  const conflict="Die Zieldatei wurde außerhalb des Toolkits geändert. Verwende „Speichern unter“.";
  const before=await handle.getFile();
  if(prior)await toolkitCheckWrite96(before,prior,conflict);
  const stream=await handle.createWritable({mode:"exclusive"});
  try {
    await stream.write(blob);
    const current=await handle.getFile();
    if(current.lastModified!==before.lastModified || current.size!==before.size)throw new Error(conflict);
    if(prior)await toolkitCheckWrite96(current,prior,conflict);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {});
    throw error;
  }
  const file=await toolkitConfirmed96(()=>handle.getFile(),blob);
  return {filename:file.name,modified:file.lastModified};
}

''')
    edit('    const saved = target ? await toolkitWriteBrowserSave(target, blob, name)', '''    const prior96=inPlace&&previous?.manual81&&previous.blob instanceof Blob&&
      (target&&previous.browserFileHandle&&await target.isSameEntry(previous.browserFileHandle)||
       !target&&eh&&fileId&&fileId===previous.nativeFileId)?previous.blob:null;
    if(!target&&prior96)await toolkitCheckWrite96(await OO(fileId),prior96,
      "Die Zieldatei wurde außerhalb des Toolkits geändert. Verwende „Speichern unter“.");
    const saved = target ? await toolkitWriteBrowserSave(target, blob, name, prior96)''')
    edit('    if (!saved) return null;\n    if (!inPlace && !localInPlace)', '''    if (!saved) return null;
    if (!target&&eh&&saved.id)await toolkitConfirmed96(()=>OO(saved.id),blob);
    if (!inPlace && !localInPlace)''')
    # Preserve the last confirmed edition alongside the new recovery checkpoint
    # in the SAME transaction. A quota error therefore keeps the original too.
    edit('function toolkitDocumentVersionCommit(key, record, {saveLatest, backup, force, interval, archive})',
         'function toolkitDocumentVersionCommit(key, record, {saveLatest, backup, force, interval, archive, protect96})')
    edit('        const hours = interval * toolkitDocumentVersionMinute;', '''        if(protect96&&previous?.snapshot&&previous.fingerprint===protect96&&previous.fingerprint!==record.fingerprint&&
           previous.snapshot.workspace===record.snapshot.workspace&&previous.snapshot.originalId===record.snapshot.originalId){
          const id="previous96";
          decks.put(previous.snapshot,toolkitDocumentVersionHistory(key,id));
          decks.put({id,created:previous.updated,title:previous.snapshot.title,workspace:previous.snapshot.workspace,
            bytes:previous.bytes,reason:"automatic",documentKey:key},toolkitDocumentVersionIndex(key,id));
        }
        const hours = interval * toolkitDocumentVersionMinute;''')
    edit('saveLatest: true, backup: active(entry) && !force, force, interval: settings.interval, archive,',
         'saveLatest: true, backup: active(entry) && !force, force, interval: settings.interval, archive, protect96:!restore&&active(entry)&&entry.confirmed96,')
    edit("    entry.backupCandidate = record;", "    if(!restore&&(result.saved||savedInApp))entry.confirmed96=record.fingerprint;\n    entry.backupCandidate = record;")
    return header,bundle
