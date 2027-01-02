const toolkitSpellDictionaryPrefix = "kulinna.toolkit.personal-dictionary.v1.";
const toolkitSpellPersonalWords = new Set();
const toolkitSpellDocumentExceptions = new Map();
const toolkitSpellFieldExceptions = new WeakMap();
const toolkitSpellPanels = new Map();
let toolkitSpellRecentField;

function toolkitSpellWordKey(word) {
  return word.trim().normalize("NFC").replaceAll("’", "'");
}

function toolkitSpellPersonalKey(word) {
  const key = toolkitSpellWordKey(word);
  return /^(?:\p{L}\p{M}*)+(?:'(?:\p{L}\p{M}*)+)?$/u.test(key) && key.length >= 2 && key.length <= 48 ? key : "";
}

function toolkitSpellOwnWord(word) {
  const key = toolkitSpellWordKey(word);
  if (toolkitSpellPersonalWords.has(key)) return true;
  const lower = key.toLowerCase();
  return key === lower[0]?.toUpperCase() + lower.slice(1) && toolkitSpellPersonalWords.has(lower);
}

function toolkitSpellScope(area) {
  const record = area === "references" ? Ah() : Ls[area]?.documents().find(item => item.active);
  return record?.id ? `${toolkitIsolationPrefix()}:${area}:${record.id}` : null;
}

function toolkitSpellExceptionKey(token) {
  return token.rule ? `${token.rule}:${toolkitSpellWordKey(token.word).toLowerCase()}` : toolkitSpellWordKey(token.word);
}

function toolkitSpellExceptions(scope, create = false) {
  if (!scope) return null;
  if (create && !toolkitSpellDocumentExceptions.has(scope)) {
    toolkitSpellDocumentExceptions.set(scope, {once: [], all: new Set(), fields: new WeakMap()});
  }
  return toolkitSpellDocumentExceptions.get(scope);
}

function toolkitSpellProofLocation(area, source, token, cache) {
  if (source.field) return {text: source.text, start: token.from};
  if (area === "text" && nt && Number.isInteger(source.offset)) {
    cache.code ??= zn.state.doc.toString();
    const start = source.offset + token.from;
    if (cache.code.slice(start, start + token.word.length) === token.word) return {text: cache.code, start};
  }
  if (area === "writer" && De?.editor?.view.dom.contains(source.block)) {
    const point = toolkitSpellPoint(source.nodes, token.from, false);
    if (!point || !point[0].isConnected || source.nodes.some(part => part.node.data !== part.source)) return null;
    const {view} = De.editor;
    cache.writer ??= toolkitCommentWriterText(view.state.doc);
    const start = toolkitCommentWriterText(view.state.doc, view.posAtDOM(...point)).length;
    if (cache.writer.slice(start, start + token.word.length) === token.word) return {text: cache.writer, start};
  }
  return null;
}

function toolkitSpellHiddenIssue(snapshot, source, token, cache) {
  if (!token.rule && toolkitSpellOwnWord(token.word)) return true;
  const exceptions = toolkitSpellExceptions(snapshot.scope);
  const key = toolkitSpellExceptionKey(token);
  if (exceptions?.all.has(key)) return true;
  const once = source.field ? (snapshot.scope ? exceptions?.fields : toolkitSpellFieldExceptions)?.get(source.field) : exceptions?.once;
  if (!once?.length) return false;
  const candidates = once.filter(entry => entry.key === key);
  if (!candidates.length) return false;
  const where = toolkitSpellProofLocation(snapshot.area, source, token, cache);
  return where && candidates.some(entry => toolkitCommentMatchText(where.text, entry.anchor) === where.start);
}

function toolkitSpellIgnoreIssue(target, area, scope, all = false) {
  if (!target.valid()) return;
  const {source, token} = target;
  const key = toolkitSpellExceptionKey(token);
  if (all) toolkitSpellExceptions(scope, true)?.all.add(key);
  else {
    const where = toolkitSpellProofLocation(area, source, token, {});
    const anchor = where && toolkitCommentTextTarget(where.text, where.start, where.start + token.word.length);
    if (!anchor) return;
    if (source.field) {
      const documentExceptions = toolkitSpellExceptions(scope, true);
      if (documentExceptions) documentExceptions.hasField = true;
      const fields = documentExceptions?.fields ?? toolkitSpellFieldExceptions;
      if (!fields.has(source.field)) fields.set(source.field, []);
      fields.get(source.field).push({key, anchor});
    } else toolkitSpellExceptions(scope, true)?.once.push({key, anchor});
  }
  toolkitSpellRefresh();
}

function toolkitSpellRememberWord(word, keep) {
  const key = toolkitSpellPersonalKey(word);
  if (!key) return false;
  if (keep) toolkitSpellPersonalWords.add(key);
  else toolkitSpellPersonalWords.delete(key);
  let saved = true;
  try {
    const storage = toolkitSpellDictionaryPrefix + encodeURIComponent(key);
    if (keep) localStorage.setItem(storage, "1");
    else localStorage.removeItem(storage);
  } catch { saved = false; }
  toolkitSpellRenderDictionary(key);
  toolkitSpellRefresh();
  return saved;
}

function toolkitSpellDictionaryStatus(message) {
  const status = document.getElementById("toolkit-spell-personal-status");
  if (status) status.textContent = message;
}

function toolkitSpellRenderDictionary(selected) {
  const list = document.getElementById("toolkit-spell-personal-list");
  if (!list) return;
  const prior = selected ?? list.value;
  list.replaceChildren(...[...toolkitSpellPersonalWords].sort((a, b) => a.localeCompare(b, "de")).map(word => new Option(word, word)));
  list.value = prior;
  document.getElementById("toolkit-spell-personal-remove").disabled = !list.value;
  document.getElementById("toolkit-spell-personal-empty").hidden = toolkitSpellPersonalWords.size > 0;
}

function toolkitInstallProofing() {
  const input = document.getElementById("toolkit-spell-personal-input");
  const list = document.getElementById("toolkit-spell-personal-list");
  const remove = document.getElementById("toolkit-spell-personal-remove");
  function readDictionary() {
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key?.startsWith(toolkitSpellDictionaryPrefix)) continue;
        const word = toolkitSpellPersonalKey(decodeURIComponent(key.slice(toolkitSpellDictionaryPrefix.length)));
        if (word && localStorage.getItem(key) === "1") toolkitSpellPersonalWords.add(word);
      }
    } catch { /* The same-session dictionary remains usable without local storage. */ }
  }
  function add() {
    const word = toolkitSpellPersonalKey(input.value);
    if (!word) { toolkitSpellDictionaryStatus("Gib ein einzelnes Wort ein."); input.focus(); return; }
    const saved = toolkitSpellRememberWord(word, true);
    input.value = "";
    toolkitSpellDictionaryStatus(saved ? `„${word}“ hinzugefügt.` : `„${word}“ für diese Sitzung aufgenommen.`);
    input.focus();
  }
  document.getElementById("toolkit-spell-personal-add").addEventListener("click", add);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); add(); }
  });
  list.addEventListener("change", () => { remove.disabled = !list.value; });
  remove.addEventListener("click", () => {
    const word = list.value;
    if (!word) return;
    const saved = toolkitSpellRememberWord(word, false);
    toolkitSpellDictionaryStatus(saved ? `„${word}“ entfernt.` : `„${word}“ für diese Sitzung entfernt.`);
    list.focus();
  });
  window.addEventListener("storage", event => {
    if (event.key == null) {
      toolkitSpellPersonalWords.clear();
      readDictionary();
    } else {
      if (!event.key.startsWith(toolkitSpellDictionaryPrefix)) return;
      try {
        const word = toolkitSpellPersonalKey(decodeURIComponent(event.key.slice(toolkitSpellDictionaryPrefix.length)));
        if (word && event.newValue === "1") toolkitSpellPersonalWords.add(word);
        else if (word) toolkitSpellPersonalWords.delete(word);
      } catch { return; }
    }
    toolkitSpellRenderDictionary();
    toolkitSpellSchedule();
  });
  readDictionary();
  toolkitSpellRenderDictionary();
  toolkitInstallSpellReview();
}

