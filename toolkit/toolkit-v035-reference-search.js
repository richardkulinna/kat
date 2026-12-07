const toolkitReferenceSearchPreferences = "kulinna-references-ai-preferences-v1";
const toolkitReferenceSearchKey = "kulinna-references-openai-key-v1";
const toolkitReferenceSearchState = {id: null, request: null, undo: null, config: null, completedFingerprint: ""};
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

function toolkitReferenceSearchStatus(message, tone = "neutral", searchComplete = false) {
  const status = Ne("refs-research-status");
  status.textContent = message;
  status.dataset.tone = tone;
  const progress = Ne("refs-research-progress-wrap");
  progress.dataset.tone = tone;
  progress.hidden = !searchComplete && tone !== "working";
  if (searchComplete) {
    Ne("refs-research-progress").value = 100;
    Ne("refs-research-progress-label").textContent = "Suche abgeschlossen · 100 %";
  }
}

let toolkitReferencePreviousSlowdown = 0;

function toolkitReferenceSearchProgress(update, signal) {
  const ceilings = {prepare: 14, registry: 39, pdf: 50, pdfRegistry: 59, commons: 68, ai: 94, verify: 99};
  const previous = toolkitReferencePreviousSlowdown;
  const sampled = 70 + Math.floor(Math.random() * (previous ? 15 : 16));
  const slowdown = previous && sampled >= previous ? sampled + 1 : sampled;
  toolkitReferencePreviousSlowdown = slowdown;
  let phase = "prepare";
  let value = 0;
  let timer = null;
  let stopped = false;
  const researching = () => phase === "ai" || phase === "verify";
  const slow = () => researching() && value >= slowdown;
  const ceiling = () => researching() && value < slowdown ? slowdown : ceilings[phase];

  function schedule() {
    if (stopped || timer !== null || value >= ceiling()) return;
    timer = setTimeout(() => {
      timer = null;
      value = Math.min(ceiling(), value + (slow() ? 1 : 4));
      update(value);
      schedule();
    }, slow() ? 720 : 125);
  }
  function stop() {
    stopped = true;
    clearTimeout(timer);
    timer = null;
    signal.removeEventListener("abort", stop);
  }

  update(value);
  if (signal.aborted) stop();
  else signal.addEventListener("abort", stop, {once: true});
  return {
    stage(next) {
      phase = next;
      schedule();
    },
    stop,
  };
}

function toolkitReferenceSearchResultsClear() {
  const candidates = Ne("refs-research-candidates");
  candidates.replaceChildren();
  candidates.hidden = true;
  Ne("refs-research-next").hidden = true;
  Ne("refs-research-result").hidden = true;
  Ne("refs-research-original").removeAttribute("href");
  toolkitReferenceSearchState.undo = null;
}

function toolkitReferenceFinderToggle(open, restoreFocus = false) {
  const button = Ne("refs-source-finder");
  button.setAttribute("aria-expanded", String(open));
  Ne("refs-source-finder-panel").hidden = !open;
  if (!open) toolkitReferenceSearchState.request?.controller.abort();
  toolkitReferenceSearchControls();
  if (restoreFocus) button.focus({preventScroll: true});
}

function toolkitReferenceSearchSelection(id) {
  const state = toolkitReferenceSearchState;
  if ((id ?? null) === state.id) return;
  state.id = id ?? null;
  state.request?.controller.abort();
  state.request = null;
  state.completedFingerprint = "";
  Ne("refs-research-hints").value = "";
  toolkitReferenceSearchResultsClear();
  toolkitReferenceSearchStatus("");
  toolkitReferenceFinderToggle(false);
}

function toolkitReferenceFieldIdentifier(field, value) {
  const url = toolkitReferenceVerifyUrl(value)?.url;
  if (field === "URL") return toolkitReferenceVerifyIdAtUrl(url);
  const kind = field.toLowerCase();
  const linked = toolkitReferenceVerifyIdAtUrl(url);
  return toolkitReferenceVerifyIdentifier(kind, value) ?? (linked?.kind === kind ? linked : null);
}

