"""Refresh authorized local file bindings in Documents, keeping offline copies available."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        count = bundle.count(old)
        if count != 1:
            raise ValueError(f'Expected one linked-file anchor for {old[:90]!r}, found {count}')
        bundle = bundle.replace(old, new, 1)

    home = 'function toolkitHomeFileLocation(record) {'
    patch(home, (ROOT / 'toolkit-v037-file-tracking.js').read_text(encoding='utf-8') + '''
function toolkitHomeFileLocation(record) {
  return toolkitResolveLinkedLocation(record, toolkitRecordedFileLocation(record));
}
function toolkitRecordedFileLocation(record) {''')
    patch('function installToolkitHomeExtras(openHome) {',
          'function installToolkitHomeExtras(openHome) {\n  toolkitInstallFileTracking();')
    patch('toolkitDownloadsDirectory=t.downloads===true,document.dispatchEvent(new Event("kulinna:downloads"))',
          'toolkitDownloadsDirectory=t.downloads===true,toolkitLinkedNativeSupported=t.linkedFileTracking===true,document.dispatchEvent(new Event("kulinna:downloads"))')
    patch('  function showMenu(event) {\n', '''  const linkedFileAction = toolkitLinkedFileMenu(record, status);
  if (linkedFileAction) items.push(linkedFileAction);
  function showMenu(event) {
''')
    original_menu = '  if (actions.length) {\n    main.setAttribute("aria-haspopup", "menu");'
    if original_menu in bundle:
        patch(original_menu, original_menu.replace('actions.length', 'items.length'))
    patch('    const recorded = toolkitRecordedDocumentFilename(record);\n', '''    const originalStatus = main.querySelector(".toolkit-home-file-status");
    if (originalStatus && (location.nativeFileId || record.browserFileHandle) && location.exists === false) {
      originalStatus.textContent = "Original nicht erreichbar";
      originalStatus.dataset.fileStatus = "missing";
    }
    const recorded = toolkitRecordedDocumentFilename(record);
''')
    patch('if (!gy() || !fileId || record.exists === false) return;',
          'if (!gy() || !fileId || (location.exists ?? record.exists) === false) return;')
    patch('async function toolkitArchivedDocumentFile(record) {', '''async function toolkitArchivedDocumentFile(record) {
  if (!gy() && record.browserFileHandle && !record.browserArchivePreferred) {
    const live = await toolkitResolveBrowserLink(record);
    if (live) return live.file;
  }''')
    # Native open already checks and updates the authoritative ID-to-file registry.
    patch('let{objects:e}=await qU("open",{fileId:t}),n=e?.[0];',
          'let{objects:e,items}=await qU("open",{fileId:t}),n=e?.[0];toolkitRememberNativeLink(items?.[0]);')
    patch('return o.state==="saved"?o.items?.[0]:null',
          'return o.state==="saved"?toolkitRememberNativeLink(o.items?.[0])??o.items?.[0]:null')
    patch('let r=SNe(t,e),i={nativeFileId:n.id,path:n.path,filename:n.filename};',
          'let r=SNe(t,e),live=toolkitTrackedNativeFiles.get(n.id)?.value,i={nativeFileId:n.id,path:live?.path??n.path,filename:live?.filename??n.filename};')
    patch('id:entryKey, workspace:documentFile?workspace:fileWorkspace, blob, folder:stored?.folder??"",', '''id:entryKey, workspace:documentFile?workspace:fileWorkspace, blob, folder:stored?.folder??"",
        ...(!eh && mode !== "save-as" && stored?.browserFileHandle ? {
          browserFileHandle:stored.browserFileHandle, browserArchivePreferred:true,
        } : {}),''')
    patch('saveDestination: saved ? "existing" : archived?.saveDestination ?? "library",', '''saveDestination: saved ? "existing" : archived?.saveDestination ?? "library",
    ...(archived?.browserFileHandle ? {browserArchivePreferred:true} : {}),''')
    patch('!oldArchive?.nativeFileId && !oldArchive?.path)', '!oldArchive?.nativeFileId && !oldArchive?.path && !oldArchive?.browserFileHandle)')
    patch('archive?.nativeFileId || archive?.path);', 'archive?.nativeFileId || archive?.path || archive?.browserFileHandle);')
    return header, bundle
