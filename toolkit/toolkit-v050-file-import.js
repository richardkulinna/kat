const toolkitReferenceFileLimit = 80 * 1024 * 1024;
const toolkitReferenceFileHashes = new WeakMap();

function toolkitReferenceFileIdentities(...lists) {
  const identities = new Map();
  for (const list of lists) {
    for (const item of Array.isArray(list) ? list : []) {
      if (!/^[a-f0-9]{64}$/u.test(item?.sha256) || !Number.isSafeInteger(item.size) ||
          item.size < 1 || item.size > toolkitReferenceFileLimit) continue;
      const key = item.sha256 + ":" + item.size;
      if (!identities.has(key)) identities.set(key, {sha256:item.sha256, size:item.size});
      if (identities.size === 24) return [...identities.values()];
    }
  }
  return [...identities.values()];
}

function toolkitReferenceFileHash(file) {
  if (!(file instanceof Blob) || !file.size || file.size > toolkitReferenceFileLimit || !crypto.subtle) return null;
  let digest = toolkitReferenceFileHashes.get(file);
  if (!digest) {
    digest = file.arrayBuffer().then(bytes => crypto.subtle.digest("SHA-256", bytes)).then(hash => ({
      sha256:Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join(""),
      size:file.size,
    }));
    toolkitReferenceFileHashes.set(file, digest);
  }
  return digest;
}

function toolkitReferenceFileMatches(identities, key) {
  return key && Array.isArray(identities) && identities.some(item => item.sha256 === key.sha256 && item.size === key.size);
}

async function toolkitReferenceSourceForFile(file, key) {
  if (!key) return null;
  await Ll();
  const matches = [];
  for (const source of fa()) {
    if (toolkitReferenceFileMatches(source.fileIdentities, key)) {
      matches.push(source);
    } else if (source.attachment && !source.fileIdentities?.length) {
      // Existing libraries did not record fingerprints. Compare their PDF copy without using its filename.
      const attachment = await M2(source.id);
      if (attachment?.size !== file.size) continue;
      const stored = await toolkitReferenceFileHash(attachment);
      if (stored?.sha256 === key.sha256) matches.push(source);
    }
  }
  if (matches.length < 2) return matches[0] ?? null;
  const choice = await Kt("Datei zuordnen", [{name:"id", label:"Quelle",
    value:matches.some(item => item.id === vi) ? vi : matches[0].id,
    options:matches.map(item => ({label:Cat(item.csl) || hi(item), value:item.id})),
  }], "Quelle öffnen");
  return choice ? matches.find(item => item.id === choice.id) : false;
}

async function toolkitReferenceReuseFile(existing, file, key, pdf) {
  if (existing === false) return {added:0, restored:0, ignored:1};
  const source = _n(existing.id);
  if (!source) return null;
  let attachment = source.attachment;
  let blob;
  if (pdf && (!attachment || !await M2(source.id))) {
    attachment = (await vtn(file)).attachment;
    blob = file;
  }
  const fileIdentities = toolkitReferenceFileIdentities([key], source.fileIdentities);
  if (blob || !toolkitReferenceFileMatches(source.fileIdentities, key))
    await dl({...source, attachment, fileIdentities}, blob);
  return {added:0, restored:Number(!!blob), ignored:0, matched:1, first:source.id};
}

async function toolkitReferencePackage(source, attachment, includeAttachment) {
  const identity = await toolkitReferenceFileHash(attachment);
  const item = {...source, fileIdentities:toolkitReferenceFileIdentities([identity], source.fileIdentities)};
  return {item, ...(includeAttachment && attachment instanceof Blob && {pdf:await wkt(attachment)})};
}

async function toolkitReferenceSaveAssociation() {
  const source = _n(vi);
  if (!source?.attachment) return;
  const attachment = await M2(source.id);
  if (!attachment) throw new Error("Die verknüpfte Datei wurde nicht gefunden.");
  const item = await toolkitReferencePackage(source, attachment, false);
  if (!item.item.fileIdentities.length) throw new Error("Für diese Datei konnte keine Zuordnung vorbereitet werden.");
  Jf(new Blob([JSON.stringify({format:"kulinna-references", version:1, sources:[item]}, null, 2)],
    {type:"application/json"}), P8(hi(source), "kref"));
  Pr("Zuordnung gespeichert. Die .kref-Datei kann zusammen mit dem Original weitergegeben werden.");
}

