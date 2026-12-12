const toolkitPreferenceSyncStore = "kulinna.toolkit.preference-sync.v1";
const toolkitPreferenceSyncGroups = {
  "kulinna-toolkit-preferences-v1": Object.keys(toolkitSyncedDefaults).filter(name =>
    !["autosave", "interval", "retention", "capitalize", "arrows"].includes(name)),
  "kulinna.toolkit.document-version-settings": ["autosave", "interval", "retention"],
  "kulinna.toolkit.typing.v1": ["capitalize", "arrows"],
};

function toolkitPreferenceJson(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }
  catch { return {}; }
}

function toolkitPreferenceSnapshot() {
  const result = {};
  for (const [key, names] of Object.entries(toolkitPreferenceSyncGroups)) {
    const stored = toolkitPreferenceJson(key);
    for (const name of names) {
      const value = name === "appLayout" ? stored.appBar?.layout :
        name === "appIconStyle" && !stored.appIconStyle && stored.monochrome === true ? "symbols" : stored[name];
      result[name] = toolkitIsSyncedPreference(name, value) ? value : toolkitSyncedDefaults[name];
    }
  }
  return result;
}

const toolkitSamePreference = (left, right) => JSON.stringify(left) === JSON.stringify(right);

function toolkitObservePreferenceChanges(state, next, username) {
  state.pending = toolkitPreferencePayload(state.pending);
  for (const key of ["guest", "guestBase"]) {
    state[key] = Object.fromEntries(Object.entries(state[key] ?? {}).filter(([name, value]) => toolkitIsSyncedPreference(name, value)));
  }
  for (const [name, value] of Object.entries(next)) {
    const previous = (state.observed ?? toolkitSyncedDefaults)[name];
    if (toolkitSamePreference(value, previous)) continue;
    if (username && state.account === username) {
      state.pending[name] = {base: state.pending[name]?.base ?? state.revisions?.[name] ?? 0, value};
    } else {
      state.guestBase[name] ??= previous;
      if (toolkitSamePreference(value, state.guestBase[name])) {
        delete state.guest[name];
        delete state.guestBase[name];
      } else state.guest[name] = value;
    }
  }
  state.observed = next;
  return state;
}

function toolkitApplyPreferenceChanges(changes) {
  const events = [];
  for (const [key, names] of Object.entries(toolkitPreferenceSyncGroups)) {
    const current = toolkitPreferenceJson(key);
    for (const name of names) {
      if (!Object.hasOwn(changes, name)) continue;
      if (name === "appLayout") current.appBar = {layout: changes[name]};
      else current[name] = changes[name];
    }
    if (!names.some(name => Object.hasOwn(changes, name))) continue;
    const newValue = JSON.stringify(current);
    localStorage.setItem(key, newValue);
    events.push(new StorageEvent("storage", {key, newValue, storageArea: localStorage}));
  }
  return events;
}

// Rebuild the wire payload from the allowlist. Persisted queues may originate
// from older clients and must never carry arbitrary local data to the server.
function toolkitPreferencePayload(changes) {
  const safe = {};
  for (const name of Object.keys(toolkitSyncedDefaults)) {
    const entry = changes?.[name];
    if (toolkitIsSyncedChange(name, entry)) safe[name] = {base: entry.base, value: entry.value};
  }
  return safe;
}

async function toolkitSendPreferenceChanges(account, changes, signal) {
  const hosted = location.origin === toolkitLicenseSite;
  const headers = hosted ? {} : await toolkitManagedAccountHeaders();
  if ((!hosted && !headers.Authorization) || signal.aborted || toolkitCurrentAccountPolicy()?.username !== account) throw new Error();
  const response = await fetch(toolkitLicenseSite + "/api/toolkit/account/preferences", {
    method: "POST", cache: "no-store", credentials: hosted ? "same-origin" : "omit",
    redirect: "error", signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
    headers, body: new URLSearchParams({account, changes: JSON.stringify(toolkitPreferencePayload(changes))}),
  });
  if (!response.ok) throw new Error();
  const result = await response.json();
  if (result?.protocol !== 1 || result.account !== account || !result.values || typeof result.values !== "object" || Array.isArray(result.values)) throw new Error();
  const values = {};
  for (const [name, entry] of Object.entries(result.values)) {
    if (!Object.hasOwn(toolkitSyncedDefaults, name)) continue;
    if (!toolkitIsSyncedPreference(name, entry?.value) || !Number.isSafeInteger(entry.revision) || entry.revision <= 0) throw new Error();
    values[name] = {value: entry.value, revision: entry.revision};
  }
  return values;
}

