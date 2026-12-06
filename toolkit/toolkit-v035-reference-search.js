const toolkitReferenceSearchPreferences = "kulinna-references-ai-preferences-v1";
const toolkitReferenceSearchKey = "kulinna-references-openai-key-v1";
const toolkitReferenceSearchState = {id: null, request: null, undo: null, config: null};
const toolkitReferenceSearchActions = {
  ai: ["refs-research-search", "sparkles", "Mit KI suchen"],
  identifier: ["refs-lookup-identifier", "hash", "DOI oder ISBN prüfen"],
  pdf: ["refs-research-pdf", "file-search", "PDF prüfen"],
};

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

function toolkitReferenceFinderToggle(open, restoreFocus = false) {
  const button = Ne("refs-source-finder");
  button.removeAttribute("data-ui-icon");
  button.setAttribute("aria-expanded", String(open));
  button.replaceChildren(kv(open ? "x" : "search"), Po("span", "Quellenfinder"));
  if (open) button.setAttribute("aria-label", "Quellenfinder schließen");
  else button.removeAttribute("aria-label");
  Ne("refs-source-finder-panel").hidden = !open;
  if (!open) toolkitReferenceSearchState.request?.controller.abort();
  if (restoreFocus) button.focus({preventScroll: true});
}

function toolkitReferenceSearchSelection(id) {
  const state = toolkitReferenceSearchState;
  if ((id ?? null) === state.id) return;
  state.id = id ?? null;
  state.request?.controller.abort();
  state.request = null;
  toolkitReferenceSearchResultsClear();
  toolkitReferenceSearchStatus("");
  toolkitReferenceFinderToggle(false);
  toolkitReferenceSearchControls();
}

function toolkitReferenceFieldIdentifier(field, value) {
  const url = toolkitReferenceVerifyUrl(value)?.url;
  if (field === "URL") return toolkitReferenceVerifyIdAtUrl(url);
  const kind = field.toLowerCase();
  const linked = toolkitReferenceVerifyIdAtUrl(url);
  return toolkitReferenceVerifyIdentifier(kind, value) ?? (linked?.kind === kind ? linked : null);
}

