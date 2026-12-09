const toolkitNativeLocationChecks = new Map();
let toolkitSavedDocumentRefresh = 0;

function toolkitRefreshSavedDocumentNames() {
  if (toolkitSavedDocumentRefresh) return;
  toolkitSavedDocumentRefresh = requestAnimationFrame(() => {
    toolkitSavedDocumentRefresh = 0;
    document.dispatchEvent(new Event("kulinna:documents"));
  });
}

function toolkitLoadNativeFileId(record) {
  const key = SNe(record.workspace, record.id);
  if (yhe.has(key)) return;
  if (!toolkitNativeLocationChecks.has(key)) {
    const check = Br("fileLocations", key).then(saved => {
      if ((saved?.nativeFileId || saved?.savedDocument || saved?.browserFileHandle) && !yhe.has(key)) {
        yhe.set(key, saved);
        toolkitRefreshSavedDocumentNames();
      }
    }).catch(() => toolkitNativeLocationChecks.delete(key));
    toolkitNativeLocationChecks.set(key, check);
  }
  return toolkitNativeLocationChecks.get(key);
}

function toolkitHasNewLibraryTitle(location, recordTitle, savedTitle) {
  return Boolean(!location.nativeFileId && !location.browserFileHandle && location.editorTitle &&
    recordTitle !== location.editorTitle && recordTitle !== savedTitle);
}

function toolkitSavedDocumentRecord(record) {
  toolkitLoadNativeFileId(record);
  const location = yhe.get(SNe(record.workspace, record.id));
  if (!location?.nativeFileId && !location?.browserFileHandle && !location?.savedDocument) return record;
  const current = location.nativeFileId && toolkitTrackedNativeFiles.get(location.nativeFileId)?.value;
  const filename = current?.filename ?? location.filename ?? location.browserFileHandle?.name;
  if (!filename) return record;
  const title = record.workspace === "text" ? filename : toolkitDocumentNameParts(filename).name;
  if (toolkitHasNewLibraryTitle(location, record.title, title)) return record;
  return {...record, title, filename, nativeFileId:location.nativeFileId, path:current?.path ?? location.path};
}

function toolkitSavedFileLocation(entry) {
  return {savedDocument:true, filename:entry.filename, nativeFileId:entry.nativeFileId, path:entry.path,
    destination:entry.destination, archiveId:entry.archiveId, editorTitle:entry.editorTitle,
    ...(entry.browserFileHandle ? {browserFileHandle:entry.browserFileHandle} : {})};
}

async function toolkitBindSavedArchive(workspace, id, archive) {
  if (!id || !archive?.id || !archive.filename || archive.template) return;
  const key = SNe(workspace,id);
  const current = archive.nativeFileId && toolkitTrackedNativeFiles.get(archive.nativeFileId)?.value;
  const editorTitle = Ls[workspace]?.documents().find(record=>record.id===id)?.title;
  const location = toolkitSavedFileLocation({...archive, archiveId:archive.id, editorTitle,
    filename:current?.filename ?? archive.filename, path:current?.path ?? archive.path});
  yhe.set(key,location);
  toolkitRefreshSavedDocumentNames();
  await dr([{table:"fileLocations",key,value:location}]);
}

function toolkitSuggestedSaveFilename(title, format) {
  const {name, extension} = toolkitDocumentNameParts(String(title ?? "").trim());
  return P8(extension.toLowerCase() === "." + format ? name : title, format);
}

function toolkitRequestBrowserSaveHandle(choice, formats) {
  if (choice.destination !== "browser-file" || !Object.hasOwn(formats,choice.format)) return choice;
  const suggestion = toolkitSuggestedSaveFilename(choice.title, choice.format);
  let picker;
  try {
    picker = window.showSaveFilePicker({id:"kulinna-save-documents", suggestedName:suggestion,
      types:[{description:formats[choice.format].label, accept:{"application/octet-stream":["." + choice.format]}}]});
  } catch (error) { return {...choice, pickerError:error}; }
  return picker.then(handle => ({...choice, handle}), error => error.name === "AbortError" ? null : {...choice, pickerError:error});
}

async function toolkitWriteBrowserSave(handle, blob, filename) {
  if (!handle?.name || whe(handle.name) !== whe(filename)) throw new Error("Der Dateiname muss die ausgewählte Endung behalten.");
  const stream = await handle.createWritable();
  try {
    await stream.write(blob);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {});
    throw error;
  }
  const file = await handle.getFile().catch(() => null);
  return {filename:file?.name ?? handle.name, modified:file?.lastModified ?? Date.now()};
}

function installToolkitNativeFiles() {
  if (!go) return;
  kL.then(() => Promise.all(ure(Ls).map(toolkitLoadNativeFileId))).finally(() => {
    document.dispatchEvent(new Event("kulinna:documents"));
    bE({type: "kulinna.file-bindings-ready"});
  }).catch(() => {});
  const fieldset = document.getElementById("toolkit-native-file-types");
  const extensions = document.getElementById("toolkit-native-file-extension");
  const help = document.getElementById("toolkit-native-file-type-help");
  const options = toolkitFileTypes.flatMap(format => [format.extension, ...format.aliases].map(extension => [extension, format.label]));
  for (const [extension, label] of options.sort(([left], [right]) => left.localeCompare(right, "de"))) {
    extensions.add(new Option("." + extension + " · " + label, extension));
  }
  extensions.value = "md";
  const showExtension = () => { help.textContent = "Öffne in Windows den Eintrag ." + extensions.value + " und wähle dort Kulinna Toolkit."; };
  extensions.addEventListener("change", showExtension);
  showExtension();
  document.getElementById("toolkit-native-default-apps").addEventListener("click", () => {
    bE({type: "kulinna.default-apps", extension: extensions.value});
  });
  fieldset.hidden = false;

  const editorPickers = new Map([
    ["writer-open-file", "writer"], ["slides-open-file", "slides"], ["data-source", "data"],
    ["design-file-input", "design"], ["motion-open-file", "motion"], ["file-input", "text"],
    ["pdf-file-input", "pdf"], ["invoice-open-file", "invoice"],
  ]);
  document.addEventListener("click", event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== "file") return;
    const area = input.id === "overview-file" ? document.body.dataset.overview : editorPickers.get(input.id);
    if (!area || ![...editorPickers.values()].includes(area)) return;
    event.preventDefault();
    const supported = input.accept || document.getElementById(Pet[area])?.accept || "";
    const extensions = supported.split(",").map(item => item.trim().toLowerCase()).filter(item => item.startsWith("."));
    bE({type: "kulinna.pick-file", workspace: area, extensions, multiple: input.multiple});
  }, true);
}
