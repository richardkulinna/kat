const toolkitCommentReviewTitle = "Kommentarübersicht";
let toolkitCommentReviewOpen;
let toolkitRevealReviewedComment;

function toolkitCommentStatusTitle(comment) {
  return comment.resolved === true ? "Kommentar wieder öffnen" : "Kommentar als erledigt markieren";
}

function toolkitCommentToggleStatus(scope, comment, focus) {
  return toolkitCommentChange(scope, comment, {resolved:comment.resolved !== true}, {focus});
}

function toolkitCommentStatusCheckbox(scope, comment, action) {
  let busy = false;
  let state = comment.resolved === true;
  const label = Po("label", "", "toolkit-comment-status-checkbox");
  const control = Po("input", "", "toolkit-comment-status-action");
  control.type = "checkbox";
  const indicator = Po("span");
  indicator.setAttribute("aria-hidden", "true");
  indicator.append(kv("check"));
  label.append(control, indicator);
  function show() {
    control.checked = state;
    label.title = control.title = toolkitCommentStatusTitle({resolved:state});
    control.setAttribute("aria-label", control.title);
  }
  show();
  control.addEventListener("change", async () => {
    const requested = control.checked;
    if (busy) {
      show();
      return;
    }
    busy = true;
    control.setAttribute("aria-disabled", "true");
    try {
      const saved = action ? await action(control, requested) :
        await toolkitCommentToggleStatus(scope, {...comment, resolved:state}, control);
      if (saved !== false) state = requested;
    } catch {
      document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Kommentarstatus konnte nicht gespeichert werden."}));
    } finally {
      show();
      busy = false;
      control.removeAttribute("aria-disabled");
    }
  });
  return label;
}

function toolkitCommentReviewContextItem(scope, trigger) {
  const focus = trigger?.closest?.("button,input,textarea,select,[tabindex]") ?? document.activeElement;
  return scope ? {label:toolkitCommentReviewTitle, icon:"list-checks",
    action:() => toolkitCommentReviewOpen?.(scope, focus)} : null;
}

function toolkitCommentReviewCommand(area, category) {
  const trigger = document.activeElement;
  const item = toolkitCommentReviewContextItem(toolkitCommentScope(area, trigger), trigger);
  return item && {label:item.label, icon:item.icon, category, terms:"kommentare offen erledigt prüfen", run:item.action};
}

function toolkitCommentReviewFrame() {
  return new Promise(resolve => requestAnimationFrame(resolve));
}

function toolkitCommentReviewCurrent(scope) {
  if (document.body.dataset.activeWorkspace !== scope.area) return false;
  return scope.area === "home" || toolkitCommentScope(scope.area)?.key === scope.key;
}

function toolkitCommentReviewRows(scope) {
  return [...document.querySelectorAll("#home-workspace .toolkit-home-file-row")].filter(row => {
    const item = toolkitCommentRows.get(row);
    return item?.id === scope.id && item.workspace === scope.workspace && !row.closest("[hidden]");
  });
}

function toolkitCommentReviewDocument(scope, rowId = scope.rowId) {
  const rows = toolkitCommentReviewRows(scope);
  const row = rows.find(row => toolkitCommentRows.get(row).rowId === rowId) ?? rows[0];
  return row?.querySelector("button.home-document-open");
}

function toolkitCommentReviewFocus(target, {position, end} = {}) {
  if (!target?.getClientRects().length || target.closest("[hidden]")) return false;
  target.scrollIntoView({block:"nearest", inline:"nearest"});
  if (target instanceof HTMLElement && (target.tabIndex >= 0 || target.matches("input,textarea,select,button,[contenteditable=true]"))) {
    target.focus({preventScroll:true});
  }
  if (Number.isInteger(position)) target.setSelectionRange(position, end);
  return true;
}

