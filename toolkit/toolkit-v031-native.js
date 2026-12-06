const toolkitNativeLocationChecks = new Map();

function toolkitLoadNativeFileId(record) {
  const key = SNe(record.workspace, record.id);
  if (yhe.has(key)) return;
  if (!toolkitNativeLocationChecks.has(key)) {
    const check = Br("fileLocations", key).then(saved => {
      if (saved?.nativeFileId && !yhe.has(key)) yhe.set(key, saved);
    }).catch(() => toolkitNativeLocationChecks.delete(key));
    toolkitNativeLocationChecks.set(key, check);
    check.then(() => {
      if (yhe.has(key)) document.dispatchEvent(new Event("kulinna:documents"));
    });
  }
  return toolkitNativeLocationChecks.get(key);
}

function toolkitPublishNativeFileIds(records) {
  return records.map(record => {
    toolkitLoadNativeFileId(record);
    const location = yhe.get(SNe(record.workspace, record.id));
    if (!location?.nativeFileId) return record;
    return {...record, nativeFileId: location.nativeFileId, path: location.path, filename: location.filename || record.filename};
  });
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
