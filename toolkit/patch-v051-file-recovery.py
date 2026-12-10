"""Unify catalog movement and recover files without silently removing linked originals."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'File recovery anchor differs: {old[:120]}')
        bundle = bundle.replace(old, new, 1)

    module = (ROOT / 'toolkit-v051-file-recovery.js').read_text(encoding="utf-8")
    patch('const toolkitBrowserRecoveryLocations = new Map();',
          module + '\nconst toolkitBrowserRecoveryLocations = new Map();')
    patch('  toolkitInstallFileTracking();', '  toolkitInstallFileTracking();\n  toolkitInstallCatalogueRecovery();')
    patch('return entries.filter(entry => entry?.blob instanceof Blob)',
          'return entries.filter(entry => entry?.blob instanceof Blob && !toolkitRecoveryHidden.has(entry.id))')
    patch('toolkitShareFileItem(availableRecord, trigger),',
          'toolkitShareFileItem(availableRecord, trigger),\n        ...[toolkitCatalogueRenameItem(availableRecord,status)].filter(Boolean),')
    patch('cs("home-import").addEventListener("click",()=>d.click())',
          'cs("home-import").addEventListener("click",()=>toolkitChooseCatalogueImports(d,Q))')
    patch('''function toolkitDocumentsImportFiles(files) {
  const input = document.getElementById("home-import-file");
  const transfer = new DataTransfer();
  files.forEach(file => transfer.items.add(file));
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", {bubbles:true}));
}''',
          '''function toolkitDocumentsImportFiles(files) {
  document.dispatchEvent(new CustomEvent("kulinna:document-import",{detail:files}));
}''')
    patch('d.addEventListener("change",()=>{let q=[...d.files];d.value="",Q(q)});',
          'd.addEventListener("change",()=>{let q=[...d.files];d.value="",Q(q)});'
          'document.addEventListener("kulinna:document-import",({detail})=>Q(detail));')
    patch('const saved=eh ? await xhe(file,file.name,"library") : null;',
          'const saved=eh ? await xhe(file,file.name,"library") : null, handle=toolkitCatalogueImportHandles.get(file);')
    patch('...(saved&&{nativeFileId:saved.id,path:saved.path,destination:"library"})};',
          '...(saved&&{nativeFileId:saved.id,path:saved.path,destination:"library"}),'
          '...(handle&&{browserFileHandle:handle,browserArchivePreferred:false,destination:"browser-file"})};')
    patch('''      if (workspace === "home") {
        if (document.body.dataset.activeWorkspace !== "home") us("home", {focus:false});''',
          '''      if (workspace === "home") {
        await context.handles;
        if (document.body.dataset.activeWorkspace !== "home") us("home", {focus:false});''')
    patch('''    use(files,context);
  }, true);
  window.addEventListener("paste",''',
          '''    if (context.workspace==="home") context.handles=toolkitCatalogueDropHandles(transfer,files);
    use(files,context);
  }, true);
  window.addEventListener("paste",''')
    patch('()=>x.move(J)', 'async()=>{const folder=await toolkitMoveCatalogEntry(J);if(folder)b("In Documents verschoben · "+folder)}')
    patch('''const query=Vo("overview-document-search").value.trim().toLocaleLowerCase("de");''',
          '''if(h==="archive")le=le.filter((_,index)=>!toolkitRecoveryHidden.has(X[index]?.id));
const query=Vo("overview-document-search").value.trim().toLocaleLowerCase("de");''')
    patch('''map(({record, deletedAt, nativeTrashId, reference}) => {''',
          '''map(({record, deletedAt, nativeTrashId, reference, catalogueCleanup}) => {''')
    patch('action("eye", "Vorschau", () => toolkitPreview(record));',
          'if (record.blob instanceof Blob) action("eye", "Vorschau", () => toolkitPreview(record));')
    patch('tx.objectStore("documents").put(entry.record, entry.record.id);',
          'tx.objectStore("documents").put(entry.catalogueCleanup ? {...entry.record,keepForRelink:true} : entry.record, entry.record.id);')
    patch('''        null, {icon: "message-square-plus", label: "Kommentieren", action: () => toolkitOpenComments("home", toolkitCommentCapture("home", main))},''',
          '''        ...[toolkitUnboundCatalogue.has(availableRecord.id) && {icon:"rotate-ccw",label:"Dateiverknüpfung prüfen …",
          action:() => toolkitOpenCatalogueRecovery(trigger)}].filter(Boolean),
        null, {icon: "message-square-plus", label: "Kommentieren", action: () => toolkitOpenComments("home", toolkitCommentCapture("home", main))},''')
    anchor = '<p id="home-feedback" role="status" hidden></p>'
    if header.count(anchor) != 1:
        raise ValueError("Documents recovery control anchor differs.")
    header = header.replace(anchor, '''<button type="button" class="home-file-recovery" id="home-file-recovery"
            data-ui-icon="rotate-ccw" aria-haspopup="dialog" hidden><span>Datei wiederherstellen</span></button>
        ''' + anchor)
    header = header.replace('</head>', '''<style>
    #home-file-recovery { justify-self: start; max-inline-size: 100%; }
    .toolkit-file-recovery-list { list-style:none; margin:0; padding:0; display:grid; gap:.9rem; }
    .toolkit-file-recovery-list li { display:grid; gap:.35rem; min-inline-size:0; }
    .toolkit-file-recovery-list li>span { overflow-wrap:anywhere; font-weight:650; }
    .toolkit-file-recovery-list .toolkit-inline-actions { flex-wrap:wrap; }
    </style>
    </head>''')
    return header, bundle
