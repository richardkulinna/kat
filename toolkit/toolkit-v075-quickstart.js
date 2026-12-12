;(() => {
  const panel = document.getElementById("kt-check75");
  const run = panel.querySelector("#kt-check75-run");
  const download = panel.querySelector("#kt-check75-download");
  const status = panel.querySelector("[role=status]");
  const results = panel.querySelector("dl");

  function failure(error) {
    if (error?.name === "QuotaExceededError") return "full";
    if (["SecurityError", "NotAllowedError"].includes(error?.name)) return "blocked";
    return "failed";
  }

  function settingsTest(key) {
    let wrote = false;
    try {
      if (localStorage.getItem(key) !== null) return "failed";
      localStorage.setItem(key, "test");
      wrote = true;
      const matches = localStorage.getItem(key) === "test";
      localStorage.removeItem(key);
      wrote = false;
      return matches && localStorage.getItem(key) === null ? "ok" : "failed";
    } catch (error) {
      if (wrote) try { localStorage.removeItem(key); } catch {}
      return failure(error);
    }
  }

  // Commit before reading, so the second transaction tests persisted bytes.
  function transaction(db, operation) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction("decks", "readwrite");
      tx.onabort = () => reject(tx.error);
      const request = operation(tx.objectStore("decks"));
      tx.oncomplete = () => resolve(request.result);
    });
  }

  async function restoreTest(db, key, report) {
    const text = "Toolkit • Prüfung";
    let stored = false;
    try {
      await transaction(db, store => store.add({workspace:"text", data:{text,filename:"test.txt"}}, key));
      stored = true;
      const snapshot = await transaction(db, store => {
        const read = store.get(key);
        store.delete(key);
        return read;
      });
      stored = false;
      report.database = snapshot?.data?.text === text ? "ok" : "failed";
      if (report.database === "ok") {
        const file = await toolkitDocumentVersionFile(snapshot);
        report.restore = await file?.text() === text ? "ok" : "failed";
      }
    } catch (error) {
      if (report.database === "ok") report.restore = failure(error);
      else report.database = failure(error);
      if (stored) await transaction(db, store => store.delete(key)).catch(() => {});
    }
  }

  // Check only metadata and keys. No user snapshot is read or opened.
  function historyTest(db) {
    return new Promise((resolve,reject) => {
      const prefix = toolkitDocumentVersionIndex(toolkitDocumentVersionScope());
      const cutoff = Date.now() - toolkitDocumentVersions.settings().retention * toolkitDocumentVersionDay;
      const tx = db.transaction("decks");
      const store = tx.objectStore("decks");
      const entries = store.openCursor(IDBKeyRange.bound(prefix,prefix+"\uffff"));
      let result = "empty";
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      entries.onsuccess = () => {
        const cursor = entries.result;
        if (!cursor) return;
        const entry = cursor.value;
        if (!Number.isFinite(entry?.created) || typeof entry.documentKey !== "string" ||
            typeof entry.id !== "string" || toolkitDocumentVersionIndex(entry.documentKey,entry.id) !== cursor.key) {
          result = "incomplete";
          return;
        }
        if (entry.created < cutoff) return cursor.continue();
        const key = store.getKey(toolkitDocumentVersionHistory(entry.documentKey,entry.id));
        key.onsuccess = () => {
          if (key.result === undefined) result = "incomplete";
          else { result = "present"; cursor.continue(); }
        };
      };
    });
  }

  run.addEventListener("click", async () => {
    run.disabled = true;
    download.hidden = results.hidden = results.nextElementSibling.hidden = true;
    status.textContent = "Lokalen Speicher prüfen …";
    const pending = {
      environment: go ? "desktop" : "browser",
      settings:"untested", database:"untested", restore:"untested",
      history:"unknown", quota:"unknown", persistence:"unknown"
    };
    let quotaLabel = "Keine Schätzung verfügbar.";
    const key = "kt-check75:" + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));
    pending.settings = settingsTest(key);
    let timer;
    try {
      await Promise.race([new Promise(resolve => { timer = setTimeout(resolve, 8000); }), Promise.allSettled([
        (async () => {
          let db;
          try { db = await Kv(); }
          catch (error) { pending.database = failure(error); return; }
          await Promise.all([restoreTest(db,key,pending),historyTest(db).then(value => pending.history = value)]);
        })(),
        (async () => {
          const {usage,quota} = await navigator.storage.estimate();
          if (Number.isFinite(usage) && Number.isFinite(quota) && quota > 0) {
            pending.quota = usage >= quota * .95 ? "low" : "available";
            quotaLabel = "Ca. " + Math.min(100, Math.round(100*usage/quota)) + " % des Speicherbudgets belegt. Das ist keine Messung des freien Platzes auf der Festplatte.";
          }
        })(),
        (async () => { pending.persistence = await navigator.storage.persisted() ? "granted" : "unprotected"; })()
      ])]);
      const report = {...pending};
      const messages = {
        ok:"Schreiben, Lesen und Entfernen erfolgreich.", blocked:"Zugriff gesperrt.",
        full:"Speichergrenze erreicht.", failed:"Prüfung fehlgeschlagen.", untested:"Nicht geprüft.",
        unknown:"Keine Angabe verfügbar.", present:"Einträge und zugehörige Speicherschlüssel vorhanden. Inhalte ungeprüft.",
        incomplete:"Ein Eintrag ist unvollständig. Sichere wichtige Dokumente zusätzlich als Datei.",
        empty:"Keine Version innerhalb der Aufbewahrungsfrist gefunden.",
        granted:"Schutz vor automatischer Speicherbereinigung gewährt.",
        unprotected:"Kein Schutz vor automatischer Speicherbereinigung."
      };
      const ok = ["settings","database","restore"].every(k => report[k] === "ok");
      status.textContent = !ok ? "Speichern nicht bestätigt. Sichere offene Dokumente als eigene Dateien." :
        report.quota === "low" ? "Test erfolgreich. Das Speicherbudget ist fast aufgebraucht." :
        report.history === "incomplete" ? "Test erfolgreich. Im Versionsverlauf fehlt ein Eintrag." :
        "Test erfolgreich. Das ersetzt keine externe Sicherung.";
      results.replaceChildren();
      for (const [label,detail] of [
        ["Geprüfter Ort", go ? "Lokales Profil der Windows-App. Andere Ordner und Sicherungen bleiben ungeprüft." : "Dieses Browserprofil für diese Website. Das Löschen der Websitedaten kann Versionen entfernen."],
        ["Einstellungen", messages[report.settings]],
        ["Datenbank", messages[report.database]],
        ["Wiederherstellung", report.restore === "ok" ? "Testtext als Datei wiederhergestellt und verglichen." : messages[report.restore]],
        ["Versionsverlauf", messages[report.history]],
        ["Belegung", quotaLabel], ["Speicherschutz",messages[report.persistence]]
      ]) {
        const term = document.createElement("dt"), value = document.createElement("dd");
        term.textContent = label;
        value.textContent = detail;
        results.append(term,value);
      }
      download.onclick = () => Jf(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}),"toolkit-diagnose.json");
      download.hidden = results.hidden = results.nextElementSibling.hidden = false;
    } finally { clearTimeout(timer); run.disabled = false; }
  });
})();
