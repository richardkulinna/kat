const toolkitFileLookup = new Map(toolkitFileTypes.flatMap(format => {
  const descriptor = Object.freeze(format);
  return [format.extension, ...format.aliases].map(extension => [extension, descriptor]);
}));

function toolkitFileFormat(nameOrFile) {
  const name = typeof nameOrFile === "string" ? nameOrFile : nameOrFile?.name;
  if (!name) return null;
  const filename = name.split(/[\\/]/u).at(-1).toLowerCase();
  const suffix = filename.includes(".") ? filename.slice(filename.lastIndexOf(".") + 1) : filename;
  return toolkitFileLookup.get(suffix) ?? null;
}

function toolkitFileIcon(nameOrFile) {
  return toolkitFileFormat(nameOrFile)?.icon ?? null;
}

function toolkitFileBadge(nameOrFile) {
  const format = toolkitFileFormat(nameOrFile);
  if (!format) return null;
  const badge = document.createElement("img");
  badge.className = "toolkit-file-badge";
  badge.dataset.fileExtension = format.extension;
  badge.alt = "";
  badge.draggable = false;
  badge.decoding = "async";
  badge.width = badge.height = 24;
  badge.src = format.icon;
  return badge;
}

function toolkitInstallFileOpenAliases() {
  for (const [extension, format] of toolkitFileLookup) {
    if (format.opens && !Object.hasOwn(yF, extension)) yF[extension] = format.workspace;
  }
}

let toolkitOpenStandardFile;