function toolkitSpellReviewField(area) {
  const recent = toolkitSpellRecentField;
  if (!recent || recent.area !== area || recent.scope !== toolkitSpellScope(area) || !toolkitSpellPanels.get(area)?.visible()) return null;
  return toolkitSpellField(recent.field);
}

function toolkitSpellReviewTargets(snapshot) {
  const issues = [];
  for (const run of snapshot?.runs ?? []) {
    if (!run.block.isConnected || run.nodes.some(part => part.node.data !== part.source)) continue;
    for (const token of run.tokens) {
      if (!toolkitSpellIsIssue(token)) continue;
      const event = {target: run.block};
      const target = snapshot.area === "text" ? toolkitSpellCodeTarget(run, token, false, event) :
        toolkitSpellWriterTarget(run, token, false, event);
      if (target) issues.push(target);
    }
  }
  if (snapshot?.field && toolkitSpellField(snapshot.field.field) && snapshot.field.field.value === snapshot.field.text) {
    for (const token of snapshot.field.tokens) if (toolkitSpellIsIssue(token)) {
      issues.push(toolkitSpellNativeIssue(snapshot.field, token));
    }
  }
  return issues;
}

function toolkitSpellReviewButton(label, icon, action, text = false) {
  const button = Po("button", "", text ? "" : "toolkit-icon-only");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(kv(icon));
  if (text) button.append(document.createTextNode(label));
  button.addEventListener("click", action);
  return button;
}

