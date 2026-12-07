const toolkitTextPairBase = [
  {key: "round", open: "(", close: ")", title: "Runde Klammern"},
  {key: "square", open: "[", close: "]", title: "Eckige Klammern"},
  {key: "curly", open: "{", close: "}", title: "Geschweifte Klammern"},
  {key: "double", open: '"', close: '"', title: "Gerade Anführungszeichen"},
  {key: "single", open: "'", close: "'", title: "Einfache gerade Anführungszeichen"},
  {key: "german", open: "„", close: "“", title: "Deutsche Anführungszeichen"},
  {key: "german-single", open: "‚", close: "‘", title: "Einfache deutsche Anführungszeichen"},
  {key: "guillemets", open: "«", close: "»", title: "Guillemets"},
];
const toolkitTextPairExtended = [...toolkitTextPairBase,
  {key: "backticks", open: "`", close: "`", title: "Backticks"},
  {key: "angle", open: "<", close: ">", title: "Spitze Klammern"},
];
const toolkitTextPairNativeSelectors = {
  home: "#file-name,#guided-name,#guided-source-title,#guided-source-author",
  writer: "#writer-title,#writer-tex-source,.object-text-editor",
  slides: ".slide-inline-edit,.slide-table-cell-edit,#slides-notes,#slides-title,#slides-comment-input,#slides-present-caption-text",
  data: "#data-expression,#data-editor,#data-chart-title",
  design: ".design-inline-text,.object-text-editor,#design-title,#design-workspace textarea",
  motion: ".object-text-editor,#motion-title,#motion-layer-name,#motion-workspace textarea",
  pdf: ".pdf-inline-text,#pdf-mark-text,#pdf-title",
  references: '#refs-form [name="title"],#refs-form [name="authors"],#refs-form [name="container-title"],#refs-form [name="publisher"],#refs-form [name="publisher-place"],#refs-notes-text',
  text: "#text-document-title",
  invoice: '#invoice-workspace textarea,#invoice-workspace [data-invoice-field="issuerName"],#invoice-workspace [data-invoice-field="recipientName"],#invoice-workspace [data-toolkit-comment-invoice-column="description"]',
};
const toolkitTextPairStorage = "kulinna.toolkit.text-pairs.v1.";
const toolkitTextPairCache = new Map();
const toolkitTextPairNativeMarkers = new WeakMap();
const toolkitTextPairComposing = new WeakSet();
const toolkitTextPairNativeCommands = new WeakSet();

function toolkitTextPairList(area) {
  return area === "text" || area === "writer" ? toolkitTextPairExtended : toolkitTextPairBase;
}

function toolkitTextPairSettings(area) {
  if (!toolkitTextPairCache.has(area)) {
    let stored;
    try { stored = JSON.parse(localStorage.getItem(toolkitTextPairStorage + area)); } catch {}
    const preferences = Array.isArray(stored) ? stored : area === "text" && jf.closeBrackets ? ["round", "square", "curly"] : [];
    toolkitTextPairCache.set(area, new Set(toolkitTextPairList(area).map(pair => pair.key).filter(key => preferences.includes(key))));
  }
  return toolkitTextPairCache.get(area);
}

function toolkitTextPairAction(area, char, before, selected, next, marker) {
  if ((before.match(/\\+$/u)?.[0].length ?? 0) % 2) return null;
  const enabled = toolkitTextPairSettings(area);
  if (!selected && marker?.close === char && next === char && enabled.has(marker.key)) return {skip: true};
  const pair = toolkitTextPairList(area).find(item => item.open === char && enabled.has(item.key));
  if (!pair) return null;
  if (selected) return {pair};
  if (pair.open === pair.close && /[\p{L}\p{M}\p{N}_]$/u.test(before)) return null;
  return !next || /[\s)\]}>,;:.!?"'“”‘’»]/u.test(next) ? {pair} : null;
}

function toolkitTextPairCanHandle(area, char) {
  const enabled = toolkitTextPairSettings(area);
  return enabled.size && toolkitTextPairList(area).some(pair => enabled.has(pair.key) && (pair.open === char || pair.close === char));
}

