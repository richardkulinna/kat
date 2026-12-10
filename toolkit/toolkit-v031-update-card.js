function gct() {
  const notices = {
    "manual-available": ["Windows-Setup öffnen", "Speichere deine Arbeit vor der Installation."],
    "browser-available": ["Browser-Version öffnen", "Die neue Version öffnet in einem eigenen Tab."],
    available: ["Update herunterladen", "Das Toolkit lädt das Update und übernimmt es beim nächsten Start."],
    host: ["Windows-Setup öffnen", "Für diese Version ist ein neues Windows-Setup verfügbar."],
    "setup-available": ["Windows-Setup herunterladen", "Das Windows-Setup steht zum Download bereit."],
    "setup-saved": ["Im Explorer anzeigen", "Speichere deine Arbeit, bevor du das Setup startest."],
    staged: [null, "Starte das Toolkit nach dem Speichern neu, um das Update anzuwenden."],
  };
  const settings = document.getElementById("desktop-update-settings");
  const banner = document.getElementById("desktop-update-banner");
  const heading = document.getElementById("toolkit-update-title");
  const close = document.getElementById("desktop-update-later");
  const backgroundSettings = document.getElementById("toolkit-auto-update-setting");
  const backgroundToggle = document.getElementById("toolkit-auto-update");
  const backgroundKey = "kulinna.toolkit.background-updates";
  const checkButton = settings.querySelector("[data-update-check]");
  const settingsStatus = settings.querySelector("[data-update-status]");
  const bannerStatus = banner.querySelector("[data-update-status]");
  const actions = [banner.querySelector("[data-update-install]"), settings.querySelector("[data-update-install]")];
  const installed = document.querySelector('meta[name="kulinna-version"]').content.trim();
  const checkInterval = 60 * 60 * 1000;
  const site = "https://tools.kulinna.art/toolkit/";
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
    try { return JSON.parse(read("result")); } catch { return null; }
  }

  const platform = go ? "Windows-Version" : "Browser-Version";
  document.getElementById("desktop-version").textContent = platform + " " + installed;
  const versionLabel = document.getElementById("toolkit-web-version");
  versionLabel.textContent = installed;
  versionLabel.title = platform + " " + installed;
  versionLabel.hidden = false;
  settings.hidden = false;

  function backgroundEnabled() {
    try { return localStorage.getItem(backgroundKey) !== "off"; }
    catch { return true; }
  }

  backgroundSettings.hidden = !go;
  backgroundToggle.checked = backgroundEnabled();
  backgroundToggle.addEventListener("change", () => {
    try { localStorage.setItem(backgroundKey, backgroundToggle.checked ? "on" : "off"); } catch {}
    if (backgroundToggle.checked && release?.state === "available") void request("install", true);
  });
  if (go) toolkitInstallStartupPreference();

  const cachedRelease = savedResult();
  const verifyCachedSetup = go && navigator.onLine &&
    ["manual-available", "host"].includes(cachedRelease?.state);
  let release = verifyCachedSetup ? null : cachedRelease;
  let busy = false;
  let noticeText = "";
  let downloadError = "";
  let attemptedAt = 0;
  let automaticTimer;
  let dismissed = read("dismissed");
  const dismissalKey = () => release?.version + ":" + release?.state;
  function render() {
    const state = release?.state;
    const offer = newer(release?.version) && Object.hasOwn(notices, state) ? notices[state] : null;
    if (offer) {
      const title = state === "staged" ? "Update vorbereitet" : "Update verfügbar";
      heading.textContent = title + " · " + release.version;
      bannerStatus.textContent = downloadError || offer[1];
      banner.hidden = dismissalKey() === dismissed || state !== "staged" && release.version === dismissed;
    } else banner.hidden = true;
    checkButton.disabled = busy;
    const confirmedAt = Number(read("confirmed"));
    const checked = confirmedAt > 0 && confirmedAt < 8.64e15 ?
      "Zuletzt geprüft " + new Intl.DateTimeFormat("de", {dateStyle:"short", timeStyle:"short"}).format(confirmedAt) + "." : "";
    const status = noticeText || (offer ? "Version " + release.version + " ist verfügbar." : "");
    settingsStatus.textContent = [noticeText || downloadError || status, checked].filter(Boolean).join(" ");
    for (const button of actions) {
      button.hidden = !offer?.[0];
      button.disabled = busy;
      if (offer?.[0]) button.lastChild.textContent = offer[0];
    }
  }

  function nativeUpdate(action) {
    return new Promise((resolve, reject) => {
      const bridge = window.chrome.webview;
      const requestId = crypto.randomUUID();
      const timeout = setTimeout(() => finish(null, "Windows hat auf die Update-Abfrage nicht geantwortet."), 105000);
      function finish(result, error) {
        clearTimeout(timeout);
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
    if (busy) return;
    if (!navigator.onLine) {
      if (manual) { noticeText = "Du bist offline. Prüfe erneut, sobald du verbunden bist."; render(); }
      return;
    }
    busy = true;
    if (action === "install") downloadError = "";
    if (action === "check") {
      attemptedAt = Date.now();
      write("attempted", String(attemptedAt));
      scheduleAutomatic();
    }
    if (manual) noticeText = action === "check" ? "Suche nach Updates …" : "Update wird vorbereitet …";
    render();
    try {
      const result = await (go ? nativeUpdate(action) : browserUpdate());
      if (action === "install" && result.message) throw new Error(result.message);
      if (go && validVersion(result.current) && result.current !== installed) {
        throw new Error(`Die Oberfläche zeigt ${installed}. Windows meldet ${result.current}. Starte das Toolkit neu.`);
      }
      if (result.state !== "current" && (!validVersion(result.version) || !Object.hasOwn(notices, result.state))) {
        throw new Error(result.message || "Die Update-Abfrage konnte nicht abgeschlossen werden.");
      }
      release = {state:result.state, version:result.version || installed};
      if (release.state !== "available") downloadError = "";
      write("confirmed", String(Date.now()));
      write("result", JSON.stringify(release));
      noticeText = manual && release.state === "current" ? "Du verwendest die aktuelle Version." : "";
      if (action === "check" && go && release.state === "available" && backgroundEnabled() && !navigator.connection?.saveData) {
        setTimeout(() => {
          if (release?.state === "available" && backgroundEnabled()) void request("install", false);
        }, 0);
      }
    } catch (error) {
      if (action === "install") downloadError = error.message || "Das Update konnte nicht geladen werden. Versuche es erneut.";
      if (manual) noticeText = error.message || "Die Update-Abfrage konnte nicht abgeschlossen werden.";
    } finally { busy = false; render(); scheduleAutomatic(); }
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

  async function automatic(setupCacheBefore = 0) {
    const due = () => setupCacheBefore ? (Number(read("attempted")) || 0) < setupCacheBefore : !remainingTime();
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

  function activate() {
    const state = release?.state;
    if (!newer(release?.version)) return;
    if (state === "browser-available") window.open(site + "studio/", "_blank", "noopener");
    else if (state === "manual-available" || state === "host") window.open(site + "updates/", "_blank", "noopener");
    else if (state === "available") request("install", true);
    else if (state === "setup-available") request("download-setup", true);
    else if (state === "setup-saved") request("show-setup", true);
  }

  close.addEventListener("click", () => {
    dismissed = dismissalKey();
    write("dismissed", dismissed);
    render();
    document.getElementById("home-create-toggle").focus({preventScroll:true});
  });
  checkButton.addEventListener("click", () => request("check", true));
  for (const button of actions) button.addEventListener("click", activate);
  window.addEventListener("storage", event => {
    if (event.key === key("result")) { release = savedResult(); render(); }
    if (event.key === key("dismissed")) { dismissed = read("dismissed"); render(); }
    if (event.key === key("attempted")) scheduleAutomatic();
    if (event.key === backgroundKey) backgroundToggle.checked = backgroundEnabled();
  });
  window.addEventListener("online", () => automatic());
  window.addEventListener("offline", scheduleAutomatic);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) automatic(); });
  render();
  queueMicrotask(async () => {
    await automatic(verifyCachedSetup ? Date.now() - 15000 : 0);
    if (!release && verifyCachedSetup) { release = savedResult(); render(); }
  });
}
