"""Preserve local copies when a volume or a single file cannot be reached."""


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"Drive status anchor: {key}")
        bundle = bundle.replace(key, replacement, 1)

    edit('  "missing": "Original nicht erreichbar",', '''  "missing": "Original nicht erreichbar",
  "offline": "Laufwerk nicht verbunden",
  "denied": "Dateizugriff nicht erlaubt",''')
    edit('issue.name === "NotFoundError" ? "missing" : "unavailable"',
         'issue.name === "NotFoundError" ? "missing" : issue.name === "NotAllowedError" ? "denied" : "unavailable"')
    edit('if (toolkitNativeRenameSupported && linked?.locationState !== "windows-trash") {',
         '''if (linked?.locationState === "offline" || linked?.locationState === "missing") {
    items.push(action("refresh-cw", "Speicherort erneut prüfen", async () => {
      const current = (await qU("locate", {fileId:id})).items?.[0];
      if (current?.id !== id) return status("Speicherort konnte nicht geprüft werden.");
      toolkitNativeLinkChanged(current);
      if (current.exists) P1("Original wieder verfügbar.");
      else status(toolkitNativeLocationLabels[current.locationState] ?? "Original nicht erreichbar");
    }));
  } else if (toolkitNativeRenameSupported && linked?.exists !== false) {''')
    edit('if (!current?.canTrash) throw new Error("Toolkit kann die Originaldatei',
         '''if (current?.locationState === "offline") throw new Error("Schließe das Laufwerk an, um das Original zu verschieben. Die Kopie bleibt in Documents.");
  if (!current?.canTrash) throw new Error("Toolkit kann die Originaldatei''')
    # Resolve against every binding both at scan time and inside the write
    # transaction. An older archive ID may outlive Save As or a browser relink.
    anchor = 'async function scanLinked109(){'
    edit(anchor, '''function linkedBindings120(rows) {
  const links=new Map();
  for(const entry of rows){
    if(!entry?.archiveId)continue;
    if(!links.has(entry.archiveId))links.set(entry.archiveId,[]);
    links.get(entry.archiveId).push(entry);
  }
  return links;
}
function consistentLink120(row,links){
  if(!row||row.browserFileHandle||row.autosaveOnly82)return;
  const bindings=links.get(row.id)||[];
  const link=row.nativeFileId?row:bindings.find(value=>value.nativeFileId);
  if(!link||bindings.some(value=>value.browserFileHandle||value.autosaveOnly82||
    value.nativeFileId!==link.nativeFileId))return;
  return link;
}

''' + anchor)
    edit('const links=new Map(locations.filter(v=>v.archiveId).map(v=>[v.archiveId,v]));',
         'const links=linkedBindings120(locations);')
    edit('const link=row.nativeFileId?row:links.get(row.id);', 'const link=consistentLink120(row,links);')
    edit('const all=bindings.getAll(), keys=bindings.getAllKeys();',
         '''const all=bindings.getAll(), keys=bindings.getAllKeys();
    let activeLinks;
    all.onsuccess=()=>{activeLinks=linkedBindings120(all.result)};''')
    edit('const link=latest?.nativeFileId?latest:all.result.find(v=>v.archiveId===row.id);',
         'const link=consistentLink120(latest,activeLinks);')
    edit('if(!change109(first,group))continue;', 'if(first?.id!==id||!change109(first,group))continue;')
    edit('if(fresh?.id!==id||fresh.locationState!==first.locationState||scope!==toolkitDocumentVersionScope())continue;\n      toolkitRememberNativeLink(fresh);',
         '''if(fresh?.id!==id||scope!==toolkitDocumentVersionScope())continue;
      toolkitRememberNativeLink(fresh);
      if(fresh.locationState!==first.locationState||fresh.exists!==first.exists){
        document.dispatchEvent(new Event("kulinna:archive-changed"));
        continue;
      }''')
    return header, bundle
