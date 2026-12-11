// The Windows host owns the durable paired credential. Older hosts and local HTML
// can still reopen an encrypted IndexedDB envelope. The hosted app uses its cookie.
let toolkitPairedVaultSupported;

function toolkitHostedAccount() {
  return location.origin === toolkitLicenseSite;
}

async function toolkitNativePairedVault(action, input = "") {
  if (typeof IT !== "function" || !IT() || toolkitPairedVaultSupported === false) return undefined;
  if (!["paired-read", "paired-capability"].includes(action) && toolkitPairedVaultSupported === undefined) {
    if (await toolkitNativePairedVault("paired-capability") === undefined) return undefined;
  }
  const reply = await Lz(action, input);
  if (["paired-read", "paired-capability"].includes(action) && reply === "") {
    toolkitPairedVaultSupported = false;
    return undefined;
  }
  if (typeof reply !== "string" || !reply.startsWith("1:")) throw new Error("Unbekannter Windows-Kontospeicher.");
  toolkitPairedVaultSupported = true;
  return JSON.parse(reply.slice(2));
}

async function toolkitEncryptPairedAccount(account) {
  const key = await crypto.subtle.generateKey({name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({name: "AES-GCM", iv}, key, new TextEncoder().encode(JSON.stringify(account)));
  return {id: crypto.randomUUID(), key, iv, cipher};
}

async function toolkitDecryptPairedAccount(envelope) {
  if (!envelope) return null;
  try {
    const plain = await crypto.subtle.decrypt({name: "AES-GCM", iv: envelope.iv}, envelope.key, envelope.cipher);
    return JSON.parse(new TextDecoder().decode(plain));
  } catch { return null; }
}

async function toolkitLoadPairedCredential() {
  const state = await toolkitLicenseTransaction(value => ({
    signedOut: value.signedOut, legacy: value.pairedAccount, encrypted: value.encryptedPairing,
  })).catch(() => ({}));
  if (toolkitHostedAccount()) {
    if (state.legacy || state.encrypted) await toolkitDeletePairedCredential().catch(() => {});
    return state.signedOut ? null : toolkitPairedAccount;
  }
  if (state.signedOut) {
    await toolkitNativePairedVault("paired-remove").catch(() => {});
    return null;
  }
  const native = await toolkitNativePairedVault("paired-read");
  if (toolkitIsPairedAccount(native)) {
    if (state.legacy || state.encrypted) await toolkitDiscardPairingMigration(state);
    return native;
  }
  if (native?.token) await toolkitNativePairedVault("paired-remove", native.token);
  const account = await toolkitDecryptPairedAccount(state.encrypted) || state.legacy;
  if (!toolkitIsPairedAccount(account)) {
    if (state.legacy || state.encrypted) await toolkitDiscardPairingMigration(state);
    return null;
  }
  if (native !== undefined) {
    if (await toolkitLicenseTransaction(value => value.signedOut)) return null;
    const saved = await toolkitNativePairedVault("paired-import", JSON.stringify(account));
    if (!toolkitIsPairedAccount(saved)) return null;
    if (await toolkitLicenseTransaction(value => value.signedOut)) {
      await toolkitNativePairedVault("paired-remove", saved.token);
      return null;
    }
    await toolkitDiscardPairingMigration(state);
    return saved;
  }
  if (state.legacy && !state.encrypted) {
    const encrypted = await toolkitEncryptPairedAccount(account);
    await toolkitLicenseTransaction(value => {
      if (value.signedOut || value.pairedAccount?.token !== account.token || value.encryptedPairing) return;
      value.encryptedPairing = encrypted;
      delete value.pairedAccount;
    });
  }
  return account;
}

async function toolkitDiscardPairingMigration(snapshot) {
  await toolkitLicenseTransaction(value => {
    if (value.pairedAccount?.token === snapshot.legacy?.token) delete value.pairedAccount;
    if (value.encryptedPairing?.id === snapshot.encrypted?.id) delete value.encryptedPairing;
  }).catch(() => {});
}

async function toolkitSavePairedCredential(account, active) {
  const saved = toolkitHostedAccount() ? undefined : await toolkitNativePairedVault("paired-write", JSON.stringify(account));
  if (saved !== undefined && saved?.token !== account.token) throw new Error("Windows hat die Geräteanmeldung nicht bestätigt.");
  if (!active()) {
    if (saved?.token === account.token) await toolkitNativePairedVault("paired-remove", account.token);
    return;
  }
  const encrypted = !toolkitHostedAccount() && saved === undefined ? await toolkitEncryptPairedAccount(account) : null;
  await toolkitLicenseTransaction(value => {
    if (!active()) return;
    value.signedOut = false;
    delete value.pairedAccount;
    delete value.encryptedPairing;
    if (encrypted) value.encryptedPairing = encrypted;
  });
}

async function toolkitDeletePairedCredential(token = "") {
  if (!toolkitHostedAccount()) await toolkitNativePairedVault("paired-remove", token).catch(() => {});
  const encrypted = await toolkitLicenseTransaction(value => value.encryptedPairing).catch(() => null);
  const matching = !token || (await toolkitDecryptPairedAccount(encrypted))?.token === token;
  await toolkitLicenseTransaction(value => {
    if (!token || value.pairedAccount?.token === token) delete value.pairedAccount;
    if (matching && (!token || value.encryptedPairing?.id === encrypted?.id)) delete value.encryptedPairing;
  }).catch(() => {});
}
