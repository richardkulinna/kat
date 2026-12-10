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

    start = header.index('<section id="toolkit-pref-panel-files"')
    end = header.index('</section>', start)
    header = header[:end] + '''
      <fieldset id="toolkit-file-recovery" hidden>
        <legend>Dateiverfolgung und Wiederherstellung</legend>
        <label class="kit-setting-inline">
          <input type="checkbox" role="switch" class="toolkit-setting-switch" id="toolkit-file-recovery-advanced"
                 aria-describedby="toolkit-file-recovery-help"> Auf dem ursprünglichen Laufwerk suchen
        </label>
        <p class="toolkit-interface-help" id="toolkit-file-recovery-help">Erlaube Toolkit, verknüpfte Originale anhand ihrer
          Windows-Datei-ID auch außerhalb ausgewählter Ordner zu finden. Das gilt für erreichbare Dateien auf dem
          ursprünglichen NTFS- oder ReFS-Laufwerk und verwendet deine Windows-Dateiberechtigungen.</p>
        <div class="kit-setting-links">
          <button type="button" id="toolkit-file-recovery-bin" data-ui-icon="trash-2">Windows-Papierkorb öffnen</button>
        </div>
      </fieldset>
    ''' + header[end:]
    home = 'function toolkitHomeFileLocation(record) {'
    patch(home, (ROOT / 'toolkit-v037-file-tracking.js').read_text(encoding='utf-8') + '''
function toolkitHomeFileLocation(record) {
  return toolkitResolveLinkedLocation(record, toolkitRecordedFileLocation(record));
}
function toolkitRecordedFileLocation(record) {''')
    patch('function installToolkitHomeExtras(openHome) {',
          'function installToolkitHomeExtras(openHome) {\n  toolkitInstallFileTracking();')
    patch('toolkitDownloadsDirectory=t.downloads===true,document.dispatchEvent(new Event("kulinna:downloads"))',
          'toolkitDownloadsDirectory=t.downloads===true,toolkitLinkedNativeSupported=t.linkedFileTracking===true,'
          'toolkitNativeRecoverySupported=t.linkedFileRecovery===true,toolkitNativeRenameSupported=t.linkedFileRename===true,toolkitConfigureNativeRecovery(),'
          'document.dispatchEvent(new Event("kulinna:downloads"))')
    patch('  function showMenu(event) {\n', '''  let availableRecord = record;
  function showMenu(event) {
''')
    patch('items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items,',
          '''items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items,
        toolkitShareFileItem(availableRecord, trigger),
        ...[availableRecord.exists !== false || availableRecord.blob instanceof Blob
          ? toolkitDocumentTrashItem(availableRecord, status) : null,
          toolkitLinkedFileMenu(availableRecord, status)].filter(Boolean),
        ...toolkitNativeOriginalActions(availableRecord, status),''')
    patch('  if (items.length) {\n    main.setAttribute("aria-haspopup", "menu");',
          '  if (record.id) {\n'
          '    main.setAttribute("aria-haspopup", "menu");')
    patch('    const filename = !record.dirty ? locationName || recorded : recorded || locationName;\n',
          '''    availableRecord = {...record, nativeFileId:location.nativeFileId ?? record.nativeFileId,
      exists:location.exists ?? record.exists};
    const filename = !record.dirty ? locationName || recorded : recorded || locationName;
''')
    patch('    const recorded = toolkitRecordedDocumentFilename(record);\n', '''    const originalStatus = main.querySelector(".toolkit-home-file-status");
    if (originalStatus && (location.nativeFileId || record.browserFileHandle) && location.exists === false) {
      originalStatus.textContent = toolkitNativeLocationLabels[location.locationState] ?? "Original nicht erreichbar";
      originalStatus.dataset.fileStatus = ["toolkit-trash", "windows-trash"].includes(location.locationState) ? "trash" : "missing";
    }
    const recorded = toolkitRecordedDocumentFilename(record);
''')
    patch('if (record.nativeFileId) keys.push("id:" + record.nativeFileId);',
          'if (record.nativeFileId) return ["id:" + record.nativeFileId];')
    patch('    list.replaceChildren(...(rows.length ? rows : [Po("li", filter ?', '''
    const linkedTrash = new Set(recent.flatMap(entry => entry.nativeTrashId ? [entry.nativeTrashId] : []));
    const nativeTrash = await toolkitNativeTrashRows(filter, linkedTrash).catch(() => ({rows:[], total:0}));
    rows.push(...nativeTrash.rows);
    list.replaceChildren(...(rows.length ? rows : [Po("li", filter ?''')
    patch('document.getElementById("home-trash-count").textContent = recent.length;',
          'document.getElementById("home-trash-count").textContent = recent.length + nativeTrash.total;')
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
    patch('saveDestination: saved ? "existing" : archived?.saveDestination ?? "library",', '''saveDestination: saved ? "existing" : archived?.saveDestination ?? "library",
    ...(archived?.browserFileHandle ? {browserArchivePreferred:true} : {}),''')
    patch('!oldArchive?.nativeFileId && !oldArchive?.path)', '!oldArchive?.nativeFileId && !oldArchive?.path && !oldArchive?.browserFileHandle)')
    patch('archive?.nativeFileId || archive?.path);', 'archive?.nativeFileId || archive?.path || archive?.browserFileHandle);')
    patch('items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items,',
          'items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items.filter(item => item.label !== "Aus Bibliothek entfernen"),')
    patch('toolkitOverviewDocumentVisual(row,{workspace:d,...file});',
          'toolkitOverviewDocumentVisual(row,{workspace:d,...file});toolkitBindWorkspaceFileMenu(row,{workspace:d,...file});')
    patch('async function V(q){let _=q.map(({file:ne,workspace:re})=>({id:$e(),workspace:re,filename:ne.name,title:re==="external"?ne.name:ne.name.replace(qrn,""),folder:m.folder,modified:Date.now(),blob:ne.slice(0,ne.size,ne.type)}));await dr(_.map(ne=>({table:"documents",key:ne.id,value:ne}))),await le()}',
          '''async function V(files){
      const folder=m.folder;
      for(const {file,workspace} of files) {
        const saved=eh ? await xhe(file,file.name,"library") : null;
        if(eh && !saved) throw new Error("Die Datei konnte nicht im Toolkit-Ordner abgelegt werden.");
        const id=saved?.id ? toolkitManagedDocumentKey(saved.id) : $e(), filename=saved?.filename??file.name;
        const record={id,workspace,filename,title:workspace==="external"?filename:filename.replace(qrn,""),
          folder,modified:saved?.modified??Date.now(),blob:file.slice(0,file.size,file.type),
          ...(saved&&{nativeFileId:saved.id,path:saved.path,destination:"library"})};
        await dr([{table:"documents",key:id,value:record}]);
      }
      await le();
    }''')
    begin = bundle.index('async function zat(t){')
    end = bundle.index('async function _at(', begin)
    bundle = bundle[:begin] + '''
async function zat(id) {
  try {
    const snapshot=await toolkitDocumentVersionReferenceSnapshot(id);
    if(!snapshot)return;
    const blob=await toolkitDocumentVersionFile(snapshot);
    const trashId=$e(), key=toolkitTrashPrefix+trashId;
    const record={id:trashId,title:snapshot.title,filename:blob.name,workspace:"references",blob,modified:Date.now()};
    await dr([{table:"decks",key,value:{record,deletedAt:Date.now(),reference:snapshot}}]);
    try {
      await toolkitDocumentVersions.cancel("references",id);
      await aEe(id);
    } catch (issue) {
      await dr([{table:"decks",key}]);
      throw issue;
    }
    if(vi===id){vi=null;el=Nu=false;xh();}
    document.dispatchEvent(new Event("kulinna:archive-changed"));
    Pr("Quelle in den Papierkorb verschoben.");
  } catch (issue) { Pr(issue.message); }
}
function Hat(source, trigger, {x,y,anchor=trigger}={}) {
  const recover = () => Ne("refs-records").querySelector('[data-ref-source="'+CSS.escape(source.id)+'"]')??Ne("refs-search");
  const file={id:source.id,workspace:"references",title:hi(source)};
  const items=[
    {icon:"pencil",label:"Bearbeiten",action:()=>_at(source.id)},
    {icon:"folder-input",label:"In Sammlung verschieben …",action:()=>qat([source.id])},
    toolkitShareFileItem(file,anchor,async()=>toolkitDocumentVersionFile(await toolkitDocumentVersionReferenceSnapshot(source.id))),
  ];
  if(source.attachment)items.push({icon:"share-2",label:"PDF-Anhang teilen …",action:()=>toolkitShareFile(file,anchor,async()=>{
    const blob=await M2(source.id);
    return blob&&new File([blob],source.attachment.name,{type:"application/pdf"});
  }).catch(issue=>Pr(issue.message))});
  items.push({icon:"trash-2",label:"In den Papierkorb verschieben",action:async()=>{
    if((vi!==source.id||await bC())&&await toolkitConfirmDocumentTrash(file))await zat(source.id);
  }});
  return sd({x,y,anchor,restoreFocus:recover,items});
}
''' + bundle[end:]
    return header, bundle