function toolkitReferenceSearchControls() {
  const source = Ah();
  const request = toolkitReferenceSearchState.request;
  const {elements} = Ne("refs-form");
  const identifier = ["DOI", "ISBN", "URL"].map(field => toolkitReferenceFieldIdentifier(field, elements[field].value)).find(Boolean);
  const available = {ai: !!source, identifier: !!source && !!identifier, pdf: !!source?.attachment};
  for (const [kind, [id, icon, label]] of Object.entries(toolkitReferenceSearchActions)) {
    const button = Ne(id);
    const searching = request?.kind === kind;
    button.disabled = !searching && (!available[kind] || !!request);
    if (searching !== button.hasAttribute("data-searching")) {
      button.toggleAttribute("data-searching", searching);
      button.removeAttribute("data-ui-icon");
      button.replaceChildren(kv(searching ? "x" : icon), Po("span", searching ? "Suche abbrechen" : label));
    }
  }
  Ne("refs-lookup-identifier").title = identifier ? "Nur diese Kennung an " + identifier.provider + " senden" : "Eine gültige DOI oder ISBN eintragen";
  Ne("refs-research-pdf").title = available.pdf ? "Publikationsangaben aus dem PDF-Anhang lesen" : "Ein PDF an diese Quelle anhängen";
  Ne("refs-image-review").disabled = !!request;
  Ne("refs-research-options").disabled = !!request;
  Ne("refs-research-progress").hidden = !request;
  for (const field of ["DOI", "ISBN", "URL"]) {
    const value = elements[field].value;
    const identity = field === "URL" ? null : toolkitReferenceFieldIdentifier(field, value);
    const href = identity ? toolkitReferenceVerifyRegistryUrl(identity) : field === "URL" ? toolkitReferenceVerifyUrl(value)?.url.href : "";
    const link = Ne("refs-form").querySelector('[data-refs-open-link="' + field + '"]');
    link.hidden = !href;
    if (href) link.href = href;
    else link.removeAttribute("href");
  }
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

function toolkitReferenceSearchCurrent(request) {
  const saved = _n(request.source.id);
  // An autosave of the exact source the user searched for does not invalidate its results.
  const unchanged = saved === request.saved || saved && JSON.stringify(_s(saved)) === request.autosaveFingerprint;
  if (Ah()?.id !== request.source.id || !unchanged || toolkitReferenceSearchFingerprint() !== request.fingerprint) {
    toolkitReferenceSearchResultsClear();
    toolkitReferenceSearchStatus("Die Quelle wurde geändert. Starte die Suche mit den aktuellen Angaben erneut.");
    return false;
  }
  return true;
}

async function toolkitReferenceSearchApply(request, candidate) {
  if (!toolkitReferenceSearchCurrent(request)) return;
  const current = toolkitReferenceSearchSource();
  const isNew = !_n(current.id);
  const detailsChanged = el;
  const draftOnly = request.kind !== "ai" && !!li;
  const merged = _s({...current, csl: {...current.csl, ...candidate.csl}});
  if (!merged.csl.title) {
    toolkitReferenceSearchStatus("Ergänze zuerst einen Titel für diese Quelle.");
    return;
  }
  try {
    if (draftOnly) li = merged;
    else await dl(merged);
  } catch {
    toolkitReferenceSearchStatus("Die Angaben konnten nicht gespeichert werden. Versuche es erneut.");
    return;
  }
  if (Ah()?.id !== current.id) return;
  if (!draftOnly) {
    vi = merged.id;
    li = null;
  }
  if (toolkitReferenceSearchFingerprint() === request.fingerprint) {
    el = draftOnly && detailsChanged;
    xh();
  }
  $l();
  toolkitReferenceSearchResultsClear();
  const state = toolkitReferenceSearchState;
  state.undo = {before: current, written: merged, isNew, detailsChanged, draftOnly, kind: request.kind};
  const link = Ne("refs-research-original");
  link.hidden = !candidate.url;
  if (candidate.url) toolkitReferenceSearchAnchor(link, candidate);
  Ne("refs-research-result").hidden = false;
  toolkitReferenceSearchStatus(draftOnly ? "Publikationsangaben in den Entwurf übernommen." : request.kind === "pdf" ? "Angaben aus dem PDF-Anhang ergänzt." :
    candidate.certainty === "verified" ? "Originalquelle gefunden. Publikationsangaben gespeichert." : "Angaben zur gewählten Fundstelle gespeichert.");
  if (!draftOnly) document.dispatchEvent(new CustomEvent("kulinna:source-saved", {detail: {id: merged.id}}));
}

function toolkitReferenceSearchChoices(request, matches, message = "") {
  const list = Ne("refs-research-candidates");
  const verified = matches.filter(match => match.certainty === "verified");
  for (const candidate of (verified.length > 1 ? verified : matches)) {
    const row = document.createElement("li");
    const csl = candidate.csl;
    const address = candidate.url && new URL(candidate.url);
    const identity = csl.DOI ? `DOI ${csl.DOI}` : csl.ISBN ? `ISBN ${csl.ISBN}` :
      address ? (address.hostname + address.pathname).replace(/\/$/u, "").slice(0, 100) : "";
    const title = csl.title || candidate.evidenceTitle || address?.hostname || "Angaben aus dem PDF-Anhang";
    const heading = Po(address ? "a" : "strong", title);
    if (address) {
      heading.target = "_blank";
      heading.rel = "noopener noreferrer";
      heading.referrerPolicy = "no-referrer";
      toolkitReferenceSearchAnchor(heading, candidate);
    }
    const details = Po("small", [Hm(csl), Bl(csl), csl.publisher, csl.edition && `Auflage ${csl.edition}`,
      csl["container-title"], csl.volume && `Band ${csl.volume}`, csl.issue && `Ausgabe ${csl.issue}`, csl.page && `S. ${csl.page}`, identity].filter(Boolean).join(" · "));
    const use = Po("button");
    use.type = "button";
    use.append(kv("check"), Po("span", "Angaben übernehmen"));
    use.setAttribute("aria-label", `Angaben übernehmen für „${title}“${identity ? ` (${identity})` : ""}`);
    use.addEventListener("click", async () => {
      const buttons = list.querySelectorAll("button");
      buttons.forEach(button => { button.disabled = true; });
      try { await toolkitReferenceSearchApply(request, candidate); }
      finally { buttons.forEach(button => { button.disabled = false; }); }
    });
    row.append(heading);
    if (request.kind === "pdf") row.append(toolkitReferencePdfReview(csl));
    else if (details.textContent) row.append(details);
    const metadataSource = toolkitReferenceVerifyUrl(candidate.metadataSource)?.url.href;
    if (metadataSource && metadataSource !== candidate.url) {
      const source = Po("a", "Metadatenquelle öffnen", "refs-research-metadata-source");
      source.href = metadataSource;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.referrerPolicy = "no-referrer";
      row.append(source);
    }
    row.append(use);
    list.append(row);
  }
  list.hidden = false;
  toolkitReferenceSearchStatus(message || (verified.length > 1 ? "Mehrere passende Originale gefunden. Wähle die richtige Ausgabe." : "Mögliche Originale gefunden. Prüfe die Fundstelle vor dem Übernehmen."));
}

async function toolkitReferenceSearchRun(kind, source, timeout, work) {
  const state = toolkitReferenceSearchState;
  if (state.request) {
    if (state.request.kind === kind) state.request.controller.abort();
    return;
  }
  const controller = new AbortController();
  const autosaveFingerprint = JSON.stringify(_s({...source, notes: Ne("refs-notes-text").value}));
  const request = {kind, source, controller, saved: _n(source.id), fingerprint: toolkitReferenceSearchFingerprint(), autosaveFingerprint};
  state.request = request;
  toolkitReferenceSearchResultsClear();
  toolkitReferenceSearchControls();
  const stage = message => {
    if (state.request === request && !controller.signal.aborted) toolkitReferenceSearchStatus(message);
  };
  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]);
    const result = await work(signal, stage);
    signal.throwIfAborted();
    if (state.request !== request || !toolkitReferenceSearchCurrent(request)) return;
    if (result.automatic) await toolkitReferenceSearchApply(request, result.automatic);
    else if (result.matches?.length) toolkitReferenceSearchChoices(request, result.matches, result.message);
    else toolkitReferenceSearchStatus(result.message);
  } catch (error) {
    if (state.request !== request) return;
    if (controller.signal.aborted) toolkitReferenceSearchStatus("Suche abgebrochen.");
    else if (error?.name === "TimeoutError") toolkitReferenceSearchStatus("Die Suche dauert zu lange. Versuche es erneut.");
    else toolkitReferenceSearchStatus(error?.message || "Die Quelle konnte nicht geprüft werden.");
  } finally {
    if (state.request === request) {
      state.request = null;
      toolkitReferenceSearchControls();
    }
  }
}

