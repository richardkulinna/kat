"""Store only edited documents in each editor's private recovery database."""


def apply(header, bundle):
    def replace(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected draft anchor: {old}")
        bundle = bundle.replace(old, new, 1)

    # Mark examples at the source. Never reinterpret recoveredDirty on an
    # incoming transfer, restored document, or project as a preview flag.
    for old in (
        'toolkitSendWorkspaceFile(area, file, {recoveredDirty:true, editorTab:tab',
        'Ls[area].openFile(file, {recoveredDirty: true})',
        'toolkitSendWorkspaceFile(t,e,{recoveredDirty:true})',
        'Ls[t].openFile(e,{recoveredDirty:!0})',
        'Ls[area].openFile(file, {recoveredDirty:true})',
    ):
        replace(old, old.replace(':true', ':false').replace(': true', ': false').replace(':!0', ':!1'))

    # XLSX sheets used to start dirty solely because they were converted.
    # Keep the original grouping and apply recoveredDirty for real recovery.
    replace('OC({...l,workbookId:o},{dirty:!0})', 'OC({...l,workbookId:o},{dirty:!!e.recoveredDirty})')

    anchor = 'function toolkitRememberBlank(workspace, id) {'
    replace(anchor, '''function toolkitUnchangedPreview(area, record) {
  // Unknown states are recoverable. A pending edit can precede a revision.
  return record?.dirty === false && !record.pending;
}

''' + anchor)

    # Filter before serialization. Clear obsolete recovery slots when the
    # last dirty tab is saved, closed, or reverted to its clean revision.
    replace('e=Ui.filter(r=>!r.placeholder),n=e.map(r=>({id:r.documentId,data:HQ(r)',
            'e=Ui.filter(r=>!r.placeholder&&r.dirty!==false),n=e.map(r=>({id:r.documentId,data:HQ(r)')
    replace('i.objectStore("session").put(t,cl("drafts","writer"))',
            't.documents.length?i.objectStore("session").put(t,cl("drafts","writer")):i.objectStore("session").delete(cl("drafts","writer"))')
    replace('let t=[...Pc].map(([e,n])=>({id:e,deck:q6(n.deck)',
            'let t=[...Pc].filter(([,n])=>n.deckRevision!==n.savedRevision).map(([e,n])=>({id:e,deck:q6(n.deck)')
    replace('key:cl("active","slides"),value:{documents:t,active:zi}',
            'key:cl("active","slides"),value:t.length?{documents:t,active:t.some(d=>d.id===zi)?zi:t[0].id}:void 0')
    replace('let t=ei.map(e=>({id:e.id,dirty:JZ(e),data:eL(e)}))',
            'let t=ei.filter(JZ).map(e=>({id:e.id,dirty:JZ(e),data:eL(e)}))')
    replace('key:hst,value:{documents:t,active:ve?.id}',
            'key:hst,value:t.length?{documents:t,active:t.some(d=>d.id===ve?.id)?ve.id:t[0].id}:void 0')
    replace('key:vke+n,value:r&&{id:n,created:r.created',
            'key:vke+n,value:!r||!Ske(r)?void 0:{id:n,created:r.created')
    replace('key:plt,value:ls.has(Ue.id)?Ue.id:void 0',
            'key:plt,value:ls.has(Ue.id)&&Ske(Ue)?Ue.id:void 0')
    replace('let e=[...new Set(wi.map(({project:r})=>r).filter(Boolean))],n=wi.map(r=>({id:r.id,name:r.name',
            'let edits=wi.filter(r=>r.dirty!==false),e=[...new Set(edits.map(({project:r})=>r).filter(Boolean))],n=edits.map(r=>({id:r.id,name:r.name')
    replace('projects:e.map(({title:r})=>r),documents:n,active:nt?.id',
            'projects:e.map(({title:r})=>r),documents:n,active:nt?.dirty?nt.id:n[0]?.id')
    replace('i.objectStore(mB).put(t,Qtt)',
            't.documents.length?i.objectStore(mB).put(t,Qtt):i.objectStore(mB).delete(Qtt)')
    return header, bundle
