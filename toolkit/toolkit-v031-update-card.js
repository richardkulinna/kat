// Legacy hosts send the same save-session request for an update and a normal exit.
// Share only the lifetime of the explicit update request across existing suite windows.
function toolkitUpdateMarkerKey() {
  return "kulinna.toolkit.pending-update." + document.querySelector('meta[name="kulinna-version"]').content +
    "." + (toolkitIsolationArea() || "suite");
}
let toolkitNativeUpdateRequest;
function toolkitNativeUpdatePending() {
  if (!go) return false;
  if (toolkitNativeUpdateRequest) return true;
  try {
    const marker = JSON.parse(localStorage.getItem(toolkitUpdateMarkerKey()));
    const age = Date.now() - marker?.start;
    return !!marker?.id && marker.start >= performance.timeOrigin && age >= 0 && age < 180000;
  } catch { return false; }
}

function gct() {
  const saveAndUpdate = "Alles speichern und aktualisieren";
  const site = "https://tools.kulinna.art/toolkit/";
  const hosted = !go && location.origin === new URL(site).origin;
  const updatesPage = site + "updates/";
  const notices = {
    "manual-available": ["Windows-Setup herunterladen", "Diese Version benötigt ein Windows-Setup."],
    "browser-available": hosted ? [saveAndUpdate, "Das Toolkit speichert deine Dokumente und lädt die neue Browser-Version."]
      : ["Browser-Version öffnen", "Die neue Version öffnet auf tools.kulinna.art."],
    available: [saveAndUpdate, "Änderungen werden für den Neustart lokal gesichert. Originaldateien bleiben unverändert."],
    host: ["Windows-Setup herunterladen", "Diese Version benötigt ein Windows-Setup."],
    "setup-available": ["Windows-Setup herunterladen", "Das Windows-Setup steht zum Download bereit."],
    "setup-saved": ["Im Explorer anzeigen", "Speichere deine Arbeit, bevor du das Setup startest."],
    staged: [saveAndUpdate, "Das Update ist geladen. Das Toolkit speichert deine Dokumente und startet neu."],
  };
  const settings = document.getElementById("desktop-update-settings");
  const banner = document.getElementById("desktop-update-banner");
  const heading = document.getElementById("toolkit-update-title");
  const close = document.getElementById("desktop-update-later");
  const checkButton = settings.querySelector("[data-update-check]");
  const setupButton = settings.querySelector("[data-update-setup]");
  const settingsStatus = settings.querySelector("[data-update-status]");
  const bannerStatus = banner.querySelector("[data-update-status]");
  const actions = [banner.querySelector("[data-update-install]"), settings.querySelector("[data-update-install]")];
  // Keep the actual update action and its native handshake in one place.
  const settingsHeader = document.querySelector("#toolkit-preferences .toolkit-settings-header");
  const feedback = document.createElement("small");
  feedback.id = "toolkit-update-feedback";
  feedback.setAttribute("role", "status");
  feedback.hidden = true;
  settingsHeader.append(actions[1], feedback);
  const progress = [banner.querySelector("[data-update-progress]"), settings.querySelector("[data-update-progress]")];
  const installed = document.querySelector('meta[name="kulinna-version"]').content.trim();
  const checkInterval = 60 * 60 * 1000;
  const prefix = `kulinna.toolkit.update.${go ? "windows" : "browser"}.${installed}`;
  const key = name => prefix + "." + name;
  const read = name => { try { return localStorage.getItem(key(name)); } catch { return null; } };
  const write = (name, value) => { try { localStorage.setItem(key(name),value); } catch {} };
  const validVersion = value => typeof value === "string" && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/u.test(value);
  function newer(version) {
    if (!validVersion(version) || !validVersion(installed)) return false;
    const base = installed.split(".").map(Number);
    for (const [index, part] of version.split(".").map(Number).entries()) {
      if (part !== base[index]) return part > base[index];
    }
    return false;
  }
  function savedResult() {
    try {
      const value = JSON.parse(read("result"));
      if (!value || value.state === "current" || value.state === "restart") return value;
      return newer(value.version) && Object.hasOwn(notices,value.state) ? value : null;
    } catch { return null; }
  }

  const platform = go ? "Windows-Version" : "Browser-Version";
  document.getElementById("desktop-version").textContent = platform + " " + installed;
  const versionLabel = document.getElementById("toolkit-web-version");
  versionLabel.textContent = installed;
  versionLabel.title = platform + " " + installed;
  versionLabel.hidden = false;
  settings.hidden = false;

  if (go) toolkitInstallStartupPreference();

  const cachedRelease = savedResult();
  // Cache is a hint. Never re-advertise an old download after a failed refresh.
  // A staged package remains usable even with no connection.
  const verifyCachedRelease = !!cachedRelease && !["current","staged"].includes(cachedRelease.state);
  let release = verifyCachedRelease ? null : cachedRelease;
  let busy = false;
  let saving = false;
  let canRestart = false;
  let canCloseForUpdate = null;
  let noticeText = "";
  let downloadError = "";
  let attemptedAt = 0;
  let automaticTimer;
  const trigger = document.createElement("button");
  trigger.id = "kt-update";
  trigger.type = "button";
  trigger.hidden = true;
  trigger.setAttribute("aria-controls", banner.id);
  trigger.setAttribute("aria-expanded", "false");
  trigger.innerHTML = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m-5 5 5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><span>Update</span>';
  const alternate = document.createElement("button");
  alternate.type = "button";
  alternate.id = "kt-update-setup";
  alternate.textContent = "Windows-Setup herunterladen";
  alternate.addEventListener("click", openSetup);
  function mountUpdateMenu() {
    const footer = document.querySelector("#at-rail footer");
    if (!footer || toolkitIsWebsitePreview()) return;
    footer.before(trigger);
    banner.popover = "auto";
    banner.setAttribute("aria-labelledby", heading.id);
    document.body.append(banner);
    banner.append(alternate);
    trigger.popoverTargetElement = banner;
    banner.addEventListener("toggle", () => {
      const open = banner.matches(":popover-open");
      trigger.setAttribute("aria-expanded", String(open));
      if (open && !busy) actions[0].focus({preventScroll:true});
    });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",mountUpdateMenu,{once:true});
  else queueMicrotask(mountUpdateMenu);
  function render() {
    const state = release?.state;
    const waitingForWindows = go && state === "available" && canCloseForUpdate === null;
    const offer = !waitingForWindows && newer(release?.version) && Object.hasOwn(notices, state) ? notices[state] : null;
    const needsNewUpdater = state === "available" && go && !canCloseForUpdate;
    if (offer) {
      const title = state === "staged" ? "Update vorbereitet" : "Update verfügbar";
      heading.textContent = title + " · " + release.version;
      const description = needsNewUpdater ? "Installiere das aktuelle Windows-Setup für den neuen Update-Ablauf." :
        state === "staged" && !canRestart
          ? "Öffne das Toolkit nach dem Speichern erneut, um das Update zu übernehmen." : offer[1];
      bannerStatus.textContent = downloadError || (busy && noticeText) || description;
      trigger.title = heading.textContent;
      trigger.setAttribute("aria-label", heading.textContent);
      banner.hidden = false;
    } else {
      if (banner.popover && banner.matches(":popover-open")) banner.hidePopover();
      banner.hidden = true;
      heading.textContent = bannerStatus.textContent = "";
      trigger.removeAttribute("aria-label");
      trigger.removeAttribute("title");
    }
    trigger.hidden = !offer;
    trigger.classList.toggle("kt-update-error", !!downloadError);
    checkButton.disabled = busy;
    const confirmedAt = Number(read("confirmed"));
    const checked = confirmedAt > 0 && confirmedAt < 8.64e15 ?
      "Zuletzt geprüft " + new Intl.DateTimeFormat("de", {dateStyle:"short", timeStyle:"short"}).format(confirmedAt) + "." : "";
    const status = offer ? "Version " + release.version + " ist verfügbar." :
      state === "restart" ? "Version " + release.version + " ist installiert. Starte das Toolkit neu." :
      state === "current" ? "Version " + installed + " ist aktuell." : "";
    settingsStatus.textContent = [downloadError || noticeText || status, checked].filter(Boolean).join(" ");
    const requiresSetup = needsNewUpdater || ["manual-available", "host", "setup-available", "setup-saved"].includes(state);
    alternate.hidden = requiresSetup;
    alternate.disabled = busy;
    setupButton.hidden = !go;
    setupButton.disabled = busy;
    for (const [index, button] of actions.entries()) {
      button.hidden = !offer?.[0] || index === 1 && requiresSetup;
      button.disabled = busy;
      button.setAttribute("aria-busy", String(saving));
      if (offer?.[0]) button.lastChild.textContent = needsNewUpdater ? "Windows-Setup herunterladen" :
        state === "staged" && !canRestart ? "Alles speichern und Toolkit schließen" : offer[0];
    }
    feedback.textContent = downloadError || (saving ? noticeText : "");
    feedback.hidden = !feedback.textContent || actions[1].hidden;
    for (const bar of progress) bar.hidden = !saving;
  }

  function nativeUpdate(action) {
    return new Promise((resolve, reject) => {
      const bridge = window.chrome.webview;
      const requestId = crypto.randomUUID();
      const preparing = action === "save-update" || action === "activate";
      if (preparing) {
        toolkitNativeUpdateRequest = requestId;
        try { localStorage.setItem(toolkitUpdateMarkerKey(), JSON.stringify({id:requestId, start:Date.now()})); } catch {}
      }
      const timeout = setTimeout(() => finish(null, "Windows hat auf die Update-Abfrage nicht geantwortet."),
        ["activate", "save-update"].includes(action) ? 180000 : 105000);
      function finish(result, error) {
        clearTimeout(timeout);
        if (preparing && toolkitNativeUpdateRequest === requestId) {
          toolkitNativeUpdateRequest = undefined;
          try {
            const markerKey = toolkitUpdateMarkerKey();
            if (JSON.parse(localStorage.getItem(markerKey))?.id === requestId) localStorage.removeItem(markerKey);
          } catch {}
        }
        bridge.removeEventListener("message", receive);
        if (error) reject(new Error(error));
        else resolve(result);
      }
      function receive({data}) {
        if (data?.type === "kulinna.update" && data.requestId === requestId) finish(data);
      }
      bridge.addEventListener("message", receive);
      try { bridge.postMessage({type:"kulinna.update",action,requestId,version:release?.version}); }
      catch { finish(null, "Die Verbindung zur Windows-Anwendung wurde unterbrochen."); }
    });
  }

  async function browserUpdate() {
    const response = await fetch(site + "updates/browser.json", {cache:"no-store", credentials:"omit", signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error("Der Update-Dienst war nicht erreichbar.");
    const {version} = await response.json();
    if (!validVersion(version)) throw new Error("Der Update-Dienst hat eine ungültige Versionsnummer geliefert.");
    return {state:newer(version) ? "browser-available" : "current", version};
  }

  async function request(action, manual) {
    if (document.documentElement.hasAttribute("data-toolkit-website-preview")) return;
    if (busy) return;
    const stagedOffline = action === "save-update" && release?.state === "staged";
    if (!navigator.onLine && !stagedOffline && !["activate", "show-setup"].includes(action)) {
      if (manual) { noticeText = "Du bist offline. Prüfe erneut, sobald du verbunden bist."; render(); }
      return;
    }
    busy = true;
    saving = ["activate", "save-update"].includes(action);
    if (manual) downloadError = "";
    if (action === "check") {
      attemptedAt = Date.now();
      write("attempted", String(attemptedAt));
      scheduleAutomatic();
    }
    if (manual) noticeText = action === "check" ? "Suche nach Updates …" :
      saving ? "Dokumente werden gespeichert …" : "Update wird vorbereitet …";
    render();
    let restarting = false;
    try {
      const result = await (go ? nativeUpdate(action) : browserUpdate());
      if (result.message && (action !== "check" || result.state === "error")) throw new Error(result.message);
      // An older native executable may report its bundled version after a UI delta.
      // Compare the offered target with the HTML that actually booted.
      if (action === "check" && validVersion(result.version) && !newer(result.version) &&
          Object.hasOwn(notices, result.state)) result.state = "current";
      if (go && validVersion(result.current) && newer(result.current)) {
        // The native host already runs a newer release. Retire the obsolete
        // offer in all windows, including when a previous check was cached.
        result.state = "restart";
        result.version = result.current;
      }
      if (saving && result.state === "activating") {
        restarting = true;
        noticeText = "Toolkit wird für das Update geschlossen …";
        return true;
      }
      if (result.state !== "current" && result.state !== "restart" && (!validVersion(result.version) || !Object.hasOwn(notices, result.state))) {
        throw new Error(result.message || "Die Update-Abfrage konnte nicht abgeschlossen werden.");
      }
      release = {state:result.state, version:result.version || installed};
      if (release.state !== "available") downloadError = "";
      write("confirmed", String(Date.now()));
      write("result", JSON.stringify(release));
      noticeText = manual && release.state === "current" ? "Du verwendest die aktuelle Version." : "";
      return true;
    } catch (error) {
      if (saving) downloadError = error.message || "Das Update konnte nicht abgeschlossen werden.";
      if (manual) noticeText = error.message || "Die Update-Abfrage konnte nicht abgeschlossen werden.";
      return false;
    } finally { busy = restarting; saving = restarting; render(); if (!restarting) scheduleAutomatic(); }
  }

  function remainingTime() {
    const lastAttempt = Math.max(attemptedAt, Number(read("attempted")) || 0);
    const elapsed = Date.now() - lastAttempt;
    return elapsed < 0 ? 0 : Math.max(0, checkInterval - elapsed);
  }

  function scheduleAutomatic() {
    clearTimeout(automaticTimer);
    const remaining = remainingTime();
    if (navigator.onLine && (!busy || remaining)) automaticTimer = window.setTimeout(automatic, Math.max(1000, remaining));
  }

  async function automatic() {
    const due = () => !remainingTime();
    try {
      if (busy || !navigator.onLine || !due()) return;
      if (!navigator.locks) return await request("check", false);
      try {
        await navigator.locks.request(key("check"), {ifAvailable:true}, lock => {
          if (lock && due()) return request("check", false);
        });
      } catch { if (due()) await request("check", false); }
    } finally { scheduleAutomatic(); }
  }

  function openSetup() {
    const version = newer(release?.version) ? release.version : installed;
    if (!validVersion(version)) return;
    const link = document.createElement("a");
    link.href = updatesPage + `v${version}/Kulinna-Toolkit-${version}-Setup-win-x64.exe`;
    link.download = "Kulinna Toolkit Setup.exe";
    link.target = "_blank";
    link.rel = "noopener";
    link.click();
  }

  async function activate() {
    const state = release?.state;
    if (busy || !newer(release?.version)) return;
    if (state === "browser-available") {
      if (!hosted) return void window.open(site + "studio/", "_blank", "noopener");
      busy = true;
      saving = true;
      downloadError = "";
      noticeText = "Dokumente werden gespeichert …";
      render();
      try { await toolkitSaveBrowserWindowsForUpdate(); }
      catch (error) {
        busy = false;
        saving = false;
        downloadError = error.message;
        render();
      }
      return;
    }
    if (["manual-available", "host", "setup-available"].includes(state)) return openSetup();
    if (state === "setup-saved") return request("show-setup", true);
    if (state === "available" || state === "staged" && canCloseForUpdate) {
      return canCloseForUpdate ? request("save-update", true) : openSetup();
    }
    if (state !== "staged") return;
    if (canRestart) return request("activate", true);
    if (toolkitIsolationArea()) {
      noticeText = "Schließe diese App und öffne sie erneut, um das Update zu übernehmen.";
      downloadError = noticeText;
      render();
      return;
    }
    if (await Kt("Toolkit schließen?", [{
      message: "Das Toolkit speichert deine Dokumente. Öffne es anschließend erneut, um das Update zu übernehmen.",
    }], "Speichern und schließen")) bE({type: "kulinna.quit-suite"});
  }

  close.addEventListener("click", () => {
    if (banner.popover) banner.hidePopover();
    else banner.hidden = true;
    trigger.focus({preventScroll:true});
  });
  checkButton.addEventListener("click", () => request("check", true));
  setupButton.addEventListener("click", openSetup);
  for (const button of actions) button.addEventListener("click", activate);
  if (go) window.chrome.webview.addEventListener("message", ({data}) => {
    if (data?.type === "kulinna.features") {
      canRestart = data.restartForUpdate === true;
      canCloseForUpdate = data.closedUpdate === true;
      if (typeof data.updateFailure === "string" && data.updateFailure.trim()) {
        downloadError = "Update fehlgeschlagen. " + data.updateFailure;
        e4(downloadError);
      }
      render();
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === key("result")) { release = savedResult();
      if (!busy) { noticeText = ""; downloadError = ""; }
      render(); }

    if (event.key === key("attempted")) scheduleAutomatic();
  });
  window.addEventListener("online", () => automatic());
  window.addEventListener("offline", scheduleAutomatic);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) automatic(); });
  render();
  queueMicrotask(async () => {
    if (verifyCachedRelease) await request("check", false);
    else await automatic();
  });
}

