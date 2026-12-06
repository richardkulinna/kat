const toolkitReferenceSearchPreferences = "kulinna-references-ai-preferences-v1";
const toolkitReferenceSearchKey = "kulinna-references-openai-key-v1";
const toolkitReferenceSearchState = {id: null, request: null, undo: null, config: null};

function toolkitReferenceSearchConfig() {
  const config = {model: toolkitReferenceDefaultSearchModel, notes: false, remember: false, apiKey: ""};
  try {
    const options = JSON.parse(localStorage.getItem(toolkitReferenceSearchPreferences));
    if (typeof options?.model === "string" && options.model.trim()) config.model = options.model.trim();
    config.notes = options?.notes === true;
    config.remember = Boolean(localStorage.getItem(toolkitReferenceSearchKey));
    config.apiKey = sessionStorage.getItem(toolkitReferenceSearchKey) || localStorage.getItem(toolkitReferenceSearchKey) || "";
  } catch {}
  return toolkitReferenceSearchState.config ?? config;
}

function toolkitReferenceSearchPersist(config) {
  try {
    localStorage.setItem(toolkitReferenceSearchPreferences, JSON.stringify({model: config.model, notes: config.notes}));
    (config.remember ? sessionStorage : localStorage).removeItem(toolkitReferenceSearchKey);
    const store = config.remember ? localStorage : sessionStorage;
    if (config.apiKey) store.setItem(toolkitReferenceSearchKey, config.apiKey);
    else store.removeItem(toolkitReferenceSearchKey);
    toolkitReferenceSearchState.config = null;
    return true;
  } catch {
    toolkitReferenceSearchState.config = {...config, remember: false};
    return false;
  }
}

function toolkitReferenceSearchStatus(message) {
  Ne("refs-research-status").textContent = message;
}

function toolkitReferenceSearchResultsClear() {
  const candidates = Ne("refs-research-candidates");
  candidates.replaceChildren();
  candidates.hidden = true;
  Ne("refs-research-result").hidden = true;
  Ne("refs-research-original").removeAttribute("href");
  toolkitReferenceSearchState.undo = null;
}

function toolkitReferenceSearchSelection(id) {
  const state = toolkitReferenceSearchState;
  if ((id ?? null) === state.id) return;
  state.id = id ?? null;
  state.request?.controller.abort();
  state.request = null;
  toolkitReferenceSearchResultsClear();
  toolkitReferenceSearchStatus("");
  toolkitReferenceSearchButton(false);
}

function toolkitReferenceSearchButton(searching) {
  const button = Ne("refs-research-search");
  const label = searching ? "Suche abbrechen" : "Originalquelle suchen";
  button.toggleAttribute("data-searching", searching);
  button.removeAttribute("data-ui-icon");
  button.replaceChildren(kv(searching ? "x" : "sparkles"), Po("span", label));
}

function toolkitReferenceSearchFingerprint() {
  return JSON.stringify([Array.from(new FormData(Ne("refs-form"))), Ne("refs-notes-text").value]);
}

function toolkitReferenceSearchSource() {
  const source = Ah();
  const draft = qZ();
  const authors = Ne("refs-form").elements.namedItem("authors");
  if (source?.csl.author && authors.value === Otn(source)) draft.csl.author = source.csl.author;
  return draft;
}

