function toolkitTrashedDocumentKeys(entries) {
  return new Set(entries
    .map(entry => entry.record)
    .filter(record => record?.workspace && record.documentId)
    .map(record => toolkitDocumentKey(record.workspace, record.documentId)));
}

function toolkitDocumentInTrash(record, keys) {
  const identity = record.documentId ?? record.originalId ?? record.id;
  return keys.has(toolkitDocumentKey(record.workspace, identity));
}

function toolkitTabDocumentRenameValue(record, title) {
  const {extension} = toolkitDocumentNameParts(toolkitHomeName(record));
  const filename = toolkitRenameFilename(title, extension);
  return record.workspace === "text" ? filename : toolkitDocumentNameParts(filename).name;
}

function toolkitRenderCodeName(input, session) {
  const suffix = document.getElementById("toolkit-code-filename-extension");
  const parts = session ? toolkitDocumentNameParts(yK(session)) : {name:"", extension:""};
  input.value = parts.name;
  input.setAttribute("aria-label", parts.extension ? "Dateiname ohne Endung" : "Dateiname");
  suffix.textContent = parts.extension;
  suffix.hidden = !parts.extension;
}
