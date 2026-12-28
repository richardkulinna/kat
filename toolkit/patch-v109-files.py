"""Reconcile confirmed Windows changes with the archive. Never delete an original."""
from pathlib import Path


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f'Linked files anchor: {key}')
        bundle = bundle.replace(key, replacement, 1)

    anchor = 'function toolkitInstallFileTracking() {'
    edit(anchor, Path(__file__).with_name('linked109.js').read_text() + anchor + '''
  document.addEventListener("kulinna:archive-changed",scheduleLinked109);
  document.addEventListener("kulinna:workspace-changed",scheduleLinked109);
  document.addEventListener("visibilitychange",scheduleLinked109);
  window.addEventListener("focus",scheduleLinked109);
  if(go)setInterval(scheduleLinked109,15000);
  scheduleLinked109();''')
    edit('  "windows-trash": "Original im Windows-Papierkorb",',
         '  "windows-trash": "Original im Windows-Papierkorb",\n  "deleted": "Original gelöscht",')
    edit('["windows-trash", "missing", "removed"].includes(current?.locationState)',
         '["windows-trash", "deleted", "missing", "removed"].includes(current?.locationState)')
    edit('["toolkit-trash", "windows-trash"].includes(location.locationState)',
         '["toolkit-trash", "windows-trash", "deleted"].includes(location.locationState)')
    edit('  const restored=await toolkitUniqueArchiveEntry(entry.catalogueCleanup?{...entry.record,keepForRelink:true}:entry.record);',
         '''  const restored=await toolkitUniqueArchiveEntry(entry.catalogueCleanup?{...entry.record,keepForRelink:true}:entry.record);
  if(entry.externalDeletion109){
    // This restores our stored bytes, never writes to the original path.
    delete restored.nativeFileId;
    delete restored.path;
    delete restored.exists;
    restored.saveDestination=restored.destination="library";
  }''')
    edit('.map(({record, deletedAt, nativeTrashId, reference, catalogueCleanup}) => {',
         '.map(({record, deletedAt, nativeTrashId, reference, catalogueCleanup, externalDeletion109}) => {')
    edit('      toolkitHomeDocumentVisual(caption, record, true);',
         '''      if(externalDeletion109)caption.lastElementChild.prepend("Original gelöscht · ");
      toolkitHomeDocumentVisual(caption, record, true);''')
    edit('      action("rotate-ccw", "Wiederherstellen", async () => {',
         '      action("rotate-ccw", externalDeletion109 ? "Bibliothekskopie wiederherstellen" : "Wiederherstellen", async () => {')
    return header, bundle
