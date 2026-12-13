"""Serialize picker commits and automatic writes for the same document."""
from pathlib import Path


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected 0.84 save anchor {old[:90]}")
        bundle = bundle.replace(old, new, 1)

    edit("    const chosen = choice.format;\n    const revision81",
         "    return await toolkitDocumentVersions.serializeSave(workspace,id,async()=>{\n    const chosen = choice.format;\n    const revision81")
    edit("    return {format:chosen,filename:saved.filename,inPlace:!!(inPlace || localInPlace)};",
         "    return {format:chosen,filename:saved.filename,inPlace:!!(inPlace || localInPlace)};\n    });")
    edit("    observe, referenceChanged, flush, pin, cancel, closed, resume, canAutoClose, isSaved, hasUnsaved, location, stop};",
         """    serializeSave(workspace,id,operation) {
      return id && toolkitDocumentAutosave.enabled(workspace,id)
        ? enqueue(getEntry(workspace,id),operation) : operation();
    },
    observe, referenceChanged, flush, pin, cancel, closed, resume, canAutoClose, isSaved, hasUnsaved, location, stop};""")
    edit("  async function retire(disk, saved, handle, blob) {",
         Path(__file__).with_name("toolkit-v084-save.js").read_text(encoding="utf-8")+
         "\n  async function retire(disk, saved, handle, blob) {")
    edit("  return {destination,write,retire};","  return {destination,write,retire,linked84};")
    edit("    if (!dest?.native && !dest?.folder) return;",
         """    if (dest?.linked84) return writeLinked84(dest,snapshot);
    if (!dest?.native && !dest?.folder) return;""")
    edit('previous = await Br("documents",location.archiveId).catch(()=>null) ?? previous;',
         'previous = await Br("documents",location.archiveId).catch(()=>null) ?? (location.pendingLink84 ? null : previous);')
    edit('stored?.id ?? (copying81 ? $e() : key)', 'stored?.id ?? (copying81 ? $e() : location?.pendingLink84 ? location.archiveId : key)')
    # A physical save can succeed before the catalogue transaction fails.
    # Do not let a queued write follow the old file, or re-enable through
    # location()'s fallback to a previous archive. Ctrl+S retries the new link.
    edit('        if (error.name==="DuplicateFileName" || !eh && choice.destination === "library") throw error;',
         """        if (documentFile && (target || saved.id)) {
          locationRecord.pendingLink84=true;
          if (toolkitDocumentAutosave.enabled(workspace,id)) {
            toolkitDocumentAutosave.forget(workspace,id);
            e4("Datei gespeichert. Automatische Sicherung pausiert, weil die Verknüpfung fehlt. Drücke Strg+S und aktiviere die Sicherung danach erneut.");
          }
        } else if (error.name==="DuplicateFileName" || choice.destination==="library") throw error;""")
    start = bundle.index("        if (auto81 && !(auto81.isolated82 && sameTarget82)")
    end = bundle.index('        document.dispatchEvent(new Event("kulinna:documents"));',start)
    edit(bundle[start:end], '''        const active84 = toolkitDocumentAutosave.target(workspace,id);
        if (linked81 && active84 && (target || saved.id || choice.destination==="library")) {
          const previousDisk = active84.disk;
          const linked = Boolean(target || saved.id);
          active84.disk = linked ? await toolkitDiskAutosave.linked84(entry,blob) : {label:"Toolkit"};
          active84.isolated82 = linked;
          active84.archiveId = entryKey;
          await toolkitDocumentAutosave.remember(workspace,id);
          if (linked && !previousDisk?.linked84 && active84===auto81 && linked81 &&
              revision81!==undefined && toolkitDocumentVersionLive(workspace,id)?.revision===revision81) {
            await toolkitDiskAutosave.retire(previousDisk,saved,target,blob);
          }
        }
''')
    edit('      const disk = await toolkitDiskAutosave.destination();\n      const local = workspace === "invoice"',
         '      const local = workspace === "invoice"')
    edit('      const filename = location?.archive?.filename;',
         '''      if (location && yhe.get(location.binding)?.pendingLink84)
        throw new Error("Verknüpfe die Datei zuerst mit Strg+S.");
      const archive = location?.archive;
      const filename = archive?.filename;
      // Only a completed manual save constitutes permission to use this file.
      const linked = archive?.manual81 && archive.blob instanceof Blob &&
        (archive.browserFileHandle || archive.nativeFileId);
      const disk = linked ? await toolkitDiskAutosave.linked84(archive,archive.blob) :
        archive?.manual81 && !location.external ? {label:"Toolkit"} : await toolkitDiskAutosave.destination();''')
    return header,bundle