async function toolkitCommentReviewJump(scope, comment) {
  const {anchor} = comment;
  const {area} = scope;
  if (!toolkitCommentReviewCurrent(scope)) return false;
  if (anchor.kind === "file") {
    if (area !== "home") {
      us("home", {focus:false});
      await toolkitCommentReviewFrame();
    }
    let button = toolkitCommentReviewDocument(scope, anchor.rowId);
    // The row may be in the other Documents tab.
    if (!button) for (const id of ["home-tab-open", "home-tab-library"]) {
      const tab = document.getElementById(id);
      if (!tab || tab.hidden || tab.getAttribute("aria-selected") === "true") continue;
      tab.click();
      await toolkitCommentReviewFrame();
      button = toolkitCommentReviewDocument(scope, anchor.rowId);
      if (button) break;
    }
    return toolkitCommentReviewFocus(button);
  }
  if (area === "home") {
    const button = toolkitCommentReviewDocument(scope);
    if (!button) return false;
    button.click();
    for (let frame = 0; frame < 60; frame++) {
      const active = toolkitCommentScope(scope.workspace);
      if (active?.key === scope.key) return toolkitCommentReviewJump(active, comment);
      if (document.querySelector("dialog:modal") || active && active.id !== scope.id) return false;
      await toolkitCommentReviewFrame();
    }
    return false;
  }

  const workspace = document.getElementById(area + "-workspace");
  if (!workspace) return false;
  if (anchor.kind === "text" && area === "text") {
    const start = toolkitCommentMatchText(zn.state.doc.toString(), anchor);
    if (start < 0) return false;
    zn.dispatch({selection:{anchor:start, head:start + anchor.quote.length}, scrollIntoView:true});
    zn.focus();
    return true;
  }
  if (anchor.kind === "text" && area === "writer") {
    const editor = De?.editor;
    if (!editor) return false;
    const doc = editor.state.doc;
    const start = toolkitCommentMatchText(toolkitCommentWriterText(doc), anchor);
    if (start < 0) return false;
    const from = toolkitCommentWriterPosition(doc, start);
    const to = toolkitCommentWriterPosition(doc, start + anchor.quote.length);
    return editor.chain().setTextSelection({from,to}).scrollIntoView().focus().run();
  }
  if (anchor.kind === "latex") {
    const field = workspace.querySelector("#writer-tex-source");
    if (!field) return false;
    if (workspace.querySelector("#writer-tex-panel")?.hidden) workspace.querySelector("#writer-latex")?.click();
    const select = () => {
      const start = toolkitCommentMatchText(field.value, anchor);
      return start >= 0 && toolkitCommentReviewFocus(field, {position:start, end:start + anchor.quote.length});
    };
    if (select()) return true;
    for (const id of ["writer-tex-code-tab", "writer-tex-extended-tab"]) {
      if (!toolkitCommentReviewCurrent(scope)) return false;
      workspace.querySelector("#" + id)?.click();
      await toolkitCommentReviewFrame();
      if (select()) return true;
    }
    return false;
  }
  if (anchor.kind === "slide" || anchor.kind === "slide-text") {
    const index = ze?.slides.findIndex(slide => slide.id === anchor.slideId) ?? -1;
    if (index < 0) return false;
    const model = ze.slides[index];
    const object = model.objects.find(item => item.id === anchor.objectId);
    if (!anchor.notes && !object) return false;
    let offset;
    if (anchor.kind === "slide-text") {
      const text = anchor.notes ? model.notes : Number.isInteger(anchor.row) ? object.rows?.[anchor.row]?.[anchor.column] : object.text;
      if (typeof text !== "string" || (offset = toolkitCommentMatchText(text, anchor)) < 0) return false;
    }
    if (index !== Jr) Cy(index);
    if (anchor.notes) {
      wD(true);
      return toolkitCommentReviewFocus(je("slides-notes"), {position:offset, end:offset + anchor.quote.length});
    }
    na.clear();
    La = object.id;
    u0();
  } else if (anchor.kind === "artboard") {
    if (!Re || !Ax(Re.document).some(board => board.artboardId === anchor.artboardId &&
        board.layers.some(layer => layer.id === anchor.layerId))) return false;
    wnn(anchor.artboardId);
    F1(anchor.layerId);
  } else if (anchor.kind === "motion") {
    const layer = Ue && qt().layers.find(item => item.id === anchor.layerId);
    if (!layer) return false;
    Qk(layer);
  } else if (anchor.kind === "cell") {
    if (!ve) return false;
    L1(anchor.row, anchor.column);
    Me("scroll").focus({preventScroll:true});
    await toolkitCommentReviewFrame();
  } else if (anchor.kind === "chart") {
    if (!ve?.chart) return false;
    ve.chartOpen = true;
    Qye();
  } else if (anchor.kind === "pdf-mark" || anchor.kind === "pdf-text") {
    const page = toolkitCommentPdfPage(anchor);
    if (!Number.isInteger(page) || page < 0 || page >= z1()) return false;
    if (Be.page !== page) gv(page);
    for (let frame = 0; frame < 60 && Be?.page === page && toolkitCommentReviewCurrent(scope); frame++) {
      const target = toolkitCommentInlineTarget(scope, anchor, workspace, {});
      if (anchor.kind === "pdf-mark" && target?.element) {
        EY(anchor.markId, false);
        return toolkitCommentReviewFocus(target.element);
      }
      if (anchor.kind === "pdf-text" && target?.element?.textContent.trim()) {
        const offset = toolkitCommentMatchText(target.element.textContent, anchor);
        const range = offset >= 0 && toolkitCommentDomRange(target.element, offset, offset + anchor.quote.length);
        if (!range) return false;
        const selection = document.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        return toolkitCommentReviewFocus(range.startContainer.parentElement);
      }
      await toolkitCommentReviewFrame();
    }
    return false;
  } else if (anchor.kind === "reference-note" || anchor.kind === "reference-field") {
    Ik(anchor.kind === "reference-note" || anchor.field === "notes" ? "notes" : "details");
  }
  if (!toolkitCommentReviewCurrent(scope)) return false;
  const target = toolkitCommentInlineTarget(scope, anchor, workspace, {});
  if (target?.element && area === "invoice") {
    for (let details = target.element.closest("details"); details; details = details.parentElement.closest("details")) details.open = true;
  }
  return toolkitCommentReviewFocus(target?.element);
}