// Position effects let CodeMirror move markers through its own transactions and selections.
const toolkitCodeAddCloser = or.define({
  map(closer, changes) {
    return {...closer, position: changes.mapPos(closer.position, 1)};
  },
});
const toolkitCodeAutoClosers = Oa.define({
  create: () => new Map(),
  update(previous, transaction) {
    if (!transaction.docChanged) return previous;
    const mapped = new Map();
    for (const [position, pair] of previous) {
      const current = transaction.changes.mapPos(position, 1, lc.TrackAfter);
      if (current !== null && transaction.newDoc.sliceString(current, current + 1) === pair.close) mapped.set(current, pair);
    }
    for (const effect of transaction.effects) {
      if (effect.is(toolkitCodeAddCloser)) mapped.set(effect.value.position, effect.value.pair);
    }
    return mapped;
  },
});
const toolkitCodeAutoPairInput = Dt.inputHandler.of((view, from, to, char) => {
  const {state} = view;
  if (state.readOnly || view.composing || char.length !== 1 ||
      state.selection.main.from !== from || state.selection.main.to !== to || !toolkitTextPairCanHandle("text", char)) return false;
  const markers = state.field(toolkitCodeAutoClosers);
  let paired = false;
  const changes = state.changeByRange(range => {
    const selected = state.sliceDoc(range.from, range.to);
    const next = state.sliceDoc(range.to, range.to + 1);
    const before = state.sliceDoc(Math.max(0, range.from - 64), range.from);
    const action = toolkitTextPairAction("text", char, before, selected, next, markers.get(range.from));
    if (action) paired = true;
    if (action?.skip) return {range: Ze.cursor(range.from + 1)};
    if (action?.pair) return {
      changes: {from: range.from, to: range.to, insert: char + selected + action.pair.close},
      range: Ze.range(range.anchor + 1, range.head + 1),
      effects: toolkitCodeAddCloser.of({position: range.to + 1, pair: action.pair}),
    };
    return {changes: {from: range.from, to: range.to, insert: char}, range: Ze.cursor(range.from + 1)};
  });
  if (!paired) return false;
  view.dispatch({...changes, scrollIntoView: true, userEvent: "input.type"});
  return true;
});

function toolkitCodeDeleteAutoPair(view) {
  const {state} = view;
  if (state.readOnly || view.composing) return false;
  const enabled = toolkitTextPairSettings("text");
  const markers = state.field(toolkitCodeAutoClosers);
  if (!state.selection.ranges.every(range => {
    const pair = markers.get(range.from);
    return range.empty && range.from > 0 && pair && enabled.has(pair.key) &&
      pair.open === state.sliceDoc(range.from - 1, range.from);
  })) return false;
  const changes = state.changeByRange(range => ({
    changes: {from: range.from - 1, to: range.from + 1},
    range: Ze.cursor(range.from - 1),
  }));
  view.dispatch({...changes, scrollIntoView: true, userEvent: "delete.backward"});
  return true;
}