function toolkitReferenceSearchControls() {
  const working = !!toolkitReferenceSearchState.request;
  const button = Ne("refs-source-finder");
  const open = button.getAttribute("aria-expanded") === "true";
  const mode = working ? "running" : open ? "open" : "closed";
  if (button.dataset.mode !== mode) {
    button.dataset.mode = mode;
    toolkitSetMenuTrigger(button, {
      icon: open || working ? "x" : "search",
      text: working ? "Abbrechen" : open ? "Schließen" : "Quellenfinder",
      label: working ? "Suche abbrechen" : open ? "Quellenfinder schließen" : "Quellenfinder",
      reserve: "Quellenfinder",
    });
  }
  Ne("refs-image-review").disabled = working;
  Ne("refs-research-options").disabled = working;
  const form = Ne("refs-form");
  for (const link of form.querySelectorAll("[data-refs-open-link]")) {
    const field = link.dataset.refsOpenLink;
    const value = form.elements[field].value;
    const identity = field === "URL" ? null : toolkitReferenceFieldIdentifier(field, value);
    const href = identity ? toolkitReferenceVerifyRegistryUrl(identity) : field === "URL" ? toolkitReferenceVerifyUrl(value)?.url.href : "";
    link.hidden = !href;
    if (href) link.href = href;
    else link.removeAttribute("href");
  }
}

function toolkitReferenceSearchFingerprint() {
  return JSON.stringify([Array.from(new FormData(Ne("refs-form"))), Ne("refs-notes-text").value, Ne("refs-research-hints").value]);
}

function toolkitReferenceSearchSource() {
  const source = Ah();
  const draft = qZ();
  const authors = Ne("refs-form").elements.namedItem("authors");
  if (source?.csl.author && authors.value === Otn(source)) draft.csl.author = source.csl.author;
  return draft;
}

function toolkitReferenceFinderContext(source, config, clues, pdf) {
  const context = {csl: {...source.csl}};
  delete context.csl.id;
  const notes = config.notes ? Ne("refs-notes-text").value.trim() : "";
  const description = [clues, notes].filter(Boolean).join("\n");
  if (description) context.description = description.slice(0, 1800);
  const attachmentName = source.attachment?.name || source.htmlItem?.title;
  if (attachmentName) context.attachmentName = attachmentName;
  if (pdf) {
    const {info, metadata, lines, csl} = pdf;
    const hints = [metadata?.get("dc:title"), info?.Title, info?.Author, metadata?.get("prism:doi"), metadata?.get("dc:identifier")];
    context.fileHints = csl;
    context.attachmentExcerpt = [...hints.filter(value => typeof value === "string"), ...lines.slice(0, 22)].join("\n").trim().slice(0, 2200);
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
    toolkitReferenceSearchStatus("Die Quelle wurde geändert. Starte die Suche mit den aktuellen Angaben erneut.", "negative");
    return false;
  }
  return true;
}