async function toolkitReadReferenceSearchContext(source, config, signal) {
  const context = {csl: {...source.csl}};
  delete context.csl.id;
  if (config.notes) context.description = Ne("refs-notes-text").value.trim().slice(0, 1800);
  if (source.htmlItem?.title) context.attachmentName = source.htmlItem.title;
  if (!source.attachment) return context;
  context.attachmentName = source.attachment.name;
  const reader = new Tc();
  const close = () => reader.close();
  signal.addEventListener("abort", close, {once: true});
  try {
    signal.throwIfAborted();
    const file = await M2(source.id);
    signal.throwIfAborted();
    if (!file || !await reader.open(file)) return context;
    const {info, metadata, lines} = await reader.sourceMetadata();
    signal.throwIfAborted();
    const hints = [metadata?.get("dc:title"), info?.Title, info?.Author, metadata?.get("prism:doi"), metadata?.get("dc:identifier")];
    context.fileHints = {DOI: VB(metadata?.get("prism:doi") || info?.Custom?.DOI || ""),
      title: hints.find(value => typeof value === "string" && value.trim())};
    context.attachmentExcerpt = [...hints.filter(value => typeof value === "string"), ...lines.slice(0, 22)].join("\n").trim().slice(0, 2200);
  } catch (error) {
    if (signal.aborted) throw error;
  } finally {
    signal.removeEventListener("abort", close);
    close();
  }
  return context;
}

function toolkitReferenceSearchAnchor(link, candidate) {
  link.href = candidate.url;
  link.title = candidate.url;
}

async function toolkitReferenceSearchApply(request, candidate) {
  if (Ah()?.id !== request.source.id || _n(request.source.id) !== request.saved || toolkitReferenceSearchFingerprint() !== request.fingerprint) {
    toolkitReferenceSearchResultsClear();
    toolkitReferenceSearchStatus("Die Quelle wurde geändert. Starte die Suche mit den aktuellen Angaben erneut.");
    return;
  }
  const current = toolkitReferenceSearchSource();
  const detailsChanged = el;
  const merged = _s({...current, csl: {...current.csl, ...candidate.csl}});
  if (!merged.csl.title) {
    toolkitReferenceSearchStatus("Ergänze zuerst einen Titel für diese Quelle.");
    return;
  }
  try {
    await dl(merged);
  } catch {
    toolkitReferenceSearchStatus("Die Angaben konnten nicht gespeichert werden. Versuche es erneut.");
    return;
  }
  if (Ah()?.id !== current.id) return;
  vi = merged.id;
  li = null;
  if (toolkitReferenceSearchFingerprint() === request.fingerprint) {
    el = false;
    xh();
  }
  $l();
  toolkitReferenceSearchResultsClear();
  const state = toolkitReferenceSearchState;
  state.undo = {before: current, written: merged, isNew: !request.saved, detailsChanged};
  const link = Ne("refs-research-original");
  toolkitReferenceSearchAnchor(link, candidate);
  Ne("refs-research-result").hidden = false;
  toolkitReferenceSearchStatus(candidate.certainty === "verified" ? "Originalquelle gefunden. Publikationsangaben gespeichert." : "Angaben zur gewählten Fundstelle gespeichert.");
  document.dispatchEvent(new CustomEvent("kulinna:source-saved", {detail: {id: merged.id}}));
}

function toolkitReferenceSearchChoices(request, matches) {
  const list = Ne("refs-research-candidates");
  const verified = matches.filter(match => match.certainty === "verified");
  for (const candidate of (verified.length > 1 ? verified : matches)) {
    const row = document.createElement("li");
    const csl = candidate.csl;
    const address = new URL(candidate.url);
    const identity = csl.DOI ? `DOI ${csl.DOI}` : csl.ISBN ? `ISBN ${csl.ISBN}` :
      (address.hostname + address.pathname).replace(/\/$/u, "").slice(0, 100);
    const link = document.createElement("a");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.referrerPolicy = "no-referrer";
    link.textContent = csl.title || candidate.evidenceTitle || address.hostname;
    toolkitReferenceSearchAnchor(link, candidate);
    const details = Po("small", [Hm(csl), Bl(csl), csl.publisher, csl.edition && `Auflage ${csl.edition}`,
      csl.volume && `Band ${csl.volume}`, csl.issue && `Ausgabe ${csl.issue}`, csl.page && `S. ${csl.page}`, identity].filter(Boolean).join(" · "));
    const use = Po("button");
    use.type = "button";
    use.append(kv("check"), Po("span", "Angaben übernehmen"));
    use.setAttribute("aria-label", `Angaben übernehmen für „${link.textContent}“ (${identity})`);
    use.addEventListener("click", async () => {
      const buttons = list.querySelectorAll("button");
      buttons.forEach(button => { button.disabled = true; });
      try { await toolkitReferenceSearchApply(request, candidate); }
      finally { buttons.forEach(button => { button.disabled = false; }); }
    });
    row.append(link, details, use);
    list.append(row);
  }
  list.hidden = false;
  toolkitReferenceSearchStatus(verified.length > 1 ? "Mehrere passende Originale gefunden. Wähle die richtige Ausgabe." : "Mögliche Originale gefunden. Prüfe die Fundstelle vor dem Übernehmen.");
}