function toolkitWriterTextPairs() {
  const key = new Nr("toolkit-text-pairs");
  function insertPair(view, from, to, char) {
    const {state} = view;
    const {doc} = state;
    let {selection} = state;
    if (!view.editable || view.composing || char?.length !== 1 ||
        from !== selection.from || to !== selection.to || !toolkitTextPairCanHandle("writer", char)) return false;
    if (selection.$cursor === undefined && !selection.node && from === 0 && to === doc.content.size) {
      const start = selection.constructor.atStart(doc);
      const end = selection.constructor.atEnd(doc);
      if (start.$cursor && end.$cursor) {
        from = start.from;
        to = end.to;
        selection = start.constructor.create(doc, from, to);
      }
    }
    if (selection.$cursor === undefined || !selection.$from.parent.isTextblock || !selection.$to.parent.isTextblock) return false;
    const before = selection.$from.parent.textBetween(Math.max(0, selection.$from.parentOffset - 64), selection.$from.parentOffset, "\n", "\ufffc");
    const selected = from === to ? "" : doc.textBetween(from, to, "\n", "\ufffc");
    const next = selection.$to.nodeAfter?.isText ? selection.$to.nodeAfter.text[0] : "";
    const action = toolkitTextPairAction("writer", char, before, selected, next, key.getState(state).get(from));
    if (!action) return false;
    const transaction = state.tr;
    const Selection = selection.constructor;
    if (action.skip) transaction.setSelection(Selection.create(doc, from + 1));
    else {
      const marks = state.storedMarks || selection.$from.marks();
      if (from === to) {
        transaction.insert(from, state.schema.text(char + action.pair.close, marks));
      } else {
        transaction.insert(to, state.schema.text(action.pair.close, selection.$to.marks()));
        transaction.insert(from, state.schema.text(char, marks));
      }
      transaction.setSelection(Selection.create(transaction.doc, selection.anchor + 1, selection.head + 1));
      transaction.setMeta(key, {position: to + 1, pair: action.pair});
    }
    view.dispatch(transaction.scrollIntoView());
    return true;
  }
  return ir.create({
    name: "toolkitTextPairs",
    priority: 101,
    addProseMirrorPlugins() {
      return [new Rn({
        key,
        state: {
          init: () => new Map(),
          apply(transaction, previous) {
            if (!transaction.docChanged) return previous;
            const markers = new Map();
            for (const [position, pair] of previous) {
              const mapped = transaction.mapping.mapResult(position, 1);
              if (!mapped.deleted && mapped.pos < transaction.doc.content.size &&
                  transaction.doc.textBetween(mapped.pos, mapped.pos + 1) === pair.close) markers.set(mapped.pos, pair);
            }
            const added = transaction.getMeta(key);
            if (added) markers.set(added.position, added.pair);
            return markers;
          },
        },
        props: {
          handleTextInput: insertPair,
          handleDOMEvents: {
            beforeinput(view, event) {
              const {from, to} = view.state.selection;
              if (!event.cancelable || event.defaultPrevented || event.isComposing ||
                  event.inputType !== "insertText" || !insertPair(view, from, to, event.data)) return false;
              event.preventDefault();
              return true;
            },
          },
          handleKeyDown(view, event) {
            if (event.key !== "Backspace" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
                !view.editable || view.composing || event.isComposing) return false;
            const {state} = view;
            const {selection} = state;
            if (!selection.$cursor || selection.$cursor.parentOffset === 0) return false;
            const position = selection.from;
            const pair = key.getState(state).get(position);
            if (!pair || !toolkitTextPairSettings("writer").has(pair.key) ||
                state.doc.textBetween(position - 1, position) !== pair.open) return false;
            view.dispatch(state.tr.delete(position - 1, position + 1).scrollIntoView());
            return true;
          },
        },
      })];
    },
  });
}

function toolkitTextPairNativeField(target, area) {
  if (!(target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement && target.type === "text") ||
      target.disabled || target.readOnly || target.closest("#toolkit-preferences")) return null;
  const selector = toolkitTextPairNativeSelectors[area];
  if (!selector) return null;
  return target.matches(selector) || target instanceof HTMLTextAreaElement && target.closest(".toolkit-comments-panel") ?
    target : null;
}

function toolkitTextPairNativeRefresh(field) {
  let state = toolkitTextPairNativeMarkers.get(field);
  if (!state) {
    state = {value: field.value, markers: new Map()};
    toolkitTextPairNativeMarkers.set(field, state);
  }
  const next = field.value;
  const previous = state.value;
  if (next === previous) return state.markers;
  state.value = next;
  if (!state.markers.size) return state.markers;
  const shared = Math.min(previous.length, next.length);
  let first = 0;
  while (first < shared && previous[first] === next[first]) first++;
  let last = 0;
  while (last < shared - first && previous[previous.length - last - 1] === next[next.length - last - 1]) last++;
  const mapped = new Map();
  for (const [position, pair] of state.markers) {
    const updated = position < first ? position :
      position >= previous.length - last ? position + next.length - previous.length : -1;
    if (updated >= 0 && next[updated] === pair.close) mapped.set(updated, pair);
  }
  state.markers = mapped;
  return mapped;
}

function toolkitTextPairNativeApply(field, event, left, right, insert) {
  const from = field.selectionStart;
  const to = field.selectionEnd;
  const direction = field.selectionDirection;
  field.setSelectionRange(left, right);
  toolkitTextPairNativeCommands.add(field);
  try {
    // Let the browser own the undo step and deliver the regular input event.
    if (!document.execCommand(insert ? "insertText" : "delete", false, insert)) {
      field.setSelectionRange(from, to, direction);
      return false;
    }
    event?.preventDefault();
    return true;
  } finally { toolkitTextPairNativeCommands.delete(field); }
}