function toolkitImportTarget(event, drop) {
  const target = event?.target instanceof Element ? event.target : document.activeElement;
  const workspace = Boolean(drop) && target?.closest(".workspace-switch [data-workspace]")?.dataset.workspace;
  return {target, drop:!!drop, workspace:workspace || Q0?.area || document.body.dataset.activeWorkspace,
    ...(drop && {clientX:event.clientX, clientY:event.clientY})};
}

function toolkitImportAllowed({target}) {
  return !document.querySelector("dialog:modal") && !target?.closest("#toolkit-preferences, #toolkit-home-credits");
}

function toolkitDocumentsImportFiles(files) {
  const input = document.getElementById("home-import-file");
  const transfer = new DataTransfer();
  files.forEach(file => transfer.items.add(file));
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", {bubbles:true}));
}

async function toolkitInsertFilesAsMedia(files, context, acceptsCodeImages) {
  const {workspace, target, drop} = context;
  if (Q0?.area || document.body.dataset.activeWorkspace !== workspace) return false;
  const assets = async () => {
    const decoded = [];
    for (const file of files) decoded.push(await pl(file));
    return decoded;
  };
  if (workspace === "writer" && De?.editor?.isEditable) {
    const editor = De.editor;
    const frame = drop && target?.closest(".writer-document img[data-image-placeholder]");
    if (frame && editor.view.dom.contains(frame)) {
      const node = editor.state.doc.nodeAt(editor.view.posAtDOM(frame, 0));
      if (node?.attrs.placeholder) { await cat(De, node, files[0]); return true; }
    }
    const position = drop && target?.closest(".writer-document") && editor.view.posAtCoords({left:context.clientX, top:context.clientY});
    if (position) editor.commands.setTextSelection(position.pos);
    await lat(files, De);
    return true;
  }
  if (workspace === "slides" && ze && zi) {
    const frame = drop && target?.closest("#slides-stage") && Sqe({target});
    if (frame) await Cqe(frame, files[0]);
    else if (files.length === 1) await Ffe(files[0]);
    else {
      const stage = Pfe(), height = mr(), citationStyle = ze.citationStyle;
      await Hfe(await assets(), stage, height, citationStyle);
    }
    return true;
  }
  if (workspace === "data" && ve) { await Bk(assets); return true; }
  if (workspace === "design" && Re) {
    const document = Re;
    const position = drop && target?.closest("#design-viewport") && rL(context);
    if (position) for (const file of files) await aY(await pl(file), document, null, position);
    else await Yst(await assets(), document);
    return true;
  }
  if (workspace === "motion" && Ue) {
    const entry = Ue;
    const position = drop && target?.closest("#motion-viewport") && wA(context);
    if (position) for (const file of files) await dL(await pl(file), entry, null, position);
    else await Olt(await assets(), entry);
    return true;
  }
  if (workspace === "pdf" && Be && Di()) {
    const frame = drop && target?.closest("#pdf-viewer [data-placeholder=true]");
    const mark = frame && Di().marks.find(item => item.id === frame.dataset.markId && item.placeholder);
    await Wk(mark ? () => pl(files[0]) : assets, mark || null,
      drop && target?.closest("#pdf-viewer .pdf-sheet-frame") ? qC(context) : null);
    return true;
  }
  if (workspace === "text" && acceptsCodeImages()) {
    const locate = drop && target?.closest("#editor") && zn.posAtCoords({x:context.clientX, y:context.clientY});
    await bK(assets, typeof locate === "number" ? locate : null);
    return true;
  }
  return false;
}