function toolkitInstallPreferenceSync() {
  if (document.documentElement.hasAttribute("data-toolkit-website-preview")) return;
  const preferencePanel = document.getElementById("toolkit-preferences");
  const toggle = document.getElementById("toolkit-sync-enabled");
  const runButton = document.getElementById("toolkit-sync-now");
  const status = document.getElementById("toolkit-sync-status");
  const dialog = document.getElementById("toolkit-sync-import");
  const enabledKey = toolkitPreferenceSyncStore + ".enabled";
  const username = () => toolkitCurrentAccountPolicy()?.username;
  let running, queued, wake, deferred, activeAccount;
  const enabled = () => {
    try { return localStorage.getItem(enabledKey) !== "off"; }
    catch { return false; }
  };
  function write(state) { localStorage.setItem(toolkitPreferenceSyncStore, JSON.stringify(state)); }
  function capture() {
    const state = toolkitObservePreferenceChanges(toolkitPreferenceJson(toolkitPreferenceSyncStore), toolkitPreferenceSnapshot(), username());
    write(state);
    return state;
  }
  function display(text = !enabled() ? "Synchronisierung für diese Installation pausiert." :
    username() ? "Mit dem Konto verbunden." : "Melde dich für die Synchronisierung an.") {
    toggle.checked = enabled();
    runButton.disabled = !toggle.checked || !username() || !!running;
    status.textContent = text;
  }
  async function choose(signal) {
    if (document.querySelector("dialog:modal") || !document.hasFocus()) return "postponed";
    return new Promise(resolve => {
      dialog.returnValue = "";
      dialog.showModal();
      const abort = () => dialog.close();
      signal.addEventListener("abort", abort, {once: true});
      dialog.addEventListener("close", () => {
        signal.removeEventListener("abort", abort);
        resolve(dialog.returnValue || "postponed");
      }, {once: true});
    });
  }
  async function sync(account, signal) {
    const active = () => !signal.aborted && enabled() && username() === account;
    if (!active()) return;
    let state = capture();
    let values;
    const first = state.account !== account || Object.keys(state.guest).length > 0;
    if (first) {
      values = await toolkitSendPreferenceChanges(account, {}, signal);
      if (!active()) return;
      state = capture();
      const needsChoice = Object.keys(state.guest).length > 0;
      if (needsChoice) {
        if (deferred === account) return;
        const choice = await choose(signal);
        if (!active()) return;
        if (choice !== "local" && choice !== "account") {
          if (document.hasFocus()) deferred = account;
          display("Wähle beim nächsten manuellen Abgleich, welche Einstellungen du behalten möchtest.");
          return;
        }
        state = capture();
        if (choice === "account") state.guest = {};
      }
      if (state.account !== account) state.pending = {};
      state.account = account;
      state.revisions = Object.fromEntries(Object.entries(values).map(([name, entry]) => [name, entry.revision]));
      for (const [name, value] of Object.entries(state.guest)) {
        state.pending[name] = {value, base: state.revisions[name] ?? 0};
      }
      state.guest = {};
      state.guestBase = {};
      write(state);
    }
    const sent = toolkitPreferencePayload(state.pending);
    values = first && !Object.keys(sent).length ? values : await toolkitSendPreferenceChanges(account, sent, signal);
    if (!active()) return;
    if (toolkitPreferenceJson(toolkitPreferenceSyncStore).account !== account) return;
    state = capture();
    const changes = {};
    for (const [name, fallback] of Object.entries(toolkitSyncedDefaults)) {
      const pending = state.pending[name];
      if (pending && (!sent[name] || pending.base !== sent[name].base || !toolkitSamePreference(pending.value, sent[name].value))) continue;
      delete state.pending[name];
      const value = values[name]?.value ?? fallback;
      if (!toolkitSamePreference(state.observed[name], value)) changes[name] = value;
    }
    const events = toolkitApplyPreferenceChanges(changes);
    state.observed = toolkitPreferenceSnapshot();
    state.revisions = Object.fromEntries(Object.entries(values).map(([name, entry]) => [name, entry.revision]));
    write(state);
    for (const event of events) window.dispatchEvent(event);
    display("Einstellungen abgeglichen.");
  }
  function schedule(delay = 450) {
    clearTimeout(wake);
    wake = setTimeout(run, delay);
  }
  async function run() {
    if (running) { queued = true; return; }
    const account = username();
    if (!account || !enabled() || deferred === account || navigator.onLine === false || document.hidden) { display(); return; }
    const controller = new AbortController();
    running = controller;
    activeAccount = account;
    const execute = () => sync(account, controller.signal);
    try {
      if (navigator.locks) await navigator.locks.request(toolkitPreferenceSyncStore, execute);
      else await execute();
    } catch { if (!controller.signal.aborted) display("Abgleich gerade nicht möglich. Die Einstellungen bleiben auf diesem Gerät."); }
    finally {
      running = undefined;
      activeAccount = undefined;
      runButton.disabled = !enabled() || !username();
      if (queued) { queued = false; schedule(); }
    }
  }
  function localChanged() {
    try { capture(); } catch {}
    schedule();
  }
  function accountChanged() {
    if (username() !== activeAccount) running?.abort();
    if (username() !== deferred) deferred = undefined;
    display();
    schedule();
  }
  toggle.addEventListener("change", () => {
    try { localStorage.setItem(enabledKey, toggle.checked ? "on" : "off"); }
    catch { display("Die Einstellung konnte nicht gespeichert werden."); return; }
    if (!toggle.checked) running?.abort();
    display();
    schedule();
  });
  runButton.addEventListener("click", () => { deferred = undefined; schedule(0); });
  preferencePanel.addEventListener("kulinna:settings-saved", localChanged);
  preferencePanel.addEventListener("change", event => {
    if (event.target.matches("[data-toolkit-typing-setting]")) localChanged();
  });
  document.addEventListener("kulinna:document-version-settings", localChanged);
  document.addEventListener("kulinna:account-change", accountChanged);
  window.addEventListener("storage", event => {
    if (event.key === enabledKey) {
      if (!enabled()) running?.abort();
      display();
    } else if (Object.hasOwn(toolkitPreferenceSyncGroups, event.key)) localChanged();
  });
  window.addEventListener("focus", () => schedule());
  window.addEventListener("online", () => schedule());
  document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
  setInterval(() => { if (!document.hidden && document.hasFocus()) schedule(); }, 30_000);
  localChanged();
  display();
  toolkitBrowserStoragePreference();
}

