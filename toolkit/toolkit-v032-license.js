const toolkitLicenseDatabase = "kulinna-account-vault";
const toolkitLicenseStateKey = "daily-license:1";
const toolkitLicenseSite = "https://tools.kulinna.art";
const toolkitLicenseRetry = 20 * 60_000;
let toolkitServerExpiredTicket = "";

function toolkitLicenseDay(date) {
  const pad = number => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toolkitLicenseMinute() {
  const range = 1440;
  const cap = Math.floor(2 ** 32 / range) * range;
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value); while (value[0] >= cap);
  return value[0] % range;
}

function toolkitLicenseDue(date, minute) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, minute).getTime();
}

function toolkitLicenseSlot(state, now, newMinute = toolkitLicenseMinute) {
  const date = new Date(now);
  const day = toolkitLicenseDay(date);
  const days = state.days ??= {};
  if (!Object.hasOwn(days, day)) {
    const previous = Object.keys(days).filter(key => key < day).sort().at(-1);
    const interveningDay = previous && Date.parse(day) - Date.parse(previous) > 86_400_000;
    days[day] = {minute: newMinute(), catchUp: !!previous && (!days[previous].checked || interveningDay), checked: false};
    const old = Object.keys(days).filter(key => key !== day).sort().slice(0, -7);
    for (const key of old) delete days[key];
  }
  return {day, date, slot: days[day]};
}

function toolkitLicenseTransaction(update) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(toolkitLicenseDatabase, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("envelopes");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const database = open.result;
      const transaction = database.transaction("envelopes", "readwrite");
      const store = transaction.objectStore("envelopes");
      const request = store.get(toolkitLicenseStateKey);
      let result;
      transaction.oncomplete = () => { database.close(); resolve(result); };
      transaction.onabort = transaction.onerror = () => { database.close(); reject(transaction.error); };
      request.onsuccess = () => {
        try {
          const state = request.result ?? {};
          result = update(state);
          store.put(state, toolkitLicenseStateKey);
        } catch { transaction.abort(); }
      };
    };
  });
}

function toolkitLicenseClaim(state, now, {online, ticket, allowBrowser, force}) {
  const {day, date, slot} = toolkitLicenseSlot(state, now);
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
  const reconnected = online && state.online === false;
  state.online = online;
  if (slot.checked) return {wake: midnight};
  if (!online || state.signedOut || !ticket && !allowBrowser) return {wake: Math.min(midnight, now + toolkitLicenseRetry)};
  const scheduled = slot.catchUp ? 0 : toolkitLicenseDue(date, slot.minute);
  const due = Math.max(scheduled, force && reconnected ? 0 : slot.retryAt ?? 0, state.claim?.until ?? 0);
  if (now < due) return {wake: Math.min(midnight, due)};
  const claim = {day, id: crypto.randomUUID(), until: now + 60_000};
  state.claim = claim;
  return {claim, wake: claim.until};
}

function toolkitFinishLicenseClaim(claim, checked) {
  return toolkitLicenseTransaction(state => {
    if (state.claim?.id !== claim.id) return;
    delete state.claim;
    const slot = state.days?.[claim.day];
    if (!slot) return;
    if (checked) slot.checked = true;
    else slot.retryAt = Date.now() + toolkitLicenseRetry;
  });
}

async function toolkitRequestLicense(ticket) {
  const signal = AbortSignal.timeout(12_000);
  const response = await fetch(toolkitLicenseSite + "/api/toolkit/license/check", {
    method: "POST", cache: "no-store", credentials: "same-origin", redirect: "error", signal,
    headers: ticket ? {Authorization: "Bearer " + ticket} : undefined,
  });
  if (![200, 401, 403].includes(response.status) || !response.headers.get("content-type")?.startsWith("application/json")) return null;
  const body = await response.json();
  if (body?.protocol !== 1) return null;
  if (response.status === 200 && body.status === "valid" && typeof body.ticket === "string" && await mae(body.ticket)) return body;
  if (response.status === 403 && body.status === "revoked") return body;
  if (response.status === 401 && (body.status === "expired" || ["login-required", "unverified"].includes(body.status) && !ticket)) return body;
  return null;
}

async function toolkitLicenseFingerprint(ticket) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ticket));
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, "0")).join("");
}