async function toolkitReferenceSearchApply(request, candidate) {
  if (!toolkitReferenceSearchCurrent(request)) return;
  const current = toolkitReferenceSearchSource();
  const isNew = !_n(current.id);
  const detailsChanged = el;
  const draftOnly = candidate.origin !== "ai" && !!li;
  const csl = typeof toolkitReferenceMergeCsl === "function" ? toolkitReferenceMergeCsl(current.csl, candidate) : {...current.csl, ...candidate.csl};
  const merged = _s({...current, csl, ...(candidate.credit && {credit: candidate.credit})});
  if (!merged.csl.title) {
    toolkitReferenceSearchStatus("Ergänze zuerst einen Titel für diese Quelle.", "negative");
    return;
  }
  try {
    if (draftOnly) li = merged;
    else await dl(merged);
  } catch {
    toolkitReferenceSearchStatus("Die Angaben konnten nicht gespeichert werden. Versuche es erneut.", "negative");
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
  state.undo = {before: current, written: merged, isNew, detailsChanged, draftOnly};
  state.completedFingerprint = toolkitReferenceSearchFingerprint();
  const link = Ne("refs-research-original");
  const url = toolkitReferenceFinderLink(candidate);
  link.hidden = !url;
  if (url) toolkitReferenceSearchAnchor(link, {url});
  Ne("refs-research-result").hidden = false;
  toolkitReferenceSearchStatus(draftOnly ? "Quelle in den Entwurf übernommen." : "Quelle übernommen und gespeichert.", "success");
  if (!draftOnly) document.dispatchEvent(new CustomEvent("kulinna:source-saved", {detail: {id: merged.id}}));
}

function toolkitReferenceFinderLink(candidate) {
  const doi = toolkitReferenceVerifyIdentifier("doi", candidate.csl.DOI);
  if (doi) return toolkitReferenceVerifyRegistryUrl(doi);
  return toolkitReferenceVerifyUrl(candidate.url || candidate.csl.URL)?.url.href || "";
}

const toolkitReferenceFinderFields = {
  type: "Typ", author: "Verfasser", editor: "Herausgeber", translator: "Übersetzung", issued: "Erscheinungsdatum",
  "container-title": "Publikation", publisher: "Verlag", edition: "Auflage", volume: "Band", issue: "Ausgabe", page: "Seiten",
  DOI: "DOI", ISBN: "ISBN", ISSN: "ISSN", URL: "URL", language: "Sprache", license: "Lizenz", abstract: "Zusammenfassung",
};

function toolkitReferenceFinderPreview(csl, url) {
  const list = Po("dl", "", "refs-research-changes");
  for (const [field, label] of Object.entries(toolkitReferenceFinderFields)) {
    if (!csl[field] || field === "URL" && url === csl.URL) continue;
    const data = field === "issued" ? csl.issued?.["date-parts"]?.[0]?.join("-") : field === "type" ? Uq[csl.type] ?? csl.type :
      ["author", "editor", "translator"].includes(field) ? Hm({author: csl[field]}) : csl[field];
    if (data) list.append(Po("dt", label), Po("dd", String(data).slice(0, 320)));
  }
  return list;
}

function toolkitReferenceSearchChoices(request, matches, message) {
  const list = Ne("refs-research-candidates");
  const origins = {identifier: "Registereintrag", pdf: "PDF-Anhang", image: "Identische Datei auf Wikimedia Commons", ai: "Websuche"};
  for (const candidate of matches) {
    const row = document.createElement("li");
    const csl = candidate.csl;
    const url = toolkitReferenceFinderLink(candidate);
    const hostname = url ? new URL(url).hostname : "";
    const title = csl.title || candidate.evidenceTitle || hostname || "Publikationsangaben";
    const identity = csl.DOI || csl.ISBN || (url && new URL(url).pathname.slice(0, 100));
    const titleLink = Po(url ? "a" : "strong", title);
    if (url) {
      titleLink.target = "_blank";
      titleLink.rel = "noopener noreferrer";
      titleLink.referrerPolicy = "no-referrer";
      toolkitReferenceSearchAnchor(titleLink, {url});
    }
    const origin = candidate.provider || origins[candidate.origin];
    if (origin) row.append(Po("small", origin, "refs-research-source-label"));
    row.append(titleLink, toolkitReferenceFinderPreview(csl, url));
    const metadataSource = toolkitReferenceVerifyUrl(candidate.metadataSource)?.url.href;
    if (metadataSource && metadataSource !== url) row.append(toolkitReferenceFinderExternalLink("Metadatenquelle öffnen", metadataSource));
    const license = toolkitReferenceVerifyUrl(candidate.credit?.licenseUrl)?.url.href;
    if (license) row.append(toolkitReferenceFinderExternalLink("Bildlizenz öffnen", license));
    const use = Po("button", "", "primary");
    use.type = "button";
    use.append(kv("check"), Po("span", "Quelle übernehmen"));
    use.setAttribute("aria-label", `Quelle übernehmen für „${title}“${identity ? ` (${identity})` : ""}`);
    use.addEventListener("click", async () => {
      const buttons = list.querySelectorAll("button");
      buttons.forEach(button => { button.disabled = true; });
      try { await toolkitReferenceSearchApply(request, candidate); }
      finally { buttons.forEach(button => { button.disabled = false; }); }
    });
    row.append(use);
    list.append(row);
  }
  list.hidden = false;
  toolkitReferenceSearchStatus(message, "success", true);
}

function toolkitReferenceFinderExternalLink(label, url) {
  const link = Po("a", label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.referrerPolicy = "no-referrer";
  return link;
}

function toolkitReferenceFinderNext(source, message, tone = "negative", searchComplete = false) {
  const csl = source.csl;
  const query = [csl.title, Hm(csl)].filter(Boolean).join(" ").slice(0, 280);
  const links = [];
  const known = toolkitReferenceFinderLink({csl});
  if (known) links.push(["Hinterlegte Fundstelle öffnen", known]);
  if (source.thumbnail) {
    if (query) links.push(["Wikimedia Commons durchsuchen", "https://commons.wikimedia.org/w/index.php?search=" + encodeURIComponent(query)]);
  } else if (query && csl.type === "book") {
    links.push(["Open Library durchsuchen", "https://openlibrary.org/search?q=" + encodeURIComponent(query)]);
  } else if (query) {
    links.push(["Google Scholar durchsuchen", "https://scholar.google.com/scholar?q=" + encodeURIComponent(query)]);
    links.push(["Crossref-Suche öffnen", "https://search.crossref.org/?q=" + encodeURIComponent(query)]);
  }
  Ne("refs-research-links").replaceChildren(...links.map(([label, url]) => {
    const row = Po("li");
    row.append(toolkitReferenceFinderExternalLink(label, url));
    return row;
  }));
  Ne("refs-research-links").hidden = !links.length;
  Ne("refs-research-next").hidden = false;
  toolkitReferenceSearchStatus(message, tone, searchComplete);
}

function toolkitReferenceFinderIdentifiers(csl, clues = "") {
  const items = [
    toolkitReferenceFieldIdentifier("DOI", csl.DOI ?? ""),
    toolkitReferenceFieldIdentifier("ISBN", csl.ISBN ?? ""),
    toolkitReferenceFieldIdentifier("URL", csl.URL ?? ""),
  ];
  if (clues) items.push(toolkitReferenceVerifyIdentifier("doi", VB(clues)), toolkitReferenceVerifyIdentifier("isbn", RZ(clues)),
    toolkitReferenceFieldIdentifier("URL", clues));
  return [...new Map(items.filter(Boolean).map(entry => [entry.key, entry])).values()];
}

async function toolkitReferenceFinderRegistry(entries, signal, stage, phase) {
  const matches = [];
  for (const entry of entries) {
    stage("Kennung wird bei " + entry.provider + " geprüft …", phase);
    let csl;
    try {
      const limit = AbortSignal.any([signal, AbortSignal.timeout(7000)]);
      csl = toolkitReferenceVerifyCsl(await Sat({key: entry.identifier, provider: entry.provider}, limit), entry);
    } catch { signal.throwIfAborted(); }
    let provider = entry.provider;
    if (!csl && entry.kind === "doi") {
      provider = "DataCite";
      stage("DOI wird bei DataCite geprüft …", phase);
      try {
        csl = toolkitReferenceVerifyCsl(await toolkitReferenceVerifyDataCite(entry, signal), entry);
      } catch { signal.throwIfAborted(); }
    }
    if (csl) matches.push({csl, url: toolkitReferenceVerifyRegistryUrl(entry), origin: "identifier", provider,
      authoritative: true, certainty: "verified"});
  }
  return matches;
}

async function toolkitReferenceFinderPdf(source, signal, stage) {
  stage("PDF-Anhang wird auf diesem Gerät gelesen …", "pdf");
  const blob = await M2(source.id);
  signal.throwIfAborted();
  if (!blob) return null;
  const file = new File([blob], source.attachment.name, {type: "application/pdf"});
  let extracted;
  const {csl} = await vtn(file, signal, details => { extracted = details; });
  signal.throwIfAborted();
  const incoming = ZE(csl, source.id);
  const existing = toolkitReferenceFinderIdentifiers(source.csl);
  const found = toolkitReferenceFinderIdentifiers(incoming);
  if (found.some(entry => existing.some(known => known.kind === entry.kind && known.key !== entry.key))) return {conflict: true};
  const doi = found.find(entry => entry.kind === "doi");
  const isbn = found.find(entry => entry.kind === "isbn");
  if (doi) incoming.DOI = doi.identifier;
  else delete incoming.DOI;
  if (isbn) incoming.ISBN = isbn.identifier;
  else delete incoming.ISBN;
  const url = toolkitReferenceVerifyUrl(incoming.URL)?.url.href;
  if (url) incoming.URL = url;
  else delete incoming.URL;
  if (p6(incoming.title) === p6(Dk(file.name))) delete incoming.title;
  const merged = cEe(source.csl, incoming);
  if (doi || isbn) merged.type = doi ? "article-journal" : "book";
  const changes = Object.fromEntries(Object.keys(toolkitReferenceFinderFields).concat("title").flatMap(field =>
    merged[field] && merged[field] !== source.csl[field] ? [[field, merged[field]]] : []));
  const usable = changes.DOI || changes.ISBN || changes.URL ||
    (changes.title || source.csl.title) && (changes.author?.length || changes.issued || changes["container-title"] || changes.publisher);
  const proposal = usable ? {csl: changes, url, evidenceTitle: source.attachment.name, origin: "pdf", certainty: "review"} : null;
  return {...extracted, csl: incoming, identifiers: found.filter(entry => !existing.some(known => known.key === entry.key)), proposal};
}

async function toolkitReferenceFind(source, config, clues, signal, stage) {
  const entries = toolkitReferenceFinderIdentifiers(source.csl, clues);
  const identifiers = await toolkitReferenceFinderRegistry(entries, signal, stage, "registry");
  if (identifiers.length) return {matches: identifiers, message: "Registereintrag gefunden. Prüfe die Angaben vor der Übernahme."};

  let pdf;
  if (source.attachment) {
    try { pdf = await toolkitReferenceFinderPdf(source, signal, stage); }
    catch { signal.throwIfAborted(); }
    if (pdf?.identifiers?.length) {
      const matched = await toolkitReferenceFinderRegistry(pdf.identifiers, signal, stage, "pdfRegistry");
      if (matched.length) return {matches: matched, message: "Kennung aus dem PDF im Register gefunden. Prüfe die Angaben vor der Übernahme."};
    }
    if (pdf?.proposal) return {matches: [pdf.proposal], message: "Ergänzende Angaben aus dem PDF gefunden. Prüfe sie vor der Übernahme."};
  }

  let commonsMessage = "";
  if (source.thumbnail && source.imageIdentity) {
    stage("Wikimedia Commons prüft die Dateikennung …", "commons");
    try {
      const limit = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
      const {state, credit} = await Jq(source.imageIdentity.sha1, source.imageIdentity.size, limit);
      signal.throwIfAborted();
      if (state === "matched" && credit?.sourceUrl) {
        if (source.credit?.author && credit.author && p6(source.credit.author) !== p6(credit.author)) commonsMessage = cx.conflict;
        else return {matches: [{...UB(credit, source.csl.title), url: credit.sourceUrl, origin: "image", certainty: "verified"}],
          message: "Identische Bilddatei gefunden. Prüfe den Bildnachweis vor der Übernahme."};
      } else commonsMessage = cx[state] || "Commons hat keine verwendbare Fundstelle geliefert.";
    } catch { signal.throwIfAborted(); commonsMessage = cx.error; }
  }
  signal.throwIfAborted();
  const context = toolkitReferenceFinderContext(source, config, clues, pdf?.conflict ? null : pdf);
  const hasClue = Object.entries(context.csl).some(([field, value]) => field !== "type" && (Array.isArray(value) ? value.length : value)) ||
    context.attachmentName || context.description || context.attachmentExcerpt;
  const extra = pdf?.conflict ? "Die Kennung im PDF weicht von dieser Quelle ab." : commonsMessage;
  if (!hasClue) return {needsInput: true, message: "Ergänze einen Titel, eine DOI, eine ISBN oder einen Link und suche erneut."};
  if (!config.apiKey) {
    const checkedLocally = entries.length || source.attachment || (source.thumbnail && source.imageIdentity);
    const reason = checkedLocally ? "Bei den ersten Prüfungen wurde keine Fundstelle gefunden." : "";
    return {needsInput: !checkedLocally, message: [extra, reason,
      "Für die KI-Suche kannst du einen OpenAI-Schlüssel einrichten."].filter(Boolean).join(" ")};
  }

  stage("KI sucht nach dem Original im Web …", "ai");
  const results = await toolkitReferenceWebSearch({apiKey: config.apiKey, model: config.model, context, signal});
  stage("Fundstellen werden geprüft …", "verify");
  const verified = await toolkitVerifyReferenceCandidates({context, results, signal,
    lookupIdentifier: ({identifier, provider}, lookupSignal) => Sat({key: identifier, provider}, lookupSignal)});
  if (verified.length) return {matches: verified.map(candidate => ({...candidate, origin: "ai"})),
    message: verified.length > 1 ? "Mögliche Originale gefunden. Prüfe die richtige Fundstelle." : "Eine mögliche Fundstelle gefunden. Prüfe die Angaben vor der Übernahme."};
  return {message: [extra, "Keine belegte Originalquelle gefunden. Ergänze einen Hinweis oder prüfe die folgenden Links."].filter(Boolean).join(" ")};
}

async function toolkitReferenceSearchStart() {
  const state = toolkitReferenceSearchState;
  if (state.request || !Ah()) return;
  const source = toolkitReferenceSearchSource();
  const config = toolkitReferenceSearchConfig();
  const clues = Ne("refs-research-hints").value.trim();
  const controller = new AbortController();
  const autosaveFingerprint = JSON.stringify(_s({...source, notes: Ne("refs-notes-text").value}));
  const request = {source, controller, saved: _n(source.id), fingerprint: toolkitReferenceSearchFingerprint(), autosaveFingerprint};
  state.request = request;
  toolkitReferenceSearchResultsClear();
  toolkitReferenceSearchControls();
  const progress = Ne("refs-research-progress");
  const label = Ne("refs-research-progress-label");
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(110000)]);
  const meter = toolkitReferenceSearchProgress(value => {
    progress.value = value;
    label.textContent = "Fortschritt geschätzt · " + value + " %";
  }, signal);
  function stage(message, phase) {
    if (state.request !== request || signal.aborted) return;
    meter.stage(phase);
    toolkitReferenceSearchStatus(message, "working");
  }
  stage("Quellenangaben werden geprüft …", "prepare");
  try {
    const result = await toolkitReferenceFind(source, config, clues, signal, stage);
    signal.throwIfAborted();
    if (state.request !== request || !toolkitReferenceSearchCurrent(request)) return;
    state.completedFingerprint = request.fingerprint;
    if (result.matches?.length) toolkitReferenceSearchChoices(request, result.matches, result.message);
    else toolkitReferenceFinderNext(source, result.message, "negative", !result.needsInput);
  } catch (error) {
    if (state.request !== request) return;
    state.completedFingerprint = request.fingerprint;
    if (controller.signal.aborted) toolkitReferenceFinderNext(source, "Suche abgebrochen.", "neutral");
    else if (error?.name === "TimeoutError") toolkitReferenceFinderNext(source, "Die Suche dauert zu lange. Versuche es erneut.");
    else toolkitReferenceFinderNext(source, error?.message || "Die Quelle konnte nicht geprüft werden.");
  } finally {
    meter.stop();
    if (state.request === request) {
      state.request = null;
      toolkitReferenceSearchControls();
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
  form.elements.remember.closest("label").hidden = !config.apiKey;
  form.elements.notes.checked = config.notes;
  Ne("refs-research-key-confirm").hidden = true;
  Ne("refs-research-key-actions").hidden = false;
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
  toolkitReferenceSearchControls();
  finder.onclick = () => {
    const request = toolkitReferenceSearchState.request;
    if (request) {
      request.controller.abort();
      return;
    }
    const open = finder.getAttribute("aria-expanded") !== "true";
    toolkitReferenceFinderToggle(open);
    if (open && toolkitReferenceSearchState.completedFingerprint !== toolkitReferenceSearchFingerprint()) toolkitReferenceSearchStart();
  };
  Ne("refs-research").addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || Ne("refs-source-finder-panel").hidden) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitReferenceFinderToggle(false, true);
  });
  Ne("refs-research-search").onclick = toolkitReferenceSearchStart;
  Ne("refs-research-hints").addEventListener("input", event => event.stopPropagation());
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
  const confirmation = Ne("refs-research-key-confirm");
  const keyActions = Ne("refs-research-key-actions");
  const rememberNew = form.elements.rememberNew;
  let pending;
  function showKeyConfirmation(open) {
    confirmation.hidden = !open;
    keyActions.hidden = open;
    for (const field of [key, model, form.elements.remember, form.elements.notes]) field.disabled = open;
  }
  function saveSettings(config) {
    const saved = toolkitReferenceSearchPersist(config);
    dialog.close();
    const next = Ne("refs-research-next");
    const message = saved ? "KI-Quellensuche eingerichtet. Starte die Suche erneut." : "KI-Quellensuche ist für dieses Fenster aktiv.";
    if (next.hidden && Ne("refs-research-result").hidden && Ne("refs-research-candidates").hidden && Ah()) {
      toolkitReferenceFinderNext(toolkitReferenceSearchSource(), message, "neutral");
    }
    else toolkitReferenceSearchStatus(message);
  }
  dialog.addEventListener("close", () => { pending = undefined; showKeyConfirmation(false); });
  Ne("refs-research-key-back").onclick = () => {
    pending = undefined;
    showKeyConfirmation(false);
    key.focus();
  };
  Ne("refs-research-key-remember").onclick = () => {
    if (pending) saveSettings({...pending, remember: rememberNew.checked});
  };
  Ne("refs-research-remove-key").onclick = () => {
    const saved = toolkitReferenceSearchPersist({...toolkitReferenceSearchConfig(), apiKey: "", remember: false});
    key.value = "";
    key.setCustomValidity("");
    key.placeholder = "sk-…";
    key.required = true;
    form.elements.remember.checked = false;
    form.elements.remember.closest("label").hidden = true;
    Ne("refs-research-remove-key").hidden = true;
    Ne("refs-research-options-status").textContent = saved ? "API-Schlüssel entfernt." : "Der aktive Schlüssel wurde entfernt. Der Gerätespeicher ist gerade nicht verfügbar.";
    key.focus();
  };
  for (const field of [key, model]) field.addEventListener("input", () => field.setCustomValidity(""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (pending) return;
    const existing = toolkitReferenceSearchConfig();
    const apiKey = key.value.trim() || existing.apiKey;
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
    const config = {apiKey, model: model.value.trim(), notes: form.elements.notes.checked, remember: form.elements.remember.checked};
    if (apiKey !== existing.apiKey) {
      pending = config;
      rememberNew.checked = true;
      showKeyConfirmation(true);
      rememberNew.focus();
      return;
    }
    saveSettings(config);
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
      else await dl(_s({...undo.written, csl: undo.before.csl, credit: undo.before.credit}));
      if (state.undo !== undo) return;
      if (undo.isNew) {
        li = undo.before;
        vi = null;
        el = undo.detailsChanged;
      }
      toolkitReferenceSearchResultsClear();
      xh();
      $l();
      state.completedFingerprint = toolkitReferenceSearchFingerprint();
      toolkitReferenceSearchStatus("Vorherige Publikationsangaben wiederhergestellt.", "success");
      finder.focus();
    } catch { toolkitReferenceSearchStatus("Die vorherigen Angaben konnten nicht gespeichert werden."); }
    finally { origin.disabled = false; }
  };
}