function toolkitBrowserStoragePreference() {
  if (location.origin !== toolkitLicenseSite || !navigator.storage?.persisted || !navigator.storage?.persist) return;
  const button = document.getElementById("toolkit-persist-browser");
  const status = document.getElementById("toolkit-persist-browser-status");
  async function show(state) {
    const persistent = state ?? await navigator.storage.persisted().catch(() => false);
    button.hidden = persistent;
    status.textContent = persistent ? "Der Browser schützt lokal gespeicherte Dokumente vor automatischer Speicherbereinigung." : "";
  }
  const attemptKey = toolkitPreferenceSyncStore + ".persistent-requested";
  const reserve = async () => {
    try { localStorage.setItem(attemptKey, "1"); } catch {}
    const granted = await navigator.storage.persist().catch(() => false);
    await show(granted);
    if (!granted) status.textContent = "Der Browser hat dauerhaften Speicher nicht freigegeben.";
  };
  button.addEventListener("click", reserve);
  const save = '[data-cmd="save"],#slides-save,#data-save,#design-save,#motion-save,#refs-save,#save-document,#pdf-save';
  document.addEventListener("click", event => {
    if (!event.isTrusted || button.hidden || !event.target.closest(save)) return;
    try { if (localStorage.getItem(attemptKey)) return; } catch {}
    void reserve();
  }, {capture: true});
  void show();
}