function toolkitReferenceSearchStart() {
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
  return toolkitReferenceSearchRun("ai", source, 85000, async (signal, stage) => {
    stage(source.attachment ? "PDF-Anhang wird gelesen …" : "Publikationsangaben werden vorbereitet …");
    const context = await toolkitReadReferenceSearchContext(source, config, signal);
    stage("Originalquelle wird im Web gesucht …");
    const results = await toolkitReferenceWebSearch({apiKey: config.apiKey, model: config.model, context, signal});
    stage("Fundstellen werden geprüft …");
    const matches = await toolkitVerifyReferenceCandidates({context, results, signal,
      lookupIdentifier: ({identifier, provider}, lookupSignal) => Sat({key: identifier, provider}, lookupSignal)});
    const verified = matches.filter(match => match.certainty === "verified");
    if (verified.length === 1) return {automatic: verified[0]};
    if (matches.length) return {matches};
    return {message: "Keine belegte Originalquelle gefunden. Ergänze einen eindeutigen Titel, DOI, ISBN oder Link und versuche es erneut."};
  });
}

function toolkitReferenceIdentifierSearch() {
  if (!Ah()) return;
  const {elements} = Ne("refs-form");
  const entry = ["DOI", "ISBN", "URL"].map(field => toolkitReferenceFieldIdentifier(field, elements[field].value)).find(Boolean);
  if (!entry) return;
  return toolkitReferenceSearchRun("identifier", toolkitReferenceSearchSource(), 15000, async (signal, stage) => {
    stage("Kennung wird bei " + entry.provider + " geprüft …");
    let csl;
    try { csl = await Sat({key: entry.identifier, provider: entry.provider}, signal); }
    catch (error) {
      signal.throwIfAborted();
      if (entry.kind !== "doi") throw error;
      stage("DOI wird bei DataCite geprüft …");
      csl = await toolkitReferenceVerifyDataCite(entry, signal);
      if (!csl?.title) throw error;
    }
    return {matches: [{csl, url: toolkitReferenceVerifyRegistryUrl(entry), certainty: "review"}],
      message: "Kennung gefunden. Prüfe die Publikationsangaben vor der Übernahme."};
  });
}

const toolkitReferencePdfFields = {
  title: "Titel", author: "Verfasser", issued: "Jahr", "container-title": "Publikation", publisher: "Verlag",
  type: "Typ", DOI: "DOI", ISBN: "ISBN", URL: "URL", abstract: "Zusammenfassung", keyword: "Schlagwörter",
};