function toolkitMountSpellReview(area, container) {
  const pane = Po("div", "", "toolkit-spell-review");
  const navigation = Po("div", "", "toolkit-spell-review-navigation");
  const count = Po("strong");
  count.setAttribute("role", "status");
  count.tabIndex = -1;
  const back = toolkitSpellReviewButton("Vorherige Stelle", "chevron-up", () => step(-1));
  const next = toolkitSpellReviewButton("Nächste Stelle", "chevron-down", () => step(1));
  navigation.append(count, back, next);
  const details = Po("div", "", "toolkit-spell-review-details");
  const word = Po("strong");
  const jump = toolkitSpellReviewButton("Markierte Stelle anzeigen", "map-pin", () => issues[index]?.show());
  const top = Po("div", "", "toolkit-spell-review-issue");
  top.append(word, jump);
  const choices = Po("div", "", "toolkit-spell-review-choices");
  const more = Po("div", "", "toolkit-spell-review-more");
  const snippetLine = Po("small");
  const correction = document.createElement("input");
  correction.type = "text";
  correction.placeholder = "Eigene Korrektur";
  correction.setAttribute("aria-label", correction.placeholder);
  const apply = toolkitSpellReviewButton("Korrigieren", "spell-check", () => {
    const current = issues[index];
    const value = correction.value.trim();
    if (!value || !current?.valid() || current.token.rule) return;
    current.replace(value);
    toolkitSpellSchedule();
  }, true);
  correction.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.isComposing) {event.preventDefault(); apply.click();}
  });
  const manual = Po("div", "", "toolkit-spell-review-more");
  manual.append(correction, apply);
  details.append(top, snippetLine, choices, manual, more);
  const reset = toolkitSpellReviewButton("Ignorierte Stellen zurücksetzen", "rotate-ccw", () => {
    const scope = toolkitSpellScope(area);
    if (scope) toolkitSpellDocumentExceptions.delete(scope);
    else if (toolkitSpellRecentField?.area === area) toolkitSpellFieldExceptions.delete(toolkitSpellRecentField.field);
    toolkitSpellRefresh();
  }, true);
  let whole = false;
  function startFull() {
    whole = true;
    scan.hidden = true;
    count.textContent = "Dokument wird geprüft …";
    toolkitSpellSchedule();
  }
  const scan = toolkitSpellReviewButton("Ganzes Dokument prüfen", "spell-check", startFull, true);
  if (area === "writer") pane.append(scan);
  pane.append(navigation, details, reset);
  container.append(pane);
  let issues = [];
  let index = 0;
  let viewedScope;
  let generation = 0;
  let signature = "";

  function visible() { return pane.isConnected && !pane.closest("[hidden]"); }

  function step(direction) {
    if (!issues.length) return;
    index = (index + direction + issues.length) % issues.length;
    render(true);
    if (area === "writer" && issues[index]?.valid()) issues[index].show();
  }

  function render(force = false) {
    const target = issues[index];
    const scope = toolkitSpellScope(area);
    const exceptions = toolkitSpellExceptions(scope);
    const recent = toolkitSpellRecentField?.area === area && toolkitSpellRecentField.field;
    reset.hidden = !(exceptions?.all.size || exceptions?.once.length || exceptions?.hasField ||
      (!scope && recent && toolkitSpellFieldExceptions.has(recent)));
    back.disabled = next.disabled = issues.length < 2;
    details.hidden = !target;
    if (!target) {
      const hasText = toolkitSpellMarks?.area === area && (toolkitSpellMarks.runs.length || toolkitSpellMarks.field);
      count.textContent = !toolkitSpellOptions.enabled ? "Prüfung deaktiviert." : hasText ? "Keine Auffälligkeiten im geprüften Text." :
        "Wähle ein Dokument oder ein Textfeld.";
      signature = "";
      generation++;
      return;
    }
    count.textContent = `${index + 1} von ${issues.length} · ${target.field ? "Textfeld" : whole ? "Dokument" : "Sichtbarer Text"}`;
    const {token} = target;
    const snippet = target.source.text.slice(Math.max(0, token.from - 35), token.to + 35).trim();
    const nextSignature = [scope, token.rule, token.word, snippet, token.language, index, toolkitSpellOptions.language].join(":");
    if (!force && nextSignature === signature) return;
    signature = nextSignature;
    const cycle = ++generation;
    word.textContent = token.word;
    snippetLine.textContent = snippet;
    manual.hidden = area !== "writer" || !!token.rule;
    correction.value = "";
    jump.title = "Markierte Stelle anzeigen. " + snippet;
    function issueButton(item) {
      return toolkitSpellReviewButton(item.label, item.icon, () => {
        const current = issues[index];
        if (current?.valid()) toolkitSpellIssueItems({target: current, area, scope: toolkitSpellScope(area)})
          .find(next => next.label === item.label)?.action();
      }, true);
    }
    const actions = toolkitSpellIssueItems({target, area, scope});
    more.replaceChildren(...actions.slice(token.rule ? 1 : 0).map(issueButton));
    if (token.rule) {
      choices.replaceChildren(issueButton(actions[0]));
      return;
    }
    choices.replaceChildren(Po("span", "Korrekturen werden gesucht …"));
    void toolkitSpellRequestSuggestions(token.word, toolkitSpellOptions.language, token.language).then(alternatives => {
      if (cycle !== generation || !visible()) return;
      if (!alternatives.length) { choices.replaceChildren(Po("span", "Keine Korrekturvorschläge")); return; }
      choices.replaceChildren(...alternatives.map((choice, rank) => {
        const button = toolkitSpellReviewButton(choice, "spell-check", () => {
          const current = issues[index];
          if (current?.valid() && current.token.word === token.word) current.replace(choice);
          toolkitSpellSchedule();
        }, true);
        button.setAttribute("aria-label", `Durch „${choice}“ ersetzen`);
        if (rank === 0) button.classList.add("primary");
        return button;
      }));
    });
  }

  function update() {
    if (!visible()) return;
    const snapshot = toolkitSpellMarks?.area === area ? toolkitSpellMarks : null;
    if (snapshot?.scope !== viewedScope) { index = 0; viewedScope = snapshot?.scope; }
    issues = toolkitSpellReviewTargets(snapshot);
    index = Math.min(index, Math.max(0, issues.length - 1));
    const focused = document.activeElement;
    const restoreFocus = pane.contains(focused);
    render();
    if (restoreFocus && (!focused.isConnected || focused.closest("[hidden]"))) {
      const label = focused.getAttribute("aria-label");
      const replacement = label && pane.querySelector(`[aria-label="${CSS.escape(label)}"]`);
      (replacement?.getClientRects().length ? replacement : count).focus({preventScroll: true});
    }
  }
  toolkitSpellPanels.set(area, {visible, update, full: () => whole && visible(), startFull});
  requestAnimationFrame(update);
  toolkitSpellSchedule();
}

function toolkitSpellUpdateReview() {
  toolkitSpellPanels.get(document.body.dataset.activeWorkspace)?.update();
}

function toolkitInstallSpellReview() {
  const writerReview = document.getElementById("toolkit-writer-proofing-open");
  writerReview?.addEventListener("click", () => {
    if (toolkitOpenAdvanced("writer", {panel: "proofing", focus: writerReview})) toolkitSpellPanels.get("writer")?.startFull();
  });
  for (const area of ["writer", "slides", "data", "design", "motion", "pdf", "text", "references", "invoice"]) {
    registerToolkitAdvancedPanel(area, {key: "proofing", title: "Rechtschreibprüfung", mount: container => toolkitMountSpellReview(area, container)});
  }
  document.addEventListener("keydown", event => {
    const area = document.body.dataset.activeWorkspace;
    if (event.key !== "F7" || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
      !toolkitSpellOptions.enabled || area === "home" || document.querySelector("dialog:modal") || Q0?.area) return;
    if (toolkitOpenAdvanced(area, {panel: "proofing", focus: document.activeElement})) {
      if (area === "writer") toolkitSpellPanels.get(area)?.startFull();
      event.preventDefault();
    }
  });
}