function toolkitCommentReviewRecords(records, scope) {
  const comments = Array.isArray(records) ? records.filter(item =>
    item?.id && item.anchor && typeof item.text === "string" && item.text.trim()) : [];
  const visible = comment => !comment.anchorRemoved;
  if (scope.area === "home") return comments.filter(visible);
  const workspace = document.getElementById(scope.area + "-workspace");
  if (!workspace) return comments.filter(visible);
  const context = {};
  if (comments.some(comment => comment.anchor.kind === "text")) {
    if (scope.area === "text") context.text = zn.state.doc.toString();
    else if (scope.area === "writer" && De?.editor) context.text = toolkitCommentWriterText(De.editor.state.doc);
  }
  return comments.filter(item => !(toolkitCommentAnchorRemoved(item.anchor, context, workspace) ?? item.anchorRemoved));
}

function toolkitCommentReviewTime(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : Date.parse(value) || 0;
}

function toolkitInstallCommentReview() {
  const dialog = Po("dialog", "", "toolkit-dialog toolkit-comment-review");
  dialog.id = "toolkit-comment-review";
  dialog.setAttribute("aria-labelledby", "toolkit-comment-review-title");
  const heading = Po("header");
  const title = Po("h2", toolkitCommentReviewTitle);
  title.id = "toolkit-comment-review-title";
  const subtitle = Po("p", "", "toolkit-comment-review-document");
  const titleBlock = Po("div");
  titleBlock.append(title, subtitle);
  const close = toolkitCommentButton("Kommentarübersicht schließen", "x", () => dialog.close());
  const copy = toolkitCommentButton("Angezeigte Kommentare kopieren", "copy", copyVisible);
  const actions = Po("div", "", "toolkit-comment-review-actions");
  actions.append(copy, close);
  heading.append(titleBlock, actions);
  const filters = Po("fieldset", "", "toolkit-comment-review-filters");
  filters.setAttribute("aria-label", "Kommentarstatus");
  const labels = new Map(), inputs = new Map();
  const filterLabels = {all:"Alle", open:"Offen", resolved:"Erledigt"};
  const emptyLabels = {all:"Keine Kommentare.", open:"Keine offenen Kommentare.", resolved:"Keine erledigten Kommentare."};
  for (const [value, caption] of Object.entries(filterLabels)) {
    const label = Po("label");
    const input = Po("input");
    input.type = "radio";
    input.name = "toolkit-comment-review-filter";
    input.value = value;
    input.checked = value === "open";
    const text = Po("span", caption);
    labels.set(value,text);
    inputs.set(value,input);
    label.append(input,text);
    filters.append(label);
  }
  const status = Po("p", "", "toolkit-comment-review-status");
  status.setAttribute("role", "status");
  const search = Po("input", "", "toolkit-comment-review-search");
  search.type = "search";
  search.placeholder = "Kommentare durchsuchen";
  search.setAttribute("aria-label", "Kommentare und verankerte Stellen durchsuchen");
  search.setAttribute("aria-keyshortcuts", "Control+F Meta+F");
  const copyText = Po("textarea", "", "toolkit-comment-review-copy");
  copyText.readOnly = true;
  copyText.hidden = true;
  copyText.rows = 4;
  copyText.setAttribute("aria-label", "Angezeigte Kommentare zum Kopieren");
  const list = Po("ul", "", "toolkit-comment-review-list");
  list.setAttribute("aria-label", "Kommentare");
  dialog.append(heading,filters,search,status,copyText,list);
  document.body.append(dialog);

  let session;
  let generation = 0;
  let copyGeneration = 0;
  let records = [];
  let visible = [];
  let switching;
  let filter = "open";
  const recentViews = new Map();
  const normalized = value => String(value ?? "").toLocaleLowerCase("de").normalize("NFC");

  function rememberView() {
    recentViews.delete(session.scope.key);
    recentViews.set(session.scope.key, {filter, query:search.value});
    if (recentViews.size > 40) recentViews.delete(recentViews.keys().next().value);
  }

  function resetCopy() {
    copyGeneration++;
    copyText.hidden = true;
    copyText.value = "";
  }

  async function copyVisible() {
    if (!session || !visible.length) return;
    resetCopy();
    const token = copyGeneration;
    const current = session;
    const caption = "Kommentare · " + current.scope.title;
    const body = visible.map(record => [
      (record.resolved ? filterLabels.resolved : filterLabels.open) + " · " + (record.anchor.label || "Verankerte Stelle"),
      record.text,
    ].join("\n"));
    const text = [caption, ...body].join("\n\n");
    const stillCurrent = () => dialog.open && session === current && token === copyGeneration;
    try {
      await navigator.clipboard.writeText(text);
      if (stillCurrent()) status.textContent = "Angezeigte Kommentare kopiert.";
    } catch {
      if (!stillCurrent()) return;
      copyText.value = text;
      copyText.hidden = false;
      copyText.focus();
      copyText.select();
      status.textContent = "Der Text ist ausgewählt. Kopiere ihn in die Zwischenablage.";
    }
  }

  function render() {
    const completed = records.filter(record => record.resolved === true).length;
    labels.get("all").textContent = filterLabels.all + " " + records.length;
    labels.get("open").textContent = filterLabels.open + " " + (records.length - completed);
    labels.get("resolved").textContent = filterLabels.resolved + " " + completed;
    const terms = normalized(search.value).trim().split(/\s+/u).filter(Boolean);
    visible = records.filter(record => {
      if (filter !== "all" && (record.resolved === true) !== (filter === "resolved")) return false;
      if (!terms.length) return true;
      const contents = normalized([record.text, record.anchor.label, record.anchor.quote].filter(Boolean).join(" "));
      return terms.every(term => contents.includes(term));
    });
    copy.disabled = !visible.length;
    const focused = document.activeElement?.closest?.("[data-comment-review-id]");
    const index = focused ? [...list.children].indexOf(focused) : -1;
    const mode = focused && document.activeElement.classList.contains("toolkit-comment-status-action") ? "status" : "jump";
    const {scope} = session;
    list.replaceChildren(...visible.map((record, rowIndex) => {
      const item = Po("li");
      item.dataset.commentReviewId = record.id;
      item.style.setProperty("--comment-marker", toolkitCommentMarker(scope, record));
      const jump = Po("button", "", "toolkit-comment-review-jump");
      jump.type = "button";
      const location = Po("strong", record.anchor.label || "Verankerte Stelle");
      const message = Po("span", record.text);
      message.id = "toolkit-comment-review-item-" + rowIndex;
      jump.title = "Zur verankerten Stelle";
      jump.setAttribute("aria-label", "Zur Stelle · " + location.textContent);
      jump.setAttribute("aria-describedby", message.id);
      jump.append(location, message, kv("locate-fixed"));
      jump.addEventListener("click", async () => {
        if (!session || switching) return;
        switching = true;
        const current = session;
        status.textContent = "";
        dialog.close("jump");
        try {
          const success = await toolkitCommentReviewJump(scope, record);
          if (!success) {
            if (session === current && toolkitCommentReviewCurrent(scope) && !document.querySelector("dialog:modal")) {
              dialog.returnValue = "";
              dialog.showModal();
              status.textContent = "Die verankerte Stelle ist nicht mehr verfügbar.";
              jump.focus({preventScroll:true});
            } else document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Die verankerte Stelle ist nicht mehr verfügbar."}));
          } else {
            if (session === current) session = null;
            toolkitRevealReviewedComment?.(scope, record.id);
          }
        } catch {
          document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Die verankerte Stelle konnte nicht geöffnet werden."}));
        } finally { switching = false; }
      });
      const state = toolkitCommentStatusCheckbox(scope, record, async (control, resolved) => {
        try {
          await toolkitCommentToggleStatus(scope, {...record, resolved:!resolved}, control);
          if (session?.scope.key === scope.key) status.textContent = resolved ? "Kommentar erledigt." : "Kommentar wieder geöffnet.";
        } catch {
          if (session?.scope.key === scope.key) status.textContent = "Kommentarstatus konnte nicht gespeichert werden.";
          return false;
        }
      });
      item.append(jump,state);
      return item;
    }));
    if (!visible.length) list.append(Po("li", terms.length ? "Keine passenden Kommentare in dieser Ansicht." :
      emptyLabels[filter], "toolkit-comment-review-empty"));
    if (index >= 0 && dialog.open) {
      const same = [...list.children].find(item => item.dataset.commentReviewId === focused.dataset.commentReviewId);
      const next = same ?? list.children[Math.min(index, visible.length - 1)];
      (next?.querySelector(mode === "status" ? ".toolkit-comment-status-action" : ".toolkit-comment-review-jump")
        ?? inputs.get(filter)).focus({preventScroll:true});
    }
  }

  async function load() {
    const current = session;
    const token = ++generation;
    if (!current) return;
    try {
      const raw = await Br("decks", current.scope.key);
      if (session !== current || generation !== token || !dialog.open) return;
      records = toolkitCommentReviewRecords(raw, current.scope).sort((a,b) =>
        toolkitCommentReviewTime(b.modified ?? b.created) - toolkitCommentReviewTime(a.modified ?? a.created));
      render();
    } catch { if (session === current && dialog.open) status.textContent = "Kommentare konnten nicht geladen werden."; }
  }

  filters.addEventListener("change", event => {
    if (!session || !inputs.has(event.target.value)) return;
    filter = event.target.value;
    rememberView();
    resetCopy();
    status.textContent = "";
    render();
  });
  search.addEventListener("input", () => {
    if (!session) return;
    rememberView();
    resetCopy();
    status.textContent = "";
    render();
  });
  dialog.addEventListener("keydown", event => {
    if (event.altKey || event.shiftKey) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
      event.preventDefault();
      event.stopPropagation();
      search.focus();
      search.select();
    } else if (event.target === search && event.key === "ArrowDown" && !event.ctrlKey && !event.metaKey) {
      const first = list.querySelector(".toolkit-comment-review-jump");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  document.addEventListener("kulinna:comments", event => {
    if (dialog.open && event.detail === session?.scope.key) void load();
  });
  dialog.addEventListener("close", () => {
    if (switching || dialog.open || dialog.returnValue === "jump") return;
    const trigger = session?.trigger;
    session = null;
    generation++;
    resetCopy();
    if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus({preventScroll:true});
  });

  toolkitCommentReviewOpen = (scope, trigger) => {
    if (!scope || !toolkitCommentReviewCurrent(scope) || document.querySelector("dialog:modal")) return false;
    session = {scope,trigger};
    const restored = recentViews.get(scope.key);
    filter = restored?.filter ?? "open";
    inputs.get(filter).checked = true;
    search.value = restored?.query ?? "";
    records = [];
    visible = [];
    copy.disabled = true;
    subtitle.textContent = scope.title;
    status.textContent = "Kommentare werden geladen …";
    dialog.returnValue = "";
    list.replaceChildren();
    dialog.showModal();
    (search.value ? search : inputs.get(filter)).focus({preventScroll:true});
    void load().finally(() => {
      if (status.textContent === "Kommentare werden geladen …") status.textContent = "";
    });
    return true;
  };
}
