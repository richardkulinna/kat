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
const toolkitTextPairGerman = toolkitTextPairBase.find(pair => pair.key === "german");
const toolkitTextPairSmart = {key: "smartDouble"};
const toolkitTextPairAuto = {key: "autoDouble"};
const toolkitTextPairQuoteStyles = [
  ["straight", 'Gerade ("…")'], ["german", "Deutsch („…“)"], ["auto", "Automatisch nach Dokumentsprache"],
];
const toolkitTextPairAppNames = {
  home: "Documents", writer: "Write", slides: "Present", data: "Data", design: "Design", motion: "Motion",
  pdf: "PDF", references: "References", text: "Code", invoice: "Rechnungen",
};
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
const toolkitTypingStorage = "kulinna.toolkit.typing.v1";
const toolkitTypingLimit = 4096;
const toolkitTypingArrows = {"->": "→", "-->": "⟶", "=>": "⇒"};
const toolkitTypingQuotes = {'"': '"', "`": "`", "„": "“", "«": "»", "‚": "‘"};
const toolkitTypingAbbreviations = /(?:\b(?:bzw|ca|dr|etc|evtl|fr|hr|inc|jr|mr|mrs|ms|nr|prof|sr|st|tel|usw|vgl|zzt)|(?:^|\s)[a-zäöü]|(?:[a-zäöü]\.\s*){1,})\.$/iu;
let toolkitTypingPreferences;
let toolkitTypingFeedbackFrame;
let toolkitTypingFeedback;

function toolkitTypingSettings() {
  if (!toolkitTypingPreferences) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(toolkitTypingStorage)); } catch {}
    toolkitTypingPreferences = {capitalize: saved?.capitalize === true, arrows: saved?.arrows !== false};
  }
  return toolkitTypingPreferences;
}

function toolkitTypingMayCorrect(char, {arrows, capitalize}) {
  return char === ">" && arrows || capitalize && /^[\s.!?,;:]$/u.test(char);
}