function toolkitReferencePdfReview(csl) {
  const list = Po("dl", "", "refs-research-changes");
  for (const [field, label] of Object.entries(toolkitReferencePdfFields)) {
    if (!csl[field]) continue;
    const data = field === "author" ? Hm(csl) : field === "issued" ? Bl(csl) : field === "type" ? Uq[csl.type] ?? csl.type : csl[field];
    list.append(Po("dt", label), Po("dd", String(data)));
  }
  return list;
}

function toolkitReferencePdfSearch() {
  if (!Ah()?.attachment) return;
  const source = toolkitReferenceSearchSource();
  return toolkitReferenceSearchRun("pdf", source, 20000, async (signal, stage) => {
    stage("PDF-Anhang wird gelesen …");
    const blob = await M2(source.id);
    signal.throwIfAborted();
    if (!blob) return {message: "Die lokale PDF-Dateikopie wurde nicht gefunden."};
    const file = new File([blob], source.attachment.name, {type: "application/pdf"});
    const {csl} = await vtn(file, signal);
    signal.throwIfAborted();
    stage("Publikationsangaben aus dem PDF werden abgeglichen …");
    const incoming = ZE(csl, source.id);
    const knownDoi = toolkitReferenceFieldIdentifier("DOI", source.csl.DOI ?? "");
    const incomingDoi = toolkitReferenceFieldIdentifier("DOI", incoming.DOI ?? "");
    const knownIsbn = toolkitReferenceFieldIdentifier("ISBN", source.csl.ISBN ?? "");
    const incomingIsbn = toolkitReferenceFieldIdentifier("ISBN", incoming.ISBN ?? "");
    if (knownDoi && incomingDoi && knownDoi.key !== incomingDoi.key ||
        knownIsbn && incomingIsbn && knownIsbn.key !== incomingIsbn.key) {
      return {message: "Die Kennung im PDF weicht von dieser Quelle ab. Prüfe, ob das PDF zur Quelle gehört."};
    }
    if (incoming.DOI && !incomingDoi) delete incoming.DOI;
    if (incoming.ISBN && !incomingIsbn) delete incoming.ISBN;
    const url = toolkitReferenceVerifyUrl(incoming.URL)?.url.href;
    if (url) incoming.URL = url;
    else delete incoming.URL;
    if (p6(incoming.title) === p6(Dk(file.name))) delete incoming.title;
    const merged = cEe(source.csl, incoming);
    const changes = Object.fromEntries(Object.keys(toolkitReferencePdfFields).flatMap(field =>
      merged[field] && merged[field] !== source.csl[field] ? [[field, merged[field]]] : []));
    if (!Object.keys(changes).length) return {message: "Im PDF-Anhang wurden keine ergänzenden Publikationsangaben gefunden."};
    return {matches: [{csl: changes, url, evidenceTitle: source.attachment.name, certainty: "review"}],
      message: "Das PDF enthält ergänzende Angaben. Prüfe sie vor der Übernahme."};
  });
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
  const finder = Ne("refs-source-finder");
  finder.onclick = () => toolkitReferenceFinderToggle(finder.getAttribute("aria-expanded") !== "true");
  Ne("refs-source-finder-panel").addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitReferenceFinderToggle(false, true);
  });
  for (const [kind, start] of Object.entries({ai: toolkitReferenceSearchStart, identifier: toolkitReferenceIdentifierSearch, pdf: toolkitReferencePdfSearch})) {
    Ne(toolkitReferenceSearchActions[kind][0]).onclick = () => {
      const request = toolkitReferenceSearchState.request;
      if (request?.kind === kind) request.controller.abort();
      else if (!request) start();
    };
  }
  const sourceForm = Ne("refs-form");
  for (const link of sourceForm.querySelectorAll("[data-refs-open-link]")) {
    sourceForm.elements[link.dataset.refsOpenLink].addEventListener("dblclick", event => {
      if (event.button !== 0 || !link.hasAttribute("href")) return;
      event.preventDefault();
      link.click();
    });
  }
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
    if (!undo || (undo.draftOnly ? li !== undo.written || el !== undo.detailsChanged : _n(undo.written.id) !== undo.written || el)) {
      toolkitReferenceSearchResultsClear();
      toolkitReferenceSearchStatus("Die Quelle wurde seit der Übernahme geändert.");
      return;
    }
    origin.disabled = true;
    try {
      if (undo.draftOnly) li = undo.before;
      else if (undo.isNew) await aEe(undo.written.id);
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
      const control = Ne(toolkitReferenceSearchActions[undo.kind][0]);
      (control.disabled ? finder : control).focus();
    } catch { toolkitReferenceSearchStatus("Die vorherigen Angaben konnten nicht gespeichert werden."); }
    finally { origin.disabled = false; }
  };
}