let toolkitBrowserUpdateLease;

function toolkitBrowserUpdateReloadKey() { return "kulinna.toolkit.browser-update-reload"; }

function toolkitHasBrowserUpdateReload() {
  if (location.origin !== "https://tools.kulinna.art") return false;
  try { return sessionStorage.getItem(toolkitBrowserUpdateReloadKey()) === "1"; }
  catch { return false; }
}

function toolkitConsumeBrowserUpdateReload() {
  if (!toolkitHasBrowserUpdateReload()) return false;
  try { sessionStorage.removeItem(toolkitBrowserUpdateReloadKey()); } catch {}
  return true;
}

function toolkitNavigateToUpdatedBrowser(instance) {
  const studio = "https://tools.kulinna.art/toolkit/studio/";
  // Only release the unload guard after every participating window committed.
  Cwe = false;
  Swe = false;
  try { sessionStorage.setItem(toolkitBrowserUpdateReloadKey(), "1"); } catch {}
  const hash = new URLSearchParams(location.hash.slice(1));
  if (instance) {
    hash.set("fenster", instance);
    hash.delete("neu");
    hash.delete("boot");
    window.name = "kulinna-document-" + instance;
  }
  const destination = studio + (hash.size ? "#" + hash : "");
  if (location.href.split("#")[0] === studio) {
    if (location.href !== destination) history.replaceState(null, "", destination);
    location.reload();
  } else location.replace(destination);
}

