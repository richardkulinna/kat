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
  const newAccount = !ticket || toolkitAccountClaims(ticket);
  const route = newAccount ? "/api/toolkit/account/license/check" : "/api/toolkit/license/check";
  const headers = ticket ? {Authorization: "Bearer " + ticket} : {};
  if (newAccount) headers["X-Kulinna-Installation"] = toolkitAccountInstallation();
  const response = await fetch(toolkitLicenseSite + route, {
    method: "POST", cache: "no-store", credentials: "same-origin", redirect: "error", signal, headers,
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
  const remote = toolkitRemoteAccountLogout(Q6).catch(() => undefined);
  const stored = toolkitAccountSignedOut(true);
  try { await vje(); }
  finally { await Promise.all([stored, remote]); }
}

let toolkitBrowserBootstrap;

async function toolkitBootstrapBrowserAccount() {
  if (location.origin !== toolkitLicenseSite || Q6 || navigator.onLine === false || sessionStorage.getItem("kulinna.account.signed-out")) return;
  toolkitBrowserBootstrap ??= (async () => {
    const signedOut = await toolkitLicenseTransaction(state => state.signedOut);
    if (signedOut) return;
    const generation = Eb;
    const ticket = await jwe(AbortSignal.timeout(12_000));
    if (ticket && generation === Eb && !Q6) await Nz(ticket);
  })().finally(() => { toolkitBrowserBootstrap = null; });
  await toolkitBrowserBootstrap;
}

async function toolkitCheckLegacySession() {
  const ticket = Q6;
  if (!ticket || toolkitAccountClaims(ticket) || navigator.onLine === false) return;
  const generation = Eb;
  const response = await fetch(toolkitLicenseSite + "/api/toolkit/account/session-policy", {
    method:"GET",cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(6_000),
  });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("application/json")) return;
  const policy = await response.json();
  if (policy?.protocol !== 1 || ticket !== Q6 || generation !== Eb) return;
  const cutoff = policy.legacyIssuedAfter;
  const expiration = toolkitReadTicketClaims(ticket)?.exp;
  const expiredByReset = Number.isSafeInteger(cutoff) && cutoff > 0 &&
    (!Number.isSafeInteger(expiration) || expiration <= cutoff + 30 * 86_400);
  if (policy.legacy === false || expiredByReset) {
    await toolkitDisableRevokedAccount(ticket,generation);
  }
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
    await toolkitCheckLegacySession().catch(() => {});
    await toolkitBootstrapBrowserAccount().catch(() => {});
    window.addEventListener("online", async () => {
      await toolkitCheckLegacySession().catch(() => {});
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

const toolkitAccountIssuer = "kulinna-accounts-v1";
const toolkitInstallationKey = "kulinna.account.installation.v1";
let toolkitVolatileInstallation;

function toolkitAccountInstallation() {
  const pattern = /^[A-Za-z0-9_-]{43}$/;
  try {
    const existing = localStorage.getItem(toolkitInstallationKey);
    if (pattern.test(existing || "")) return existing;
  } catch { /* The HTML file can be used in a restricted browser profile. */ }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const result = toolkitVolatileInstallation ??= btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  try { localStorage.setItem(toolkitInstallationKey,result); } catch { /* This session still has an identifier. */ }
  return result;
}

async function toolkitBeginAccountPairing(signal) {
  let response;
  try {
    response = await Twe("account/device/start",{
      method:"POST", signal, headers:{"X-Kulinna-Installation":toolkitAccountInstallation()},
    });
  } catch (error) {
    // An older origin does not publish CORS for the new path.
    if (!(error instanceof TypeError) || signal.aborted) throw error;
  }
  if (response && response.status !== 404) return {response,legacy:false};
  return {response:await Twe("device/start",{method:"POST",signal}),legacy:true};
}

function toolkitPollAccountPairing(code,signal,legacy) {
  return legacy ? Twe("device/status?" + new URLSearchParams({code}),{signal}) :
    Twe("account/device/status",{method:"POST",signal,headers:{Authorization:"Bearer " + code}});
}

function toolkitReadTicketClaims(ticket) {
  try { return JSON.parse(pae.decode(fae(ticket.split(".")[0]))); }
  catch { return null; }
}

function toolkitAccountClaims(ticket) {
  const data = toolkitReadTicketClaims(ticket);
  return data?.iss === toolkitAccountIssuer ? data : null;
}

function toolkitAccountIdentity(ticket) {
  const claims = toolkitAccountClaims(ticket);
  return /^[a-z0-9][a-z0-9._-]{2,39}$/.test(claims?.subject || "") ? claims.subject + " · " : "";
}

async function toolkitRemoteAccountLogout(ticket) {
  if (!toolkitAccountClaims(ticket)) return;
  await fetch(toolkitLicenseSite + "/api/toolkit/account/logout", {
    method:"POST", cache:"no-store", credentials:"same-origin", redirect:"error", keepalive:true,
    signal:AbortSignal.timeout(4_000), headers:{Authorization:"Bearer " + ticket,"X-Kulinna-Installation":toolkitAccountInstallation()},
  });
}


function toolkitOpenOwnReferenceSettings() {
  const button = document.getElementById("refs-research-options");
  if (!button) return;
  us("references",{focus:false});
  button.click();
}

function toolkitReferenceSettingsFromUrl() {
  const url = new URL(location.href);
  if (url.origin !== toolkitLicenseSite || url.searchParams.get("einstellungen") !== "quellenfinder") return;
  url.searchParams.delete("einstellungen");
  history.replaceState(history.state,"",url);
  const root = document.documentElement;
  const open = () => setTimeout(toolkitOpenOwnReferenceSettings,0);
  if (!root.hasAttribute("data-toolkit-booting")) { open(); return; }
  const observer = new MutationObserver(() => {
    if (root.hasAttribute("data-toolkit-booting")) return;
    observer.disconnect();
    open();
  });
  observer.observe(root,{attributes:true,attributeFilter:["data-toolkit-booting"]});
}