function toolkitUseExistingFileDrop(context, files, acceptsCodeImages) {
  const {workspace,target} = context;
  if (!target || !files.every(G9e) || Q0?.area ||
      workspace !== document.body.dataset.activeWorkspace) return false;
  // Preserve editor-specific frame replacement and drop positioning.
  const surfaces = {
    writer:".writer-document img[data-image-placeholder]",
    design:"#design-viewport",
    motion:"#motion-viewport",
    pdf:"#pdf-viewer [data-placeholder=true]",
  };
  if (surfaces[workspace] && target.closest(surfaces[workspace])) return true;
  if (workspace === "slides" || workspace === "data") {
    const selector = workspace === "slides" ? "#slides-stage .slide-object" : "#data-scroll [data-media-cell]";
    return !!target.closest(selector)?.querySelector(".kit-image-placeholder");
  }
  return workspace === "text" && files.length === 1 && acceptsCodeImages() && !!target.closest("#editor");
}

function K9e({openFile,status,acceptsCodeImages}) {
  let queue = Promise.resolve();
  function use(files, context) {
    queue = queue.then(async () => {
      const {workspace} = context;
      if (workspace === "home") {
        if (document.body.dataset.activeWorkspace !== "home") us("home", {focus:false});
        toolkitDocumentsImportFiles(files);
        return;
      }
      if (workspace === "references" && document.body.dataset.activeWorkspace === "references") {
        await lA(files);
        return;
      }
      const media = files.filter(G9e);
      const issues = [];
      let addedMedia = false;
      if (media.length) {
        try { addedMedia = await toolkitInsertFilesAsMedia(media, context, acceptsCodeImages); }
        catch (error) { addedMedia = true; issues.push(error.message); }
      }
      for (const file of files) {
        if (addedMedia && media.includes(file)) continue;
        try {
          const area = workspace === "references" ? workspace : p2(file.name);
          if (!area) throw new Error(G9e(file) ? "Öffne zum Einfügen eines Bildes zuerst ein Dokument." : "Dieses Dateiformat wird nicht unterstützt.");
          if (toolkitIsolationArea() && toolkitIsolationArea() !== area)
            throw new Error("Dieses Format öffnest du in der zugehörigen Toolkit-App.");
          await openFile(area,file);
        } catch (issue) { issues.push(file.name + " · " + issue.message); }
      }
      if (issues.length) status(issues.join(" · "));
    }).catch(error => status(error.message));
  }
  window.addEventListener("dragover", event => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    if (event.target instanceof HTMLInputElement && event.target.type === "file") return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, true);
  window.addEventListener("drop", event => {
    const transfer = event.dataTransfer;
    if (!transfer?.types.includes("Files")) return;
    if (event.target instanceof HTMLInputElement && event.target.type === "file") return;
    event.preventDefault();
    const context = toolkitImportTarget(event,true);
    if (!toolkitImportAllowed(context)) return;
    const files = [...transfer.files];
    if (!files.length || toolkitUseExistingFileDrop(context, files, acceptsCodeImages)) return;
    event.stopPropagation();
    document.querySelectorAll(".home-library-drop,.refs-drop-active,.data-drop-target").forEach(element =>
      element.classList.remove("home-library-drop","refs-drop-active","data-drop-target"));
    document.querySelectorAll("[data-image-drop]").forEach(element => delete element.dataset.imageDrop);
    use(files,context);
  }, true);
  window.addEventListener("paste", event => {
    const context = toolkitImportTarget(event);
    const files = [...event.clipboardData?.files ?? []];
    if (!files.length || event.clipboardData.types.includes(A7e) || !toolkitImportAllowed(context)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    use(files,context);
  }, true);
  window.chrome?.webview?.addEventListener("message", async ({data,additionalObjects}) => {
    if (data?.type !== "kulinna.clipboard-files" || !additionalObjects?.length) return;
    const context = toolkitImportTarget();
    if (!toolkitImportAllowed(context)) return;
    const loaded = await Promise.allSettled(Array.from(additionalObjects, handle => handle.getFile()));
    const files = loaded.flatMap(result => result.status === "fulfilled" && result.value instanceof File ? [result.value] : []);
    if (files.length) use(files,context);
    else if (additionalObjects.length) status("Die kopierten Dateien sind nicht erreichbar.");
  });
}