async function toolkitSaveBrowserUpdateSlot(lease) {
  // Two independently opened tabs can share the same old session key.
  // Keep the copied window from writing to that key again during reload.
  lease.sessionActive = Swe;
  Swe = false;
  await TG.catch(() => {});
  const slot = toolkitIsolationSlot(lease.instance);
  const records = [];
  if (lease.referenceDraft) records.push({
    table:"decks", key:"references.pending-form:" + slot, value:lease.referenceDraft,
  });
  const rows = [];
  for (const [workspace, app] of Object.entries(wh)) {
    for (const record of app.documents()) {
      const {id:originalId, title, dirty, pending, active} = record;
      const id = Aet(slot, workspace, originalId);
      const snapshot = await jG(workspace, originalId);
      records.push({table:"decks", key:id, value:snapshot});
      if (!dirty) records.push({table:"decks", key:Ef + "clean:" + id, value:snapshot});
      rows.push({id, workspace, originalId, order:snapshot.order, title, dirty, pending, active, updated:snapshot.updated});
    }
  }
  records.push({table:"decks", key:bwe(slot), value:{slot, workspace:Awe(), rows}});
  await dr(records);
  lease.copies = records.map(({table, key}) => ({table, key}));
}

function toolkitReleaseBrowserUpdate(lease) {
  if (toolkitBrowserUpdateLease !== lease) return;
  clearTimeout(lease.timer);
  if (lease.copies) void dr(lease.copies).catch(() => {});
  if (lease.sessionActive !== undefined) Swe = lease.sessionActive;
  toolkitReleaseSuiteExit();
  toolkitBrowserUpdateLease = undefined;
}