function toolkitTypingCorrection(before, char, preferences = toolkitTypingSettings(), completePrefix = true) {
  if (char === ">" && preferences.arrows) {
    const tail = /(^|[^<>=-])(--|[-=])$/u.exec(before);
    if (tail && !/(?:\bhttps?:\/\/|\bwww\.)\S*$/iu.test(before)) {
      return {remove: tail[2].length, insert: toolkitTypingArrows[tail[2] + char]};
    }
  }
  if (!preferences.capitalize || !/^[\s.!?,;:]$/u.test(char)) return null;
  const word = /(^|[^\p{L}\p{M}\p{N}_@/#-])(\p{Ll}[\p{L}\p{M}]{1,})$/u.exec(before)?.[2];
  if (!word) return null;
  const prefix = before.slice(0, -word.length);
  const withoutQuote = prefix.replace(/[„“"'«»‚‘(\[]+$/u, "");
  const end = withoutQuote.trimEnd();
  const sentence = /[.!?]$/u.test(end) && end !== withoutQuote &&
    !toolkitTypingAbbreviations.test(end) && !/\d\.$|\.{2,}$/u.test(end);
  if (!(completePrefix && !end) && !sentence) return null;
  const lower = [...word][0];
  const upper = lower.toUpperCase();
  if (upper.length !== lower.length) return null;
  return {remove: word.length, leading: upper, insert: upper + word.slice(lower.length) + char};
}

function toolkitTypingPulse(editor, measure) {
  if (document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  cancelAnimationFrame(toolkitTypingFeedbackFrame);
  toolkitTypingFeedbackFrame = requestAnimationFrame(() => {
    if (!editor.isConnected || !editor.contains(document.activeElement)) return;
    const point = measure();
    if (!point || point.bottom <= point.top || !editor.contains(document.elementFromPoint(point.left, (point.top + point.bottom) / 2))) return;
    if (!toolkitTypingFeedback) {
      toolkitTypingFeedback = Po("span", "", "toolkit-typing-feedback");
      toolkitTypingFeedback.setAttribute("aria-hidden", "true");
      document.body.append(toolkitTypingFeedback);
    }
    const pulse = toolkitTypingFeedback;
    for (const active of pulse.getAnimations()) active.cancel();
    pulse.style.left = point.left + "px";
    pulse.style.top = point.top + (point.bottom - point.top) * .17 + "px";
    pulse.style.height = (point.bottom - point.top) * .66 + "px";
    pulse.animate([{opacity: .34, transform: "translateX(-1px)"}, {opacity: 0, transform: "translateX(1px)"}],
      {duration: 125, easing: "cubic-bezier(.22,.62,.34,1)"});
  });
}

function toolkitWriterTypingPulse(view) {
  toolkitTypingPulse(view.dom, () => {
    const {empty, head} = view.state.selection;
    return empty ? view.coordsAtPos(head) : null;
  });
}

const toolkitCodeTypingFeedback = Dt.updateListener.of(update => {
  if (!update.docChanged || !update.view.hasFocus || update.view.composing || !update.state.selection.main.empty ||
      !update.transactions.some(transaction => transaction.isUserEvent("input.type"))) return;
  toolkitTypingPulse(update.view.dom, () => update.view.coordsAtPos(update.view.state.selection.main.head));
});

// A closer after the caret belongs to the new opener only if it cannot close an
// opener already in the text. In a bounded scan, skip escaped delimiters.
function toolkitTextPairHasCloser(pair, before, following) {
  if (!following.includes(pair.close)) return false;
  if (pair.open === pair.close) {
    const countQuotes = text => (text.match(/\\.|./gu) ?? []).filter(char => char === pair.close).length;
    const left = countQuotes(before.slice(before.lastIndexOf("\n") + 1));
    const right = countQuotes(following.split("\n", 1)[0]);
    return left % 2 === 0 && right % 2 === 1;
  }
  let depth = 0;
  for (const [prefix, text] of [[true, before], [false, following]]) {
    let escaped = false;
    let quote = "";
    for (const char of text) {
      if (escaped) { escaped = false; continue; }
      if (char === "\\") { escaped = true; continue; }
      if (quote) {
        if (char === quote || char === "\n") quote = "";
        continue;
      }
      const closingQuote = pair.open !== char && pair.close !== char && toolkitTypingQuotes[char];
      if (closingQuote) { quote = closingQuote; continue; }
      if (char === pair.open) depth++;
      else if (char === pair.close) {
        if (!prefix && depth === 0) return true;
        depth = Math.max(0, depth - 1);
      }
    }
  }
  return false;
}

function toolkitTextPairList(area) {
  return ["all", "text", "writer"].includes(area) ? toolkitTextPairExtended : toolkitTextPairBase;
}

function toolkitTextPairOptions(area) {
  return [...toolkitTextPairList(area), toolkitTextPairSmart, toolkitTextPairAuto];
}

function toolkitTextPairSettings(area) {
  if (!toolkitTextPairCache.has(area)) {
    let stored;
    try { stored = JSON.parse(localStorage.getItem(toolkitTextPairStorage + area)); } catch {}
    const preferences = Array.isArray(stored) ? stored : area === "text" && jf.closeBrackets ? ["round", "square", "curly"] : [];
    toolkitTextPairCache.set(area, new Set(toolkitTextPairOptions(area).map(pair => pair.key).filter(key => preferences.includes(key))));
  }
  return toolkitTextPairCache.get(area);
}

function toolkitTextPairAction(area, char, before, selected, next, marker, convertQuotes = true, language = () => "de-DE", following = next ?? "") {
  if ((before.match(/\\+$/u)?.[0].length ?? 0) % 2) return null;
  const enabled = toolkitTextPairSettings(area);
  const automatic = enabled.has(toolkitTextPairAuto.key);
  const smart = convertQuotes && char === '"' && (automatic || enabled.has(toolkitTextPairSmart.key));
  if (!selected && marker && next === marker.close && enabled.has(marker.key) &&
      (char === marker.close || smart && marker.close === toolkitTextPairGerman.close)) return {skip: true};
  if (smart && (!automatic || language() === "de-DE")) {
    const {open, close} = toolkitTextPairGerman;
    const line = before.slice(before.lastIndexOf("\n") + 1);
    const insideQuote = line.lastIndexOf(open) > line.lastIndexOf(close);
    const opening = selected || !insideQuote && (!before || /[\s\[({<\u2013\u2014:=]$/u.test(before));
    const pairKey = enabled.has("german") ? "german" : enabled.has("double") ? "double" : "";
    if (opening && pairKey && (selected || !next || /[\s)\]}>,;:.!?"'“”‘’»]/u.test(next))) {
      const pair = {...toolkitTextPairGerman, key: pairKey};
      return selected || !toolkitTextPairHasCloser(pair, before, following) ? {pair} : {insert: open};
    }
    return {insert: opening ? open : close};
  }
  const pair = toolkitTextPairList(area).find(item => item.open === char && enabled.has(item.key));
  if (!pair) return null;
  if (selected) return {pair};
  if (pair.open === pair.close && /[\p{L}\p{M}\p{N}_]$/u.test(before)) return null;
  if (toolkitTextPairHasCloser(pair, before, following)) return null;
  return !next || /[\s)\]}>,;:.!?"'“”‘’»]/u.test(next) ? {pair} : null;
}

function toolkitTextPairCanHandle(area, char) {
  const enabled = toolkitTextPairSettings(area);
  return char === '"' && (enabled.has(toolkitTextPairSmart.key) || enabled.has(toolkitTextPairAuto.key)) ||
    enabled.size && toolkitTextPairList(area).some(pair => enabled.has(pair.key) && (pair.open === char || pair.close === char));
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
      state.selection.main.from !== from || state.selection.main.to !== to) return false;
  const canPair = toolkitTextPairCanHandle("text", char);
  const settings = toolkitTypingSettings();
  const canCorrect = toolkitTypingMayCorrect(char, settings);
  if (!canPair && !canCorrect) return false;
  const markers = state.field(toolkitCodeAutoClosers);
  let paired = false;
  const changes = state.changeByRange(range => {
    const selected = state.sliceDoc(range.from, range.to);
    const start = Math.max(0, range.from - toolkitTypingLimit);
    const before = state.sliceDoc(start, range.from);
    const following = state.sliceDoc(range.to, range.to + toolkitTypingLimit);
    const correction = canCorrect && range.empty && toolkitQuoteCodeProse(state, range.from) &&
      toolkitTypingCorrection(before, char, settings, start === 0);
    if (correction) {
      paired = true;
      return {changes: {from: range.from - correction.remove, to: range.to, insert: correction.insert},
        range: Ze.cursor(range.from - correction.remove + correction.insert.length)};
    }
    const prose = char !== '"' || toolkitQuoteCodeProse(state, range.from, range.to);
    const action = canPair && toolkitTextPairAction("text", char, before, selected, following[0], markers.get(range.from), prose,
      () => toolkitQuoteDocumentLanguage("text", state), following);
    if (action) paired = true;
    if (action?.skip) return {range: Ze.cursor(range.from + 1)};
    if (action?.pair) return {
      changes: {from: range.from, to: range.to, insert: action.pair.open + selected + action.pair.close},
      range: Ze.range(range.anchor + 1, range.head + 1),
      effects: toolkitCodeAddCloser.of({position: range.to + 1, pair: action.pair}),
    };
    return {changes: {from: range.from, to: range.to, insert: action?.insert ?? char}, range: Ze.cursor(range.from + 1)};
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
        from !== selection.from || to !== selection.to) return false;
    const canPair = toolkitTextPairCanHandle("writer", char);
    const settings = toolkitTypingSettings();
    const canCorrect = toolkitTypingMayCorrect(char, settings);
    if (!canPair && !canCorrect) return false;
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
    const start = Math.max(0, selection.$from.parentOffset - toolkitTypingLimit);
    const before = selection.$from.parent.textBetween(start, selection.$from.parentOffset, "\n", "\ufffc");
    const following = selection.$to.parent.textBetween(selection.$to.parentOffset,
      Math.min(selection.$to.parent.content.size, selection.$to.parentOffset + toolkitTypingLimit), "\n", "\ufffc");
    const selected = from === to ? "" : doc.textBetween(from, to, "\n", "\ufffc");
    const hasCode = anchor => anchor.parent.type.spec.code || anchor.marks().some(mark => mark.type.spec.code);
    const prose = !hasCode(selection.$from) && !hasCode(selection.$to);
    const correction = canCorrect && from === to && prose && toolkitTypingCorrection(before, char, settings, start === 0);
    if (correction) {
      const start = from - correction.remove;
      const edit = state.tr;
      if (correction.leading) {
        const marks = doc.resolve(start).nodeAfter?.marks ?? [];
        edit.insertText(char, from).replaceWith(start, start + correction.leading.length,
          state.schema.text(correction.leading, marks));
      } else {
        edit.insertText(correction.insert, start, to);
      }
      view.dispatch(edit.scrollIntoView());
      toolkitWriterTypingPulse(view);
      return true;
    }
    const action = canPair && toolkitTextPairAction("writer", char, before, selected, following[0], key.getState(state).get(from), prose,
      () => toolkitQuoteDocumentLanguage("writer", state), following);
    if (!action) return false;
    const transaction = state.tr;
    const Selection = selection.constructor;
    if (action.skip) transaction.setSelection(Selection.create(doc, from + 1));
    else if (action.insert) transaction.insertText(action.insert, from, to);
    else {
      const marks = state.storedMarks || selection.$from.marks();
      if (from === to) {
        transaction.insert(from, state.schema.text(action.pair.open + action.pair.close, marks));
      } else {
        transaction.insert(to, state.schema.text(action.pair.close, selection.$to.marks()));
        transaction.insert(from, state.schema.text(action.pair.open, marks));
      }
      transaction.setSelection(Selection.create(transaction.doc, selection.anchor + 1, selection.head + 1));
      transaction.setMeta(key, {position: to + 1, pair: action.pair});
    }
    view.dispatch(transaction.scrollIntoView());
    if (!action.skip) toolkitWriterTypingPulse(view);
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
            input(view, event) {
              if (!event.isComposing && event.inputType === "insertText") toolkitWriterTypingPulse(view);
              return false;
            },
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
  return target.matches(selector) || target instanceof HTMLTextAreaElement && target.closest(".toolkit-comments-panel, .toolkit-comment-card") ?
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
    event.inputType !== "insertText" || event.data?.length !== 1)) return;
  const canPair = deleting || toolkitTextPairCanHandle(area, event.data);
  const settings = toolkitTypingSettings();
  const canCorrect = !deleting && toolkitTypingMayCorrect(event.data, settings);
  if (!canPair && !canCorrect) return;
  const markers = toolkitTextPairNativeRefresh(field);
  const marker = markers.get(from);
  if (deleting) {
    if (from === to && from > 0 && marker?.open === value[from - 1] && marker.close === value[from] &&
        toolkitTextPairSettings(area).has(marker.key) &&
        toolkitTextPairNativeApply(field, event, from - 1, from + 1, "")) toolkitTextPairNativeRefresh(field);
    return;
  }
  const selected = value.slice(from, to);
  const start = Math.max(0, from - toolkitTypingLimit);
  const before = value.slice(start, from);
  const formula = area === "data" && field.matches("#data-editor,#data-expression") && /^\s*=/u.test(value);
  const prose = !formula && !field.matches("#writer-tex-source,#file-name,#text-document-title");
  const name = field.matches('[id$="-title"],[id$="-name"],input[name],#guided-source-author');
  const correction = canCorrect && prose && !name && from === to && toolkitTypingCorrection(before, event.data, settings, start === 0);
  if (correction && (maxLength < 0 || value.length - correction.remove + correction.insert.length <= maxLength) &&
      toolkitTextPairNativeApply(field, event, from - correction.remove, to, correction.insert)) return;
  const action = canPair && toolkitTextPairAction(area, event.data, before, selected, value[to], marker, prose,
    () => toolkitQuoteDocumentLanguage(area), value.slice(to, to + toolkitTypingLimit));
  if (!action) return;
  if (action.skip) {
    event.preventDefault();
    field.setSelectionRange(from + 1, from + 1);
  } else if (action.insert) {
    toolkitTextPairNativeApply(field, event, from, to, action.insert);
  } else if (maxLength < 0 || value.length + 2 <= maxLength) {
    if (toolkitTextPairNativeApply(field, event, from, to, action.pair.open + selected + action.pair.close)) {
      toolkitTextPairNativeRefresh(field).set(to + 1, action.pair);
      field.setSelectionRange(from + 1, to + 1, direction);
    }
  } else if (action.pair.open !== event.data && value.length - selected.length < maxLength) {
    toolkitTextPairNativeApply(field, event, from, to, action.pair.open);
  }
}

function toolkitDataSeedTextPair(field, char, openEditor) {
  const action = toolkitTextPairAction("data", char, "", "", "", null, true, () => toolkitQuoteDocumentLanguage("data"));
  if (!action) return openEditor(char);
  const {pair, insert} = action;
  openEditor("");
  if (toolkitTextPairNativeApply(field, null, 0, 0, insert ?? pair.open + pair.close)) {
    if (pair) {
      toolkitTextPairNativeRefresh(field).set(1, pair);
      field.setSelectionRange(1, 1);
    }
  } else {
    field.value = char;
    field.setSelectionRange(1, 1);
  }
}

function toolkitTextPairTargets(scope, key) {
  const areas = scope === "all" ? Object.keys(toolkitTextPairAppNames) : [scope];
  return areas.filter(area => toolkitTextPairOptions(area).some(option => option.key === key));
}

function toolkitTextPairSave(area, settings) {
  try { localStorage.setItem(toolkitTextPairStorage + area, JSON.stringify([...settings])); } catch {}
}

function toolkitTextPairQuoteStyle(area) {
  const current = toolkitTextPairSettings(area);
  return current.has(toolkitTextPairAuto.key) ? "auto" : current.has(toolkitTextPairSmart.key) ? "german" : "straight";
}

function toolkitTextPairRefreshControls(root = document) {
  for (const toggle of root.querySelectorAll("[data-toolkit-text-pair-scope]")) {
    const areas = toolkitTextPairTargets(toggle.dataset.toolkitTextPairScope, toggle.name);
    const count = areas.filter(area => toolkitTextPairSettings(area).has(toggle.name)).length;
    toggle.checked = count === areas.length;
    toggle.indeterminate = count > 0 && !toggle.checked;
  }
  for (const select of root.querySelectorAll("[data-toolkit-quote-style]")) {
    const modes = new Set(toolkitTextPairTargets(select.dataset.toolkitQuoteStyle, toolkitTextPairAuto.key).map(toolkitTextPairQuoteStyle));
    select.value = modes.size === 1 ? modes.values().next().value : "mixed";
  }
}

function toolkitTextPairMount(scope, container) {
  const grid = Po("div", "", "toolkit-text-pair-controls");
  for (const pair of toolkitTextPairList(scope)) {
    const label = Po("label", "", "toolkit-code-editor-help");
    const toggle = Po("input");
    toggle.type = "checkbox";
    toggle.name = pair.key;
    toggle.dataset.toolkitTextPairScope = scope;
    toggle.addEventListener("change", () => {
      for (const area of toolkitTextPairTargets(scope, pair.key)) {
        const current = toolkitTextPairSettings(area);
        if (toggle.checked) current.add(pair.key);
        else current.delete(pair.key);
        toolkitTextPairSave(area, current);
      }
      toolkitTextPairRefreshControls();
    });
    const example = Po("code", pair.sample ?? pair.open + " " + pair.close);
    example.setAttribute("aria-hidden", "true");
    label.append(toggle, example, Po("span", pair.title));
    grid.append(label);
  }
  const label = Po("label", "", "toolkit-quote-style");
  const select = Po("select");
  select.dataset.toolkitQuoteStyle = scope;
  for (const [value, title] of toolkitTextPairQuoteStyles) select.append(new Option(title, value));
  const mixed = new Option("Gemischt", "mixed");
  mixed.disabled = true;
  mixed.hidden = true;
  select.append(mixed);
  select.addEventListener("change", () => {
    for (const area of toolkitTextPairTargets(scope, toolkitTextPairAuto.key)) {
      const current = toolkitTextPairSettings(area);
      current.delete(toolkitTextPairSmart.key);
      current.delete(toolkitTextPairAuto.key);
      if (select.value === "german") current.add(toolkitTextPairSmart.key);
      if (select.value === "auto") current.add(toolkitTextPairAuto.key);
      toolkitTextPairSave(area, current);
    }
    toolkitQuoteSchedulePdfEvidence();
    toolkitTextPairRefreshControls();
  });
  label.append(Po("span", "Doppelte Anführungszeichen"), select);
  container.replaceChildren(label, grid);
  toolkitTextPairRefreshControls(container);
}

function toolkitTextPairMountSettings() {
  const scope = document.getElementById("toolkit-text-pair-settings-scope");
  const options = document.getElementById("toolkit-text-pair-settings-options");
  if (!scope || !options) return;
  for (const [area, title] of Object.entries(toolkitTextPairAppNames)) {
    const option = Po("option", title);
    option.value = area;
    scope.append(option);
  }
  const render = () => toolkitTextPairMount(scope.value, options);
  scope.addEventListener("change", render);
  render();
}

function toolkitTypingMountSettings() {
  const controls = [...document.querySelectorAll("[data-toolkit-typing-setting]")];
  const refresh = () => {
    const settings = toolkitTypingSettings();
    for (const toggle of controls) toggle.checked = settings[toggle.dataset.toolkitTypingSetting];
  };
  for (const toggle of controls) toggle.addEventListener("change", () => {
    const settings = toolkitTypingSettings();
    settings[toggle.dataset.toolkitTypingSetting] = toggle.checked;
    try { localStorage.setItem(toolkitTypingStorage, JSON.stringify(settings)); } catch {}
  });
  window.addEventListener("storage", event => {
    if (event.key !== toolkitTypingStorage && event.key !== null) return;
    toolkitTypingPreferences = undefined;
    refresh();
  });
  refresh();
}

queueMicrotask(() => {
  for (const area of Object.keys(toolkitTextPairNativeSelectors)) {
    registerToolkitAdvancedPanel(area, {
      key: "text-pairs", title: "Automatische Zeichenpaare", mount: container => toolkitTextPairMount(area, container),
    });
  }
  toolkitTextPairMountSettings();
  toolkitTypingMountSettings();
  for (const name of ["kulinna:documents", "kulinna:workspace-changed"]) document.addEventListener(name, () => {
    if (document.body.dataset.activeWorkspace === "pdf") toolkitQuoteSchedulePdfEvidence();
  });
  document.addEventListener("beforeinput", toolkitTextPairNativeInput);
  document.addEventListener("focusout", event => toolkitTextPairNativeMarkers.delete(event.target));
  document.addEventListener("compositionstart", event => toolkitTextPairComposing.add(event.target), true);
  document.addEventListener("compositionend", event => toolkitTextPairComposing.delete(event.target), true);
  window.addEventListener("storage", event => {
    if (event.key?.startsWith(toolkitTextPairStorage)) toolkitTextPairCache.delete(event.key.slice(toolkitTextPairStorage.length));
    else if (event.key === null) toolkitTextPairCache.clear();
    else return;
    if (document.body.dataset.activeWorkspace === "pdf") toolkitQuoteSchedulePdfEvidence();
    toolkitTextPairRefreshControls();
  });
});