async function toolkitReferenceSearchStart() {
  const state = toolkitReferenceSearchState;
  if (state.request) {
    state.request.controller.abort();
    return;
  }
  if (!Ah()) return;
  const config = toolkitReferenceSearchConfig();
  if (!config.apiKey) {
    toolkitReferenceSearchOpenOptions(Ne("refs-research-search"));
    return;
  }
  const source = toolkitReferenceSearchSource();
  const hasMetadata = Object.entries(source.csl).some(([field, value]) => field !== "id" && field !== "type" && (Array.isArray(value) ? value.length : value));
  const hasClue = hasMetadata || source.attachment?.name || source.htmlItem?.title || config.notes && Ne("refs-notes-text").value.trim();
  if (!hasClue) {
    toolkitReferenceSearchStatus("Ergänze einen Titel, einen Link oder weitere Angaben zur Quelle.");
    return;
  }
  const controller = new AbortController();
  const request = {source, controller, saved: _n(source.id), fingerprint: toolkitReferenceSearchFingerprint()};
  state.request = request;
  toolkitReferenceSearchResultsClear();
  toolkitReferenceSearchButton(true);
  toolkitReferenceSearchStatus("Originalquelle wird gesucht …");
  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(85000)]);
    const context = await toolkitReadReferenceSearchContext(source, config, signal);
    const results = await toolkitReferenceWebSearch({apiKey: config.apiKey, model: config.model, context, signal});
    const matches = await toolkitVerifyReferenceCandidates({context, results, signal,
      lookupIdentifier: ({identifier, provider}, lookupSignal) => Sat({key: identifier, provider}, lookupSignal)});
    signal.throwIfAborted();
    if (state.request !== request || Ah()?.id !== source.id) return;
    if (request.fingerprint !== toolkitReferenceSearchFingerprint() || request.saved !== _n(source.id)) {
      toolkitReferenceSearchStatus("Die Quelle wurde geändert. Starte die Suche mit den aktuellen Angaben erneut.");
      return;
    }
    const verified = matches.filter(match => match.certainty === "verified");
    if (verified.length === 1) await toolkitReferenceSearchApply(request, verified[0]);
    else if (matches.length) toolkitReferenceSearchChoices(request, matches);
    else toolkitReferenceSearchStatus("Keine belegte Originalquelle gefunden. Ergänze einen eindeutigen Titel, DOI, ISBN oder Link und versuche es erneut.");
  } catch (error) {
    if (state.request !== request) return;
    if (controller.signal.aborted) toolkitReferenceSearchStatus("Suche abgebrochen.");
    else if (error?.name === "TimeoutError") toolkitReferenceSearchStatus("Die Suche dauert zu lange. Versuche es erneut.");
    else toolkitReferenceSearchStatus(error?.message || "Die KI-Suche ist gerade nicht verfügbar.");
  } finally {
    if (state.request === request) {
      state.request = null;
      toolkitReferenceSearchButton(false);
    }
  }
}