function toolkitTextPairNativeInput(event) {
  if (!event.cancelable || event.defaultPrevented || event.isComposing) return;
  const area = document.body.dataset.activeWorkspace;
  const field = toolkitTextPairNativeField(event.target, area);
  if (!field || toolkitTextPairComposing.has(field) || toolkitTextPairNativeCommands.has(field)) return;
  const {value, selectionStart: from, selectionEnd: to, selectionDirection: direction, maxLength} = field;
  const deleting = event.inputType === "deleteContentBackward";
  if (from == null || to == null || (deleting ? !toolkitTextPairSettings(area).size :
    event.inputType !== "insertText" || event.data?.length !== 1 || !toolkitTextPairCanHandle(area, event.data))) return;
  const markers = toolkitTextPairNativeRefresh(field);
  const marker = markers.get(from);
  if (deleting) {
    if (from === to && from > 0 && marker?.open === value[from - 1] && marker.close === value[from] &&
        toolkitTextPairSettings(area).has(marker.key) &&
        toolkitTextPairNativeApply(field, event, from - 1, from + 1, "")) toolkitTextPairNativeRefresh(field);
    return;
  }
  const selected = value.slice(from, to);
  const before = value.slice(Math.max(0, from - 64), from);
  const action = toolkitTextPairAction(area, event.data, before, selected, value[to], marker);
  if (!action) return;
  if (action.skip) {
    event.preventDefault();
    field.setSelectionRange(from + 1, from + 1);
  } else if ((maxLength < 0 || value.length + 2 <= maxLength) &&
      toolkitTextPairNativeApply(field, event, from, to, action.pair.open + selected + action.pair.close)) {
    toolkitTextPairNativeRefresh(field).set(to + 1, action.pair);
    field.setSelectionRange(from + 1, to + 1, direction);
  }
}

function toolkitDataSeedTextPair(field, char, openEditor) {
  const pair = toolkitTextPairAction("data", char, "", "", "", null)?.pair;
  if (!pair) return openEditor(char);
  openEditor("");
  if (toolkitTextPairNativeApply(field, null, 0, 0, pair.open + pair.close)) {
    toolkitTextPairNativeRefresh(field).set(1, pair);
    field.setSelectionRange(1, 1);
  } else {
    field.value = char;
    field.setSelectionRange(1, 1);
  }
}

function toolkitTextPairMount(area, container) {
  const grid = Po("div", "", "toolkit-text-pair-controls");
  const settings = toolkitTextPairSettings(area);
  for (const pair of toolkitTextPairList(area)) {
    const label = Po("label", "", "toolkit-code-editor-help");
    const toggle = Po("input");
    toggle.type = "checkbox";
    toggle.name = pair.key;
    toggle.checked = settings.has(pair.key);
    toggle.addEventListener("change", () => {
      const current = toolkitTextPairSettings(area);
      if (toggle.checked) current.add(pair.key);
      else current.delete(pair.key);
      try { localStorage.setItem(toolkitTextPairStorage + area, JSON.stringify([...current])); } catch {}
    });
    label.append(toggle, Po("span", pair.title), Po("code", pair.open + " " + pair.close));
    grid.append(label);
  }
  container.append(grid);
}

queueMicrotask(() => {
  for (const area of Object.keys(toolkitTextPairNativeSelectors)) {
    registerToolkitAdvancedPanel(area, {
      key: "text-pairs", title: "Automatische Zeichenpaare", mount: container => toolkitTextPairMount(area, container),
    });
  }
  document.addEventListener("beforeinput", toolkitTextPairNativeInput);
  document.addEventListener("focusout", event => toolkitTextPairNativeMarkers.delete(event.target));
  document.addEventListener("compositionstart", event => toolkitTextPairComposing.add(event.target), true);
  document.addEventListener("compositionend", event => toolkitTextPairComposing.delete(event.target), true);
  window.addEventListener("storage", event => {
    if (event.key?.startsWith(toolkitTextPairStorage)) toolkitTextPairCache.delete(event.key.slice(toolkitTextPairStorage.length));
    else if (event.key === null) toolkitTextPairCache.clear();
  });
});
