from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def patch(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Unexpected history anchor {old[:85]}')
        bundle=bundle.replace(old,new,1)
    patch('m.addEventListener("click",v),m.addEventListener("auxclick"','''m.addEventListener("click",event=>{
      v();
      const area=w.record.workspace;
      if(event.detail===1 && !w.record.nativeWindow && ["writer","text"].includes(area) &&
         document.body.dataset.activeWorkspace===area && !document.body.dataset.overview &&
         !document.querySelector("dialog:modal") && t[area]?.documents().some(d=>d.active&&d.id===w.record.id))
        t[area]?.focus?.();
    }),m.addEventListener("auxclick"''')
    patch('smoothScroll:false','smoothScroll:true')
    patch("me&&(we??l).focus({preventScroll:!0})","me&&(we||(q.tabIndex=-1),(we??q).focus({preventScroll:!0}))")
    patch('    panel.append(heading, viewport, status);','    panel.append(viewport, status);')
    patch('    const heading = Po("strong", filename);\n    const viewport = Po("div", "", "toolkit-document-peek-content");','    const viewport = Po("div", "", "toolkit-document-peek-content");')
    anchor='const toolkitLocalSelectedFiles = new Set();'
    inject=anchor
    patch('  let availableRecord = record;', '''  let availableRecord = record;
  toolkitRowRecords.set(row,()=>availableRecord);''')
    patch('    toolkitLocalSelectedFiles.clear();','''    if (toolkitLargeExplorer() || toolkitSelectionModified(event))
      toolkitRememberSelection(current,next);
    toolkitLocalSelectedFiles.clear();''')
    start=bundle.index('async function toolkitConfirmDocumentTrash(')
    end=bundle.index('function toolkitDocumentTrashItem(',start)
    bundle=bundle[:start]+bundle[end:]
    for s in ['    if (!confirmed && !await toolkitConfirmDocumentTrash(record)) return;',
              '      if (!await toolkitConfirmDocumentTrash(record)) return;']:
        patch(s,'')
    patch('  return toolkitUpdateTrash();\n}\n\nfunction toolkitUpdateTrash()', '''  toolkitRememberTrash(record.id);
  return toolkitUpdateTrash();
}

function toolkitUpdateTrash()''')
    anchor='await dr([{table: "decks", key: toolkitTrashPrefix + id, value: {record: snapshot, deletedAt: Date.now(), nativeTrashId}}]);'
    patch(anchor,anchor+"\n  toolkitRememberTrash(id);")
    start=bundle.index('async function toolkitTrashSavedSnapshot(')
    end=bundle.index('async function toolkitTrashLiveDocument(',start)
    bundle=bundle[:start]+bundle[start:end].replace('  document.dispatchEvent(', '  toolkitRememberTrash(id);\n  document.dispatchEvent(')+bundle[end:]
    start=bundle.index('        if (nativeTrashId) {',bundle.index('function toolkitUpdateTrash()'))
    end=bundle.index('      });\n      if (!nativeTrashId)',start)
    bundle=bundle[:start]+'''        await toolkitRestoreHistoryFile(record.id);
        toolkitRememberTrash(record.id, true);
'''+bundle[end:]
    patch('  const changed = Object.fromEntries(s.filter(key=>c(key)!==a[key])', '''  const beforePreferences=toolkitPreferenceSnapshot();
  const changed = Object.fromEntries(s.filter(key=>c(key)!==a[key])''')
    patch('    a={...i};\n    n.dispatchEvent(new Event("kulinna:settings-saved"));','''    toolkitRememberPreferences(beforePreferences,toolkitPreferenceSnapshot());
    a={...i};
    n.dispatchEvent(new Event("kulinna:settings-saved"));''')
    start=bundle.index('function toolkitDocumentsMutate(change)')
    end=bundle.index('async function toolkitMoveCatalogEntry',start)
    block=bundle[start:end]
    if 'const changes =' in block:
        block=block.replace('const entries = lookup.result;', '''const entries = lookup.result;
        const mutations=[];
        tx.addEventListener("complete",()=>toolkitRememberCatalogue(mutations));''').replace('if (value) store.put(value, id);','''mutations.push([id,entries.find(row=>row.id===id),value]);
          if (value) store.put(value, id);''')
        bundle=bundle[:start]+block+bundle[end:]
    patch(inject,inject+"\n"+(root/"toolkit-v068-actions.js").read_text(encoding="utf-8"))
    return header,bundle
