  // Persist only the binding and checksum. Native handles returned by "open"
  // are read-only and need to be reacquired by stable file ID on each write.
  async function linked84(entry,blob) {
    return {linked84:true,archiveId:entry.id,handle:entry.browserFileHandle,
      fileId:entry.nativeFileId,filename:entry.externalName82 || entry.filename,
      label:entry.path || entry.externalName82 || entry.filename,hash:await toolkitDocumentVersionHash(blob)};
  }

  async function writeLinked84(dest,snapshot) {
    const {workspace,originalId:id}=snapshot;
    const archive=await Br("documents",dest.archiveId);
    const conflict=()=>new Error("„"+dest.label+"“ wurde außerhalb des Dokuments geändert. Prüfe die Datei oder speichere eine Kopie.");
    if (!archive?.manual81 || archive.workspace!==workspace ||
        archive.nativeFileId!==dest.fileId || !archive.blob ||
        await toolkitDocumentVersionHash(archive.blob)!==dest.hash ||
        (dest.handle && !await dest.handle.isSameEntry(archive.browserFileHandle))) throw conflict();
    const extension=whe(dest.filename);
    let file;
    if (workspace==="pdf" && ["pdf","kpdf"].includes(extension)) {
      const entry={...snapshot.data,id};
      if (extension==="pdf") file=IY(await toolkitWritePdfOutput(entry));
      else {
        const review=await pdf82Review(entry);
        file=await Xqe({...entry.project,reviewComments:review.rows,reviewText:review.text},entry.file);
      }
    } else {
      file=await toolkitDocumentVersionFile(snapshot);
      if (!file || (workspace!=="text" && whe(file.name)!==extension))
        throw new Error("Dieses Ausgabeformat benötigt „Speichern unter“.");
    }
    const read=()=>dest.handle ? dest.handle.getFile() : OO(dest.fileId);
    const hash=await toolkitDocumentVersionHash(file);
    const verify=async expected=>{
      const current=await read();
      if (await toolkitDocumentVersionHash(current)!==expected) throw conflict();
      return current;
    };
    await verify(dest.hash);
    if (hash===dest.hash) return;
    if (toolkitDocumentAutosave.target(workspace,id)?.disk!==dest) return;
    if (dest.handle) {
      const stream=await dest.handle.createWritable({mode:"exclusive"});
      try {
        await stream.write(file);
        await verify(dest.hash);
        await stream.close();
      } catch(error) {
        await stream.abort().catch(()=>{});
        throw error;
      }
    } else {
      if (!eh || !dest.fileId) throw conflict();
      const saved=await xhe(file,dest.filename,"existing",dest.fileId);
      if (!saved || saved.id!==dest.fileId) throw conflict();
      dest.label=saved.path || dest.label;
    }
    const saved=await verify(hash);
    dest.hash=hash;
    // Keep the catalogue copy current without undoing a concurrent move.
    const current=await Br("documents",dest.archiveId);
    if (!current || current.modified!==archive.modified) throw conflict();
    await dr([{table:"documents",key:dest.archiveId,value:{...current,blob:file,modified:saved.lastModified}}]);
    document.dispatchEvent(new Event("kulinna:archive-changed"));
  }