function toolkitHandleBrowserUpdateMessage(message) {
  if (go || message?.type !== "kulinna.browser-update") return false;
  const {requestId, target, owner, action} = message;
  if (target !== nb || typeof requestId !== "string" || !Q8) return true;
  const lease = toolkitBrowserUpdateLease;
  if (action === "saved" && lease?.requestId === requestId) {
    lease.pending?.get(owner)?.(message.ok === true);
    return true;
  }
  if (action === "prepare") {
    const reply = ok => Q8.postMessage({
      type:"kulinna.browser-update", action:"saved", owner:nb, target:owner, requestId, ok,
    });
    if (lease || location.origin !== "https://tools.kulinna.art") {
      reply(false);
      return true;
    }
    const instance = message.slot === vh ? crypto.randomUUID() : null;
    const incoming = {owner, requestId, instance, saving:true, ready:false};
    toolkitBrowserUpdateLease = incoming;
    incoming.timer = setTimeout(() => {
      incoming.cancelled = true;
      if (!incoming.saving) toolkitReleaseBrowserUpdate(incoming);
    }, 75000);
    const checkpoint = instance ? () => toolkitSaveBrowserUpdateSlot(incoming) : undefined;
    void toolkitSaveWindowForSuiteExit(checkpoint).then(ok => { incoming.ready = ok; }, () => {}).finally(() => {
      incoming.saving = false;
      if (!incoming.ready || incoming.cancelled) toolkitReleaseBrowserUpdate(incoming);
      reply(incoming.ready && !incoming.cancelled);
    });
    return true;
  }
  if (lease?.owner === owner && lease.requestId === requestId) {
    if (action === "reload" && lease.ready && !lease.cancelled) {
      clearTimeout(lease.timer);
      toolkitNavigateToUpdatedBrowser(lease.instance);
    } else if (action === "release") {
      lease.cancelled = true;
      if (!lease.saving) toolkitReleaseBrowserUpdate(lease);
    }
  }
  return true;
}

