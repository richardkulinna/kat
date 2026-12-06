"""Extend Toolkit's recoverable document sessions with autosave and version history."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Document history anchor changed: {old[:120]!r}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    anchor = "var va=t=>document.getElementById(t),yct="
    source = (ROOT / "toolkit-v036-document-versions.js").read_text(encoding="utf-8")
    patch(anchor, source + "\n" + anchor)

    patch('let h=await jG(s,c.id);e.push({table:"decks",key:u,value:h})',
          'let h=await jG(s,c.id);toolkitDocumentVersions.observe(s,c,h);e.push({table:"decks",key:u,value:h})')
    patch('active:r.active!==!1,dirty:!!r.dirty,owner:nb,documentKey:i',
          'active:r.active!==!1,dirty:!!r.dirty&&!toolkitDocumentVersions.isSaved(e,r.id,r),owner:nb,documentKey:i')
    patch('''{name:e.name,bytes:e.originalBytes,text:e.state.doc.toString(),savedText:e.savedText.toString(),named:e.named,''',
          '''{name:e.name,filename:yK(e),bytes:e.originalBytes,format:e.format,lineEnding:e.lineEnding,
originalUnchanged:e.state.doc.eq(e.originalText),text:e.state.doc.toString(),savedText:e.savedText.toString(),named:e.named,''')
    patch('async function Pve(t){if(await AB,Q9e(t.name))',
          'async function Pve(t,{restoreId}={}){if(await AB,Q9e(t.name))')
    patch('let e=await oh(t);return eC(e),e}function ont(',
          'let e=await oh(t);return eC(e,{restoreId}),e}function ont(')
    patch('project:r=null,open:i=!0,snapshot:o=null,profile:a=o?o.standard:Gn()',
          'project:r=null,open:i=!0,snapshot:o=null,restoreId,profile:a=o?o.standard:Gn()')
    patch('w.id=o?.id??"document-tab-"+ZS++', 'w.id=o?.id??restoreId??"document-tab-"+$e()')
    patch('r={...t,id:e.restoreId??"document-tab-"+ZS++},i=Number(r.id.replace("document-tab-",""));Number.isSafeInteger(i)&&(ZS=Math.max(ZS,i+1));',
          'r={...t,id:e.restoreId??"document-tab-"+$e()};')
    patch(r'!/^document-tab-[1-9]\d*$/u.test(i.id)',
          r'!/^document-tab-(?:[1-9]\d*|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/iu.test(i.id)')
    patch('r.add(i.id),ZS=Math.max(ZS,Number(i.id.slice(13))+1);', 'r.add(i.id);')
    patch('nt=null,bB=100,ZS=1,yB=0', 'nt=null,bB=100,yB=0')
    patch('async function Bke(t,{sourceId:e}={})', 'async function Bke(t,{sourceId:e,restoreId}={})')
    patch('BY({...r,sourceFilename:t.name});let i=r.project.pages.length',
          'BY({...r,sourceFilename:t.name},true,{restoreId});let i=r.project.pages.length')
    for name, workspace in [('rnt', 'text'), ('Bot', 'writer'), ('Rst', 'design')]:
        patch(f'function {name}(t){{t.preventDefault(),t.returnValue=""}}',
              f'function {name}(t){{if(toolkitDocumentVersions.hasUnsaved("{workspace}")){{t.preventDefault();t.returnValue=""}}}}')

    close = '''    toolkitClosing.add(key);
    try {
      if (action === "save") {
        if (app.saveLocal) await app.saveLocal(record.id);
        else await toolkitSaveClosedDocument({...record, dirty: live.dirty}, app);
      } else if (live.dirty && !empty) {'''
    patch(close, '''    toolkitClosing.add(key);
    try {
      if (action === "save") {
        const saved = await toolkitDocumentVersions.flush(record.workspace, record.id);
        if (!saved) {
          if (app.saveLocal) await app.saveLocal(record.id);
          else await toolkitSaveClosedDocument({...record, dirty: live.dirty}, app);
        }
      } else if (live.dirty && !empty) {
        await toolkitDocumentVersions.cancel(record.workspace, record.id);''')
    patch('''      toolkitNewDocuments.delete(key);
      toolkitEditorControls?.closed(record, afterClose);''', '''      toolkitDocumentVersions.closed(record.workspace, record.id);
      toolkitNewDocuments.delete(key);
      toolkitEditorControls?.closed(record, afterClose);''')
    patch('finally { toolkitClosing.delete(key); }',
          'finally { toolkitClosing.delete(key); toolkitDocumentVersions.resume(record.workspace, record.id); }')

    # Motion and Present have text overlays that commit their changes at blur.
    # Capture the text they currently show without dismissing those overlays.
    patch('function blt(){return[...ls.values()].map(t=>({id:t.id,title:t.project.title,dirty:Ske(t),revision:t.revision,active:t===Ue}))}',
          '''function blt(){return [...ls.values()].map(t=>{
  const pending=toolkitVersionMotionEdit(t);
  return {id:t.id,title:t.project.title,dirty:Ske(t)||!!pending,pending:!!pending,
    revision:pending?JSON.stringify([t.revision,pending.id,pending.text]):t.revision,active:t===Ue};
})}''')
    patch('documents:blt,documentFile:Knn,openFile:Alt',
          'documents:blt,documentFile:Knn,sessionData:toolkitVersionMotionFile,openFile:Alt')
    patch('function Mfe(){return Ey(),[...Pc].map(([t,e])=>({id:t,title:e.deck.title,dirty:e.deckRevision!==e.savedRevision,revision:e.deckRevision,active:t===zi}))}',
          '''function Mfe(){Ey();return [...Pc].map(([t,e])=>{
  const pending=toolkitVersionSlideEdit(t,e);
  return {id:t,title:e.deck.title,dirty:e.deckRevision!==e.savedRevision||!!pending,pending:!!pending,
    revision:pending?JSON.stringify(pending):e.deckRevision,active:t===zi};
})}''')
    patch('openFile:Nfe,documentFile:lqe,openDocument:AD',
          'openFile:Nfe,documentFile:lqe,sessionData:toolkitVersionSlideFile,openDocument:AD')

    patch('''    sessionData: snapshot,
    isEmpty: id => {''', '''    sessionData: snapshot,
    async restoreVersion(id, data) {
      await load();
      const saved = recordFor(id);
      if (saved?.issue) throw new Error("Ausgestellte Rechnungen sind unveränderlich.");
      const old = tabs.get(id);
      const form = validateDraftFile(data.form);
      tabs.set(id, {id, form, dirty: true, version: saved?.version ?? 0, revision: (old?.revision ?? 0) + 1});
      if (active === id) { renderEditor(); notify(); }
      else openDocument(id);
    },
    isEmpty: id => {''')
    patch('dirty: entry.dirty, revision: entry.revision + entry.version})),',
          'dirty: entry.dirty, revision: entry.revision + entry.version, versionable: !recordFor(entry.id)?.issue})),')

    patch('ou.set(t.id,t),ax([t.id]),t}async function aEe',
          'ou.set(t.id,t),ax([t.id]),toolkitDocumentVersions.referenceChanged(t.id),t}async function aEe')
    patch("queueMicrotask(installToolkitInvoiceStandards);",
          "queueMicrotask(installToolkitInvoiceStandards);\nqueueMicrotask(toolkitInstallDocumentVersionReferences);")
    return header, bundle
