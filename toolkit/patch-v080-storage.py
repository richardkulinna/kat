"""Batch read-only lookups without changing the on-disk database version."""


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected storage anchor: {old[:55]}")
        bundle = bundle.replace(old, new)

    # Queue primary-key reads together, only for one synchronous render. Never
    # retain results across transactions or read unrelated document blobs.
    anchor = 'async function Br(t,e){'
    edit(anchor, """
const toolkitLookupQueues80 = new Map();
function toolkitLookup80(table, key) {
  let batch = toolkitLookupQueues80.get(table);
  if (!batch) {
    batch = new Map();
    toolkitLookupQueues80.set(table, batch);
    queueMicrotask(async () => {
      toolkitLookupQueues80.delete(table);
      try {
        const tx = (await Kv()).transaction(table);
        tx.onabort = () => {
          for (const item of batch.values()) item.reject(tx.error);
        };
        const store = tx.objectStore(table);
        for (const [id, item] of batch) {
          const request = store.get(id);
          request.onsuccess = () => item.resolve(request.result);
          request.onerror = () => item.reject(request.error);
        }
      } catch (error) {
        for (const item of batch.values()) item.reject(error);
      }
    });
  }
  if (!batch.has(key)) {
    const item = {};
    item.promise = new Promise((resolve,reject) => Object.assign(item,{resolve,reject}));
    batch.set(key,item);
  }
  return batch.get(key).promise;
}
""" + anchor)
    for old in [
        'Br("fileLocations",toolkitDocumentKey(V,record.id)).catch(()=>null)',
        'Br(table, key).catch(() => undefined).finally(() => toolkitHomeLocationCache.delete(lookup))',
        'Br("decks",toolkitArchivePreviewKey(record)).catch(()=>null)',
        'ids.map(id => Br("decks", id))',
    ]:
        edit(old,old.replace('Br(', 'toolkitLookup80('))

    edit('for(let s of vwe.keys()){if(n.has(s))continue;toolkitSessionKept.delete(s);let l=Ef+"clean:"+s,c=await Br("decks",l);',
         """const removed80=[...vwe.keys()].filter(key=>!n.has(key));
const clean80=removed80.length && await Promise.all(removed80.map(key=>toolkitLookup80("decks",Ef+"clean:"+key)));
for(const [index80,s] of removed80.entries()){
toolkitSessionKept.delete(s);let l=Ef+"clean:"+s,c=clean80[index80];""")

    # The file collection is a per-refresh snapshot. Index it once rather than
    # scanning the whole library and retracing paths once per project or row.
    edit('  toolkitDocumentsExplorer = {\n    update(entries, records) {', '''
  const filesById80 = new Map();
  const projectFiles80 = new Map();
  toolkitDocumentsExplorer = {
    projectMembers80(id) { return projectFiles80.get(id)?.slice() ?? []; },
    update(entries, records) {''')
    edit('      files = records;\n      if (!folders.has(folder))', '''      files = records;
      filesById80.clear();
      projectFiles80.clear();
      const owners = new Map();
      for (const file of files) {
        filesById80.set(file.id, file);
        if (file.workspace === "external") continue;
        if (!owners.has(file.folder)) {
          const owner = toolkitDocumentsFolderPath(folders,file.folder).findLast(item => item.project);
          owners.set(file.folder,owner?.id);
        }
        const id = owners.get(file.folder);
        if (!projectFiles80.has(id)) projectFiles80.set(id,[]);
        projectFiles80.get(id).push(file);
      }
      if (!folders.has(folder))''')
    edit('''return explorer.files.filter(file =>
      file.workspace !== "external" && toolkitDocumentsFolderPath(explorer.folders, file.folder).findLast(folder => folder.project)?.id === id);''',
         'return explorer.projectMembers80(id);')
    edit('files.find(item => item.id === event.dataTransfer.getData("application/x-kulinna-archive-entry"))',
         'filesById80.get(event.dataTransfer.getData("application/x-kulinna-archive-entry"))')
    edit('files.filter(entry => record.related.includes(entry.id)).length',
         '[...new Set(record.related)].filter(id => filesById80.has(id)).length')
    return header, bundle