async function toolkitSaveBrowserWindowsForUpdate() {
  if (toolkitBrowserUpdateLease) throw new Error("Ein anderes Fenster bereitet bereits das Update vor.");
  const peers = Q8 ? [...UF.keys()] : [];
  const lease = {requestId:crypto.randomUUID(), pending:new Map()};
  toolkitBrowserUpdateLease = lease;
  const send = (target, action) => Q8.postMessage({
    type:"kulinna.browser-update", owner:nb, target, action, slot:vh, requestId:lease.requestId,
  });
  let reload = false;
  try {
    if (!await toolkitSaveWindowForSuiteExit()) throw new Error("Schließe offene Dialoge und speichere ausstehende Änderungen.");
    const results = peers.map(owner => new Promise(resolve => {
      lease.pending.set(owner, resolve);
      send(owner, "prepare");
    }));
    lease.timer = setTimeout(() => lease.pending.forEach(finish => finish(false)), 45000);
    if (!(await Promise.all(results)).every(Boolean)) throw new Error("Speichern in einem anderen Fenster fehlgeschlagen.");
    // Rewrite the initiating window's slot after any previous write to a shared key.
    ket = "";
    await hk();
    for (const owner of peers) send(owner, "reload");
    toolkitNavigateToUpdatedBrowser();
    reload = true;
  } finally {
    clearTimeout(lease.timer);
    if (!reload) {
      for (const owner of peers) send(owner, "release");
      toolkitReleaseBrowserUpdate(lease);
    }
  }
}