async function toolkitStoredAccountAllowed(ticket) {
  try {
    const state = await gae("load", null, toolkitLicenseStateKey);
    if (state?.signedOut) return false;
    if (!state?.revoked && !state?.expiredTicket) return true;
    const fingerprint = await toolkitLicenseFingerprint(ticket);
    if (state.expiredTicket === fingerprint) toolkitServerExpiredTicket = ticket;
    return state.revoked !== fingerprint;
  } catch { return true; }
}

async function toolkitMarkServerExpiry(ticket, generation) {
  const fingerprint = await toolkitLicenseFingerprint(ticket);
  await toolkitLicenseTransaction(state => { state.expiredTicket = fingerprint; }).catch(() => {});
  if (generation === Eb && ticket === Q6) {
    toolkitServerExpiredTicket = ticket;
    document.dispatchEvent(new Event("kulinna:account-change"));
    V6?.postMessage({type: "validated"});
  }
}

async function toolkitDisableRevokedAccount(ticket, generation) {
  const fingerprint = await toolkitLicenseFingerprint(ticket);
  await toolkitLicenseTransaction(state => { state.revoked = fingerprint; }).catch(() => {});
  if (generation === Eb && ticket === Q6) await vje().catch(() => {});
}

function toolkitAccountSignedOut(value) {
  return toolkitLicenseTransaction(state => {
    state.signedOut = value;
    if (!value) state.browserBootstrap = true;
  }).then(() => { if (!value && Q6) V6?.postMessage({type: "validated"}); }).catch(() => {});
}

async function toolkitSignOutAccount() {
  const stored = toolkitAccountSignedOut(true);
  try { await vje(); }
  finally { await stored; }
}

async function toolkitBootstrapBrowserAccount() {
  if (location.origin !== toolkitLicenseSite || Q6 || navigator.onLine === false || sessionStorage.getItem("kulinna.account.signed-out")) return;
  const once = await toolkitLicenseTransaction(state => {
    if (state.browserBootstrap || state.signedOut) return false;
    state.browserBootstrap = true;
    return true;
  });
  if (!once) return;
  const generation = Eb;
  const ticket = await jwe(AbortSignal.timeout(12_000));
  if (ticket && generation === Eb && !Q6) await Nz(ticket);
}

function toolkitInstallDailyLicense(restoration) {
  let timer;
  let running = false;
  const browser = location.origin === toolkitLicenseSite;
  async function check(force = false) {
    if (running) return;
    running = true;
    clearTimeout(timer);
    let wake = Date.now() + toolkitLicenseRetry;
    try {
      const ticket = Q6;
      const generation = Eb;
      const allowBrowser = browser && !sessionStorage.getItem("kulinna.account.signed-out");
      const options = {online: navigator.onLine !== false, ticket, allowBrowser, force};
      const plan = await toolkitLicenseTransaction(state => toolkitLicenseClaim(state, Date.now(), options));
      wake = plan.wake;
      if (!plan.claim) return;
      let checked = false;
      try {
        const result = await toolkitRequestLicense(ticket);
        if (result && generation === Eb && ticket === Q6) {
          if (result.status === "valid" && result.ticket !== ticket) {
            if (await Nz(result.ticket)) V6?.postMessage({type: "validated"});
          } else if (result.status === "revoked" && ticket) {
            await toolkitDisableRevokedAccount(ticket, generation);
          } else if (result.status === "expired" && ticket) {
            await toolkitMarkServerExpiry(ticket, generation);
          }
        }
        checked = result !== null;
      } finally {
        await toolkitFinishLicenseClaim(plan.claim, checked);
        wake = checked ? Date.now() + 1_000 : Date.now() + toolkitLicenseRetry;
      }
    } catch { /* Network, protocol and storage failures do not change the active account. */ }
    finally {
      running = false;
      timer = setTimeout(check, Math.max(1_000, Math.min(toolkitLicenseRetry, wake - Date.now())));
    }
  }
  restoration.then(async () => {
    await toolkitBootstrapBrowserAccount().catch(() => {});
    window.addEventListener("online", async () => {
      await toolkitBootstrapBrowserAccount().catch(() => {});
      check(true);
    });
    window.addEventListener("offline", () => {
      toolkitLicenseTransaction(state => { state.online = false; }).catch(() => {});
    });
    window.addEventListener("focus", () => check());
    window.addEventListener("pageshow", () => check());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    document.addEventListener("kulinna:account-change", () => check());
    check();
  });
}
