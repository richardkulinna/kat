// The local library remains the recovery source. A disk mirror belongs only to
// this explicit opt-in, never to a user-provided original or another window.
const toolkitDiskAutosave = (() => {
  const preference = "toolkit-autosave-folder-v1";
  let native = false, picked;
  const byId = id => document.getElementById(id);
  const describe = text => { byId("kt-save-path").textContent = text; };
  const supported = () => typeof window.showDirectoryPicker === "function";
  async function load() {
    if (native) {
      const result = await qU("autosave-folder");
      describe(result.items[0].path);
    } else {
      picked = await Br("decks", preference);
      describe(picked ? picked.name : supported() ? "Beim ersten Einschalten einen Ordner wählen." :
        "Dieser Browser unterstützt keine Ordnerfreigabe. Die Sicherung bleibt in der lokalen App-Ablage.");
    }
    byId("kt-save-choose").hidden = !native && !supported();
    byId("kt-save-reset").hidden = !native && !picked;
  }
  async function choose(reset = false) {
    if (native) {
      const result = await qU(reset ? "autosave-reset" : "autosave-choose");
      if (result.state === "cancelled") return false;
      describe(result.items[0].path);
    } else {
      const folder = reset ? undefined : await window.showDirectoryPicker({id:"kulinna-autosave",mode:"readwrite"});
      await dr([{table:"decks",key:preference,value:folder}]);
      picked = folder;
      await load();
    }
    return true;
  }
  function report(error) {
    if (error?.name !== "AbortError") e4("Der Ordner konnte nicht verwendet werden. " + error.message);
  }
  window.chrome?.webview?.addEventListener("message", ({data}) => {
    if (data?.type === "kulinna.features" && data.diskAutosave === true) {
      native = true;
      if (byId("toolkit-pref-panel-files")?.hidden === false) void load().catch(report);
    }
  });
  const install = () => {
    byId("kt-save-choose").onclick = () => choose().catch(report);
    byId("kt-save-reset").onclick = () => choose(true).catch(report);
    const panel = byId("toolkit-pref-panel-files");
    const show = () => { if (!panel.hidden) void load().catch(report); };
    new MutationObserver(show).observe(panel,{attributes:true,attributeFilter:["hidden"]});
    show();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",install,{once:true});
  else queueMicrotask(install);

  async function destination() {
    if (native) return {native:true};
    if (!supported()) return {};
    picked = await Br("decks", preference);
    if (!picked) await choose();
    if (!picked || await picked.requestPermission({mode:"readwrite"}) !== "granted")
      throw new Error("Gib den Ordner unter Einstellungen → Dokumente zum Schreiben frei.");
    return {folder:picked};
  }
  function filename(file, snapshot) {
    const parts = toolkitDocumentNameParts(file.name || snapshot.title);
    const suffix = /^\.[\w-]{1,14}$/u.test(parts.extension) ? parts.extension.slice(1) : "txt";
    const title = Array.from(parts.name.trim() || "Unbenannt").slice(0,48).join("");
    return P8(title + " – " + crypto.randomUUID().slice(0,12),suffix);
  }
  async function create(dest, name) {
    if (dest.native) {
      const result = await qU("autosave-create",{filename:name});
      const handle = result.objects?.[0];
      if (!handle?.createWritable) throw new Error("Kein Dateizugriff. Wähle einen anderen Ordner.");
      dest.label = result.items[0].path;
      return handle;
    }
    try {
      await dest.folder.getFileHandle(name);
      throw new Error("Dateiname schon vergeben. Aktiviere die Sicherung erneut.");
    } catch (error) {
      if (error.name !== "NotFoundError") throw error;
    }
    dest.label = dest.folder.name + "/" + name;
    return dest.folder.getFileHandle(name,{create:true});
  }
  async function write(dest, snapshot, archiveFile) {
    if (!dest?.native && !dest?.folder) return;
    const file = archiveFile || await toolkitDocumentVersionFile(snapshot);
    if (!file) throw new Error("Dieses Dokument kann noch nicht als Datei gesichert werden.");
    const conflict = () => new Error("Die Datei „" + dest.label + "“ wurde außerhalb des Toolkits geändert. Sie bleibt unangetastet. Schalte die Sicherung für eine neue Kopie wieder ein.");
    const hash = await toolkitDocumentVersionHash(file);
    if (!dest.handle) dest.handle = await create(dest,filename(file,snapshot));
    const handle = dest.handle;
    async function verify() {
      const current = await handle.getFile();
      if (dest.hash === undefined ? current.size !== 0 :
          current.lastModified !== dest.modified || await toolkitDocumentVersionHash(current) !== dest.hash) throw conflict();
      return current;
    }
    const before = await verify();
    if (hash === dest.hash) return;
    const stream = await handle.createWritable({mode:"exclusive"});
    try {
      await stream.write(file);
      if ((await verify()).lastModified !== before.lastModified) throw conflict();
      await stream.close();
    } catch (error) {
      await stream.abort().catch(()=>{});
      throw error;
    }
    const saved = await handle.getFile();
    if (saved.size !== file.size || await toolkitDocumentVersionHash(saved) !== hash) throw conflict();
    dest.hash = hash;
    dest.modified = saved.lastModified;
  }
  return {destination,write};
})();