function toolkitReferenceSearchOpenOptions(trigger) {
  const dialog = Ne("refs-research-dialog");
  if (dialog.open) return;
  const form = dialog.querySelector("form");
  const config = toolkitReferenceSearchConfig();
  const key = form.elements.apiKey;
  key.value = "";
  key.setCustomValidity("");
  form.elements.model.setCustomValidity("");
  key.placeholder = config.apiKey ? "Schlüssel hinterlegt" : "sk-…";
  key.required = !config.apiKey;
  form.elements.model.value = config.model;
  form.elements.remember.checked = config.remember;
  form.elements.notes.checked = config.notes;
  Ne("refs-research-remove-key").hidden = !config.apiKey;
  Ne("refs-research-options-status").textContent = "";
  dialog.addEventListener("close", () => { key.value = ""; trigger.focus({preventScroll: true}); }, {once: true});
  dialog.showModal();
  (config.apiKey ? form.elements.model : key).focus();
}

function toolkitReferenceSearchSetup() {
  const dialog = Ne("refs-research-dialog");
  const form = dialog.querySelector("form");
  const key = form.elements.apiKey;
  const model = form.elements.model;
  Ne("refs-research-search").onclick = toolkitReferenceSearchStart;
  Ne("refs-research-options").onclick = event => toolkitReferenceSearchOpenOptions(event.currentTarget);
  Ne("refs-research-cancel").onclick = () => dialog.close();
  Ne("refs-research-remove-key").onclick = () => {
    const saved = toolkitReferenceSearchPersist({...toolkitReferenceSearchConfig(), apiKey: "", remember: false});
    key.value = "";
    key.setCustomValidity("");
    key.placeholder = "sk-…";
    key.required = true;
    form.elements.remember.checked = false;
    Ne("refs-research-remove-key").hidden = true;
    Ne("refs-research-options-status").textContent = saved ? "API-Schlüssel entfernt." : "Der aktive Schlüssel wurde entfernt. Der Gerätespeicher ist gerade nicht verfügbar.";
    key.focus();
  };
  for (const field of [key, model]) field.addEventListener("input", () => field.setCustomValidity(""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    const apiKey = key.value.trim() || toolkitReferenceSearchConfig().apiKey;
    if (!apiKey || !/^sk-[A-Za-z0-9_-]+$/u.test(apiKey)) {
      key.setCustomValidity("Gib einen gültigen OpenAI-API-Schlüssel ein.");
      key.reportValidity();
      return;
    }
    if (!/^[\w.:-]{1,100}$/u.test(model.value.trim())) {
      model.setCustomValidity("Gib die Modell-ID aus der OpenAI-Dokumentation ein.");
      model.reportValidity();
      return;
    }
    const saved = toolkitReferenceSearchPersist({apiKey, model: model.value.trim(), notes: form.elements.notes.checked, remember: form.elements.remember.checked});
    dialog.close();
    toolkitReferenceSearchStatus(saved ? "KI-Quellensuche eingerichtet." : "KI-Quellensuche eingerichtet. Einstellungen sind für dieses Fenster aktiv.");
  });
  Ne("refs-research-undo").onclick = async event => {
    const origin = event.currentTarget;
    const state = toolkitReferenceSearchState;
    const undo = state.undo;
    if (!undo || _n(undo.written.id) !== undo.written || el) {
      toolkitReferenceSearchResultsClear();
      toolkitReferenceSearchStatus("Die Quelle wurde seit der Übernahme geändert.");
      return;
    }
    origin.disabled = true;
    try {
      if (undo.isNew) await aEe(undo.written.id);
      else await dl(_s({...undo.written, csl: undo.before.csl}));
      if (state.undo !== undo) return;
      if (undo.isNew) {
        li = undo.before;
        vi = null;
        el = undo.detailsChanged;
      }
      toolkitReferenceSearchResultsClear();
      xh();
      $l();
      toolkitReferenceSearchStatus("Vorherige Publikationsangaben wiederhergestellt.");
      Ne("refs-research-search").focus();
    } catch { toolkitReferenceSearchStatus("Die vorherigen Angaben konnten nicht gespeichert werden."); }
    finally { origin.disabled = false; }
  };
}
