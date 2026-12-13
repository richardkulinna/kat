"""Preserve original-file consent, and retire only verified per-document mirrors."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Unexpected save anchor {old[:70]}')
        bundle=bundle.replace(old,new,1)

    edit('picked ? picked.name : supported() ? "Beim ersten Einschalten einen Ordner wählen." :',
         'picked ? picked.name : navigator.storage?.getDirectory ? "Toolkit/Explorer im privaten Browserspeicher. Für eine sichtbare Datei einen Ordner wählen." :')
    edit('    if (!supported()) return {};\n    picked = await Br("decks", preference);\n    if (!picked) await choose();', '''
    picked = await Br("decks", preference);
    if (!picked && navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      const toolkit = await root.getDirectoryHandle("Toolkit",{create:true});
      const folder = await toolkit.getDirectoryHandle("Explorer",{create:true});
      return {folder,private81:true};
    }
    if (!supported()) return {};
    if (!picked) await choose();''')
    edit('    dest.label = dest.folder.name + "/" + name;', '''    dest.label = (dest.private81 ? "Browserspeicher · Toolkit/Explorer" : dest.folder.name) + "/" + name;''')
    edit('if (disk?.handle && await disk.handle.queryPermission','if (!disk?.private81 && disk?.handle && await disk.handle.queryPermission')
    edit('  return {destination,write};','''
  async function retire(disk, saved, handle, blob) {
    if (!disk?.handle || !disk.hash) return;
    try {
      // Only a completed, independently re-read write can replace the mirror.
      const copy = handle || (saved.id && (await qU("open",{fileId:saved.id})).objects?.[0]);
      if (!copy) throw new Error();
      const current = await copy.getFile();
      if (current.size!==blob.size || await toolkitDocumentVersionHash(current)!==await toolkitDocumentVersionHash(blob))
        throw new Error();
      if (await disk.handle.isSameEntry(copy)) return;
      const old = await disk.handle.getFile();
      if (old.lastModified!==disk.modified || await toolkitDocumentVersionHash(old)!==disk.hash)
        throw new Error();
      if (disk.folder) {
        const same = await disk.folder.getFileHandle(old.name);
        if (!await same.isSameEntry(disk.handle)) throw new Error();
        await disk.folder.removeEntry(old.name);
      } else {
        await disk.handle.remove();
      }
    } catch {
      e4("Die automatische Kopie bleibt vorsichtshalber erhalten: "+disk.label);
    }
  }
  return {destination,write,retire};''')

    # External originals remain separate when opting in to background saves.
    start=bundle.index('        const choice = await Kt("Lokale Kopie speichern"')
    end=bundle.index('        const entry = {id:archiveId',start)
    edit(bundle[start:end],'''        if (!supports(workspace,id)) return false;
        const original81 = yhe.get(location.binding) ?? await Br("fileLocations",location.binding) ?? location.archive;
        archiveId = $e();
        const name = toolkitSuggestedSaveFilename(toolkitDocumentNameParts(file.name).name+" – "+archiveId.slice(-8), whe(file.name));
''')
    edit('toolkitSavedFileLocation({...entry, archiveId, editorTitle:record.title});','{...toolkitSavedFileLocation({...entry, archiveId, editorTitle:record.title}),original81};')
    edit('return {savedDocument:true, filename:entry.filename, nativeFileId:', 'return {savedDocument:true,manual81:entry.manual81, filename:entry.filename, nativeFileId:')
    edit('    const location = id ? yhe.get(key) ?? await Br("fileLocations",key).catch(()=>null) ?? previous : null;', '''
    const binding81 = id ? yhe.get(key) ?? await Br("fileLocations",key).catch(()=>null) ?? previous : null;
    const auto81 = id && toolkitDocumentAutosave.target(workspace,id);
    const location = binding81?.original81 || binding81;
    const loosePdf81 = workspace==="pdf" && !location && gm.find(item=>item.id===id)?.sourceFilename;
    if (binding81?.original81) previous = await Br("documents",binding81.archiveId);
''')
    edit('    if (location?.archiveId && location.archiveId !== key) {','    if (!binding81?.original81 && location?.archiveId && location.archiveId !== key) {')
    edit('    const boundName = handle?.name ?? location?.filename;','    const boundName = handle?.name ?? location?.filename ?? loosePdf81;')
    edit('    const inPlace = Boolean(sameFormat && (eh ? fileId : writable));','''    let inPlace = Boolean(sameFormat && (eh ? fileId : writable));''')
    edit('    const localInPlace = !eh && !handle && sameFormat && previous?.blob instanceof Blob &&','''    let localInPlace = !fileId && !handle && sameFormat && previous?.blob instanceof Blob &&
      (!auto81 || location?.manual81) &&''')
    edit('    let choice = (inPlace || localInPlace) ?', '''
    let originalPicker81=false;
    if (sameFormat && !location?.manual81 && (fileId || handle || loosePdf81)) {
      const permission81 = await Kt("Externe Datei speichern",[
        {message:"Wie möchtest du „"+boundName+"“ speichern?"},
        {name:"action", label:"Speicherziel", value:"copy", options:[
          {value:"copy",label:"Kopie speichern"},
          ...(inPlace || browserPicker || eh ?
            [{value:"original",label:inPlace?"Original überschreiben":"Original auswählen und überschreiben …"}] : [])
        ]}
      ],"Weiter");
      if (!permission81) return null;
      if (permission81.action==="copy") {
        mode="save-as";
        inPlace=localInPlace=false;
      } else if (!inPlace) originalPicker81=true;
    }
    let choice = (inPlace || localInPlace) ?''')
    edit('value:boundName ? toolkitDocumentNameParts(boundName).name : title, required:true, maxLength:180', 'value:boundName ? toolkitDocumentNameParts(boundName).name+(mode==="save-as"&&!location?.manual81?" – Kopie":"") : title, required:true, maxLength:180')
    edit('value:mode === "save-as" && boundFormat ? boundFormat : format,','value:(mode === "save-as" || originalPicker81) && boundFormat ? boundFormat : format,')
    edit('value:mode === "save-as" || handle ? external : toolkitPreferredSaveDestination','value:mode === "save-as" || originalPicker81 || handle || auto81 ? external : toolkitPreferredSaveDestination')
    edit('    const chosen = choice.format;\n    const blob = await bytes(chosen);',
         '    const chosen = choice.format;\n    const revision81 = auto81 && toolkitDocumentVersionLive(workspace,id)?.revision;\n    const blob = await bytes(chosen);')
    edit('      try {\n        await dr([{table:"documents",key:entryKey,value:entry},',
         '      let linked81=true;\n      try {\n        await dr([{table:"documents",key:entryKey,value:entry},')
    edit('        if (error.name==="DuplicateFileName" || !eh && choice.destination === "library") throw error;',
         '        linked81=false;\n        if (error.name==="DuplicateFileName" || !eh && choice.destination === "library") throw error;')
    edit('r.format==="kpdf"&&(t.saved=e,t.sourceFilename=r.filename)', '(r.format==="kpdf"||r.format==="pdf")&&(t.saved=e,t.sourceFilename=r.filename)')
    edit('    const nativeFormat = chosen === format || formats[chosen].document === true || inPlace || localInPlace;',
         '''    const nativeFormat = chosen === format || formats[chosen].document === true || inPlace || localInPlace ||
      (workspace==="pdf" && chosen==="pdf");''')
    edit('        id:entryKey, workspace:documentFile?workspace:fileWorkspace, blob, folder:stored?.folder??"",','''        id:entryKey, manual81:!!documentFile, workspace:documentFile?workspace:fileWorkspace, blob, folder:stored?.folder??"",''')
    edit('      const stored = documentFile && (previous ?? recovered);','''      const copying81 = mode==="save-as" && !auto81 && toolkitExternalSaveTarget(location);
      const stored = documentFile && !copying81 && (previous ?? recovered);''')
    edit('      const entryKey = documentFile ? stored?.id ?? key : $e();','''      const entryKey = documentFile ? stored?.id ?? (copying81 ? $e() : key) : $e();''')
    edit('        toolkitSessionKept.add(Aet(vh,workspace,id));yhe.set(key,locationRecord);','''        toolkitSessionKept.add(Aet(vh,workspace,id));yhe.set(key,locationRecord);
        if (auto81 && (target || saved.id) && auto81===toolkitDocumentAutosave.target(workspace,id)) {
          await toolkitDocumentAutosave.set(workspace,id,false);
          if (linked81 && revision81!==undefined && toolkitDocumentVersionLive(workspace,id)?.revision===revision81) {
            e4("Datei gespeichert. Automatische Sicherung für die bisherige Kopie beendet.");
            await toolkitDiskAutosave.retire(auto81.disk,saved,target,blob);
          } else {
            e4("Datei gespeichert. Die automatische Kopie bleibt zur Sicherheit erhalten.");
          }
        }''')
    edit('d==="s"&&(c.preventDefault(),Vlt())','d==="s"&&(c.preventDefault(),Prn(c.shiftKey?"save-as":undefined))')
    return header,bundle
