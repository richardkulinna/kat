// Project attachments are independent of the global Documents catalogue and its trash.
const toolkitProjectFiles = (() => {
  const database = "kulinna-toolkit-project-files";
  const archiveType = "application/vnd.kulinna.project";
  const archiveMagic = new TextEncoder().encode("KPROJECT\x00\x01");
  const headerSize = archiveMagic.length + 4;
  const maxManifestSize = 1024 * 1024;
  const maxArchiveEntries = 4096;
  const eventName = "toolkit-project-files-change";
  const nativeHost = window.chrome?.webview;
  let connection;
  let nativeProjectLinks = false;

  function announce(projectId) {
    document.dispatchEvent(new CustomEvent(eventName, {detail: {projectId}}));
  }

  const updates = typeof BroadcastChannel === "function" ? new BroadcastChannel(eventName) : null;
  updates?.addEventListener("message", event => {
    if (validId(event.data?.projectId)) announce(event.data.projectId);
  });
  nativeHost?.addEventListener("message", event => {
    const data = event.data;
    if (data?.type !== "kulinna.features") return;
    nativeProjectLinks = data.projectFileLinks === true;
    document.dispatchEvent(new Event("toolkit-project-files-capabilities"));
  });

  function changed(projectId) {
    announce(projectId);
    updates?.postMessage({projectId});
  }

  function validId(id) {
    return typeof id === "string" && id.length > 0 && id.length <= 160 && !/[\p{Cc}]/u.test(id);
  }

  function requireId(id) {
    if (!validId(id)) throw new Error("Die Projektablage hat keine gültige Kennung.");
    return id;
  }

  function scopedProject(projectId) {
    return [toolkitDocumentVersionScope(), requireId(projectId)];
  }

  function openDatabase() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open(database, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("records", {keyPath: ["scope", "projectId", "id"]})
          .createIndex("project", ["scope", "projectId"]);
        db.createObjectStore("contents");
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Die Projektablage ist in einem weiteren Fenster geöffnet."));
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          connection = null;
        };
        resolve(db);
      };
    }).catch(error => {
      connection = null;
      throw error;
    });
    return connection;
  }

  async function transaction(mode, operation) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["records", "contents"], mode);
      let result;
      let failure;
      const setResult = value => { result = value; };
      const abort = error => {
        failure = error;
        tx.abort();
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Die Änderung der Projektablage wurde abgebrochen."));
      try {
        operation(tx.objectStore("records"), tx.objectStore("contents"), setResult, abort);
      } catch (error) { abort(error); }
    });
  }

  function nameOf(name) {
    const cleaned = typeof name === "string" && name.replace(/[<>:"/\\|?*\p{Cc}]/gu, "-").trim();
    return cleaned && !/^\.+$/u.test(cleaned) ? Array.from(cleaned).slice(0, 255).join("") : "Datei";
  }

  function metadataOf(file) {
    return {name: nameOf(file.name), type: file.type || "", size: file.size,
      modified: Number.isSafeInteger(file.lastModified) && file.lastModified >= 0 ? file.lastModified : Date.now()};
  }

  function publicRecord(record) {
    const {id, projectId, name, kind, size, type, modified, path, nativeId} = record;
    return {id, projectId, name, kind, size, type, modified, ...(path && {path}), native: Boolean(nativeId)};
  }

  function blobRecord(kind, metadata) {
    return {id: crypto.randomUUID(), binding: crypto.randomUUID(), kind, ...metadata};
  }

  function getRecords(projectId, withContents = false) {
    const project = scopedProject(projectId);
    return transaction("readonly", (records, contents, finish) => {
      const request = records.index("project").getAll(project);
      request.onsuccess = () => {
        const entries = request.result;
        finish(entries);
        if (!withContents) return;
        for (const entry of entries) {
          if (entry.kind !== "copy") continue;
          const payload = contents.get([...project, entry.id]);
          payload.onsuccess = () => { entry.blob = payload.result; };
        }
      };
    });
  }

  function getRecord(projectId, id, withContents = false) {
    const key = [...scopedProject(projectId), requireId(id)];
    return transaction("readonly", (records, contents, finish) => {
      const lookup = records.get(key);
      lookup.onsuccess = () => {
        const entry = lookup.result;
        finish(entry);
        if (!withContents || entry?.kind !== "copy") return;
        const payload = contents.get(key);
        payload.onsuccess = () => { entry.blob = payload.result; };
      };
    });
  }

  async function add(projectId, entries) {
    if (!entries.length) return [];
    const [scope] = scopedProject(projectId);
    await transaction("readwrite", (records, contents, finish, abort) => {
      const count = records.index("project").count([scope, projectId]);
      count.onsuccess = () => {
        if (count.result + entries.length > maxArchiveEntries) {
          abort(new Error("Die Projektablage kann höchstens 4.096 Dateien enthalten."));
          return;
        }
        for (const {blob, ...record} of entries) {
          records.add({...record, scope, projectId});
          if (blob) contents.add(blob, [scope, projectId, record.id]);
        }
      };
    });
    changed(projectId);
    return entries.map(record => publicRecord({...record, projectId}));
  }

  function browserPicker() {
    return window.top === window && typeof window.showOpenFilePicker === "function";
  }

  function canLink() {
    return nativeProjectLinks || browserPicker();
  }

  function hasNative(record) {
    return nativeProjectLinks && record?.kind === "link" && Boolean(record.native || record.nativeId);
  }

  function fromNative(entry) {
    if (!entry?.id || !entry.filename) throw new Error("Die ausgewählte Datei konnte nicht verbunden werden.");
    return {name: nameOf(entry.filename), type: "", size: entry.size ?? null, modified: entry.modified ?? Date.now(),
      nativeId: entry.id, path: entry.path};
  }

  async function choose(multiple) {
    try {
      if (nativeProjectLinks) {
        const {items} = await qU("project-pick", {destination: multiple ? "multiple" : "single"});
        return (items ?? []).map(fromNative);
      }
      if (!browserPicker()) throw new Error("Dieser Browser unterstützt keine dauerhaften Dateiverknüpfungen. Lege eine Kopie ab.");
      const handles = await window.showOpenFilePicker({id: "kulinna-project-files", multiple});
      return await Promise.all(handles.map(async handle => ({...metadataOf(await handle.getFile()), handle})));
    } catch (error) {
      if (error.name === "AbortError") return [];
      throw error;
    }
  }

  function discardNative(records) {
    if (!nativeProjectLinks) return;
    for (const {nativeId} of records) {
      if (nativeId) qU("project-unlink", {fileId: nativeId}).catch(() => {});
    }
  }

  async function list(projectId) {
    return (await getRecords(projectId)).map(publicRecord);
  }

  async function snapshot(file) {
    // Chromium can persist the path behind a picked File without copying its bytes.
    return new Response(file.stream(), {headers: {"Content-Type": file.type}}).blob();
  }

  async function addCopies(projectId, files) {
    requireId(projectId);
    const selection = Array.from(files);
    if (!selection.every(file => file instanceof File)) throw new TypeError("Wähle Dateien für die Projektablage aus.");
    const entries = [];
    for (const file of selection) entries.push(blobRecord("copy", {...metadataOf(file), blob: await snapshot(file)}));
    return add(projectId, entries);
  }

  async function pickLinks(projectId) {
    requireId(projectId);
    const selections = await choose(true);
    try { return await add(projectId, selections.map(source => blobRecord("link", source))); }
    catch (error) {
      discardNative(selections);
      throw error;
    }
  }

  async function relink(projectId, id) {
    const key = [...scopedProject(projectId), requireId(id)];
    // Start the picker in the original click so browser activation remains valid.
    const [original, [selected]] = await Promise.all([getRecord(projectId, id), choose(false)]);
    if (!selected) return null;
    let replaced;
    try {
      await transaction("readwrite", (records, contents, finish, abort) => {
        const request = records.get(key);
        request.onsuccess = () => {
          const current = request.result;
          if (current?.kind !== "link") {
            abort(new Error("Der Projekteintrag wurde inzwischen entfernt."));
            return;
          }
          if (current.binding !== original?.binding) {
            abort(new Error("Die Projektquelle wurde inzwischen von einem anderen Fenster geändert."));
            return;
          }
          const {scope, projectId, id, kind} = current;
          replaced = current;
          records.put({scope, projectId, id, kind, binding: crypto.randomUUID(), ...selected});
        };
      });
    } catch (error) {
      discardNative([selected]);
      throw error;
    }
    discardNative([replaced]);
    changed(projectId);
    return publicRecord({...selected, projectId, id, kind: "link"});
  }

  async function status(projectId, id) {
    const record = await getRecord(projectId, id, true);
    if (!record) return "missing";
    if (record.kind === "copy") return record.blob instanceof Blob ? "available" : "missing";
    try {
      if (record.nativeId) {
        if (!hasNative(record)) return "unsupported";
        const {items} = await qU("project-locate", {fileId: record.nativeId});
        return items?.[0]?.exists ? "available" : "missing";
      }
      if (!record.handle) return "missing";
      if (record.handle.queryPermission && await record.handle.queryPermission({mode: "read"}) !== "granted") return "permission";
      await record.handle.getFile();
      return "available";
    } catch (error) { return ["NotAllowedError", "SecurityError"].includes(error.name) ? "permission" : "missing"; }
  }

  async function read(projectId, id) {
    const record = await getRecord(projectId, id, true);
    if (record?.kind === "copy" && record.blob instanceof Blob)
      return new File([record.blob], record.name, {type: record.type, lastModified: record.modified});
    if (hasNative(record)) {
      const {objects} = await qU("project-open", {fileId: record.nativeId});
      if (objects?.[0]?.getFile) return objects[0].getFile();
    }
    if (record?.handle) {
      try {
        if (record.handle.queryPermission && await record.handle.queryPermission({mode: "read"}) !== "granted" &&
            (!record.handle.requestPermission || await record.handle.requestPermission({mode: "read"}) !== "granted"))
          throw new DOMException("Dateizugriff verweigert", "NotAllowedError");
        return await record.handle.getFile();
      } catch (error) {
        if (error.name === "NotAllowedError" || error.name === "SecurityError")
          throw new Error("Erlaube den Dateizugriff oder wähle die Datei über „Neu verknüpfen“ erneut aus.");
        if (error.name !== "NotFoundError") throw error;
      }
    }
    throw new Error("Die Datei ist lokal nicht erreichbar. Verknüpfe die Quelle erneut.");
  }

  async function open(projectId, id) {
    const file = await read(projectId, id);
    if (gy()) await xhe(file, file.name, "file");
    else Jf(file, file.name);
    return file;
  }

  async function reveal(projectId, id) {
    const record = await getRecord(projectId, id);
    if (!hasNative(record)) throw new Error("Diese Datei kann nur mit der Windows-App im Explorer angezeigt werden.");
    await qU("project-reveal", {fileId: record.nativeId});
  }

  async function remove(projectId, id) {
    const key = [...scopedProject(projectId), requireId(id)];
    const removed = await transaction("readwrite", (records, contents, finish) => {
      const request = records.get(key);
      request.onsuccess = () => {
        if (!request.result) return;
        records.delete(key);
        contents.delete(key);
        finish(request.result);
      };
    });
    if (!removed) return false;
    discardNative([removed]);
    changed(projectId);
    return true;
  }

  async function removeProject(projectId) {
    const project = scopedProject(projectId);
    const removed = await transaction("readwrite", (records, contents, finish) => {
      const request = records.index("project").getAll(project);
      request.onsuccess = () => {
        for (const record of request.result) {
          const key = [...project, record.id];
          records.delete(key);
          contents.delete(key);
        }
        finish(request.result);
      };
    });
    if (removed.length) {
      discardNative(removed);
      changed(projectId);
    }
  }

  async function exportProject(projectId, metadata = {}, {documents = []} = {}) {
    const records = await getRecords(projectId, true);
    if (records.length + documents.length > maxArchiveEntries)
      throw new Error("Ein Projektpaket kann höchstens 4.096 Dateien enthalten.");
    const payload = [];
    for (const record of records) {
      if (record.kind !== "copy") continue;
      if (!(record.blob instanceof Blob) || record.blob.size !== record.size)
        throw new Error(`Die Projektkopie „${record.name}“ fehlt. Prüfe die Projektablage vor dem Export.`);
      payload.push(record.blob);
    }
    for (const file of documents) {
      if (!(file instanceof File)) throw new TypeError("Eine bearbeitbare Projektdatei fehlt.");
      payload.push(file);
    }
    // External links carry only a file description; no handles, PC paths or source contents leave the device.
    const manifest = {projectId, metadata, records: records.map(({id, name, kind, size, type, modified}) =>
      ({id, name, kind, size, type, modified})), documents: documents.map(metadataOf)};
    const bytes = new TextEncoder().encode(JSON.stringify(manifest));
    if (bytes.length > maxManifestSize) throw new Error("Das Projektverzeichnis ist für ein einzelnes Paket zu groß.");
    const header = new Uint8Array(headerSize);
    header.set(archiveMagic);
    new DataView(header.buffer).setUint32(archiveMagic.length, bytes.length);
    const title = nameOf(metadata?.name ?? "Projekt");
    return new File([header, bytes, ...payload], `${title}.kproject`, {type: archiveType});
  }

  async function parseProject(file) {
    const invalid = () => new Error("Das Projektpaket ist beschädigt oder verwendet ein unbekanntes Format.");
    if (!(file instanceof Blob) || file.size < headerSize) throw invalid();
    const header = new Uint8Array(await file.slice(0, headerSize).arrayBuffer());
    if (!archiveMagic.every((byte, index) => byte === header[index])) throw invalid();
    const length = new DataView(header.buffer).getUint32(archiveMagic.length);
    const end = headerSize + length;
    if (!length || length > maxManifestSize || end > file.size) throw invalid();
    let directory;
    try { directory = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(await file.slice(headerSize, end).arrayBuffer())); }
    catch { throw invalid(); }
    if (!validId(directory?.projectId) || !Array.isArray(directory.records) || !Array.isArray(directory.documents) ||
        directory.records.length + directory.documents.length > maxArchiveEntries) throw invalid();
    let offset = end;
    const ids = new Set();

    function entryMetadata(entry, keepBytes) {
      const validSize = Number.isSafeInteger(entry?.size) && entry.size >= 0 || !keepBytes && entry?.size === null;
      if (typeof entry?.name !== "string" || typeof entry.type !== "string" || entry.type.length > 100 ||
          !Number.isSafeInteger(entry.modified) || entry.modified < 0 || !validSize) throw invalid();
      const meta = {name: nameOf(entry.name), type: entry.type, modified: entry.modified, size: entry.size};
      if (!keepBytes) return meta;
      const end = offset + meta.size;
      if (!Number.isSafeInteger(end) || end > file.size) throw invalid();
      meta.blob = file.slice(offset, end, meta.type);
      offset = end;
      return meta;
    }

    const records = directory.records.map(entry => {
      if (!validId(entry?.id) || ids.has(entry.id) || !["copy", "link"].includes(entry.kind)) throw invalid();
      ids.add(entry.id);
      return {id: entry.id, kind: entry.kind, binding: crypto.randomUUID(), ...entryMetadata(entry, entry.kind === "copy")};
    });
    const documents = directory.documents.map(entry => {
      const {name, type, modified, blob} = entryMetadata(entry, true);
      return new File([blob], name, {type, lastModified: modified});
    });
    if (offset !== file.size) throw invalid();
    const metadata = directory.metadata && typeof directory.metadata === "object" && !Array.isArray(directory.metadata)
      ? directory.metadata : {};
    return {projectId: directory.projectId, metadata, records, documents};
  }

  async function inspectProject(file) {
    const {projectId, metadata, documents} = await parseProject(file);
    return {projectId, metadata, documents};
  }

  async function importProject(file, {projectId} = {}) {
    await parseProject(file);
    // A package can come from an ordinary file picker too. Snapshot the input once
    // before retaining slices so project copies are independent of that package.
    const content = await parseProject(await snapshot(file));
    const target = projectId ?? content.projectId;
    const records = await add(target, content.records);
    return {projectId: target, records, metadata: content.metadata, documents: content.documents};
  }

  return {list, addCopies, pickLinks, canLink, status, relink, open, read, canReveal: hasNative, reveal, remove,
    removeProject, exportProject, inspectProject, importProject};
})();
