let toolkitPendingSpellMenu;

function toolkitSpellAtPoint(shape, event) {
  return shape && [...shape.getClientRects()].some(rect => rect.width > 0 && rect.height > 0 &&
    event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom);
}

function toolkitSpellAtOffset(token, offset) {
  return offset >= token.from && offset <= token.to;
}

function toolkitSpellNativeTarget(source, event, keyboard) {
  const field = toolkitSpellField(event.target);
  if (!field || field !== source?.field || source.text !== field.value) return null;
  const token = source.tokens.find(token => toolkitSpellIsIssue(token) && (keyboard ? toolkitSpellAtOffset(token, field.selectionStart)
    : toolkitSpellAtPoint(token.box, event)));
  return token ? toolkitSpellNativeIssue(source, token) : null;
}

function toolkitSpellNativeIssue(source, token) {
  const {field} = source;
  const from = token.replaceFrom ?? token.from;
  const to = token.to;
  const valid = () => field.isConnected && toolkitSpellField(field) === field && field.value === source.text;
  const show = () => { field.focus({preventScroll: true}); field.setSelectionRange(token.from, to); };
  return {token, source, field, focus: field, valid, show, replace(choice) {
    field.focus({preventScroll: true});
    field.setSelectionRange(from, to);
    // Native insertion preserves the field's undo history and fires its normal input listeners.
    if (!document.execCommand(choice ? "insertText" : "delete", false, choice)) {
      field.setRangeText(choice, from, to, "end");
      field.dispatchEvent(new InputEvent("input", {bubbles: true, inputType: "insertReplacementText", data: choice}));
    }
  }};
}

function toolkitSpellCodeTarget(run, token, keyboard, event) {
  if (!nt || !zn.contentDOM.contains(event.target) || !Number.isInteger(run.offset)) return null;
  const wordStart = run.offset + token.from;
  const from = run.offset + (token.replaceFrom ?? token.from);
  const to = run.offset + token.to;
  if (keyboard && (zn.state.selection.main.head < wordStart || zn.state.selection.main.head > to)) return null;
  const doc = zn.state.doc;
  const session = nt;
  if (doc.sliceString(wordStart, to) !== token.word) return null;
  const show = () => {
    zn.dispatch({selection: {anchor: wordStart, head: to}, scrollIntoView: true});
    zn.focus();
  };
  return {token, source: run, focus: zn.contentDOM, valid: () => nt === session && zn.state.doc === doc, show, replace(choice) {
    zn.dispatch({changes: {from, to, insert: choice}, selection: {anchor: from + choice.length}, userEvent: "input.replace"});
    zn.focus();
  }};
}

function toolkitSpellWriterTarget(run, token, keyboard, event) {
  const editor = De?.editor;
  if (!editor || !editor.view.dom.contains(event.target)) return null;
  const start = toolkitSpellPoint(run.nodes, token.from, false);
  const end = toolkitSpellPoint(run.nodes, token.to, true);
  if (!start || !end || !editor.view.dom.contains(start[0]) || !editor.view.dom.contains(end[0])) return null;
  const {view} = editor;
  const wordStart = view.posAtDOM(...start);
  const beginning = token.replaceFrom == null ? start : toolkitSpellPoint(run.nodes, token.replaceFrom, false);
  if (!beginning) return null;
  const from = view.posAtDOM(...beginning);
  const to = view.posAtDOM(...end);
  const {doc, selection} = view.state;
  if (keyboard && (selection.head < wordStart || selection.head > to) || doc.textBetween(wordStart, to) !== token.word) return null;
  const show = () => editor.chain().setTextSelection({from: wordStart, to}).scrollIntoView().focus().run();
  return {token, source: run, focus: view.dom, valid: () => De?.editor === editor && view.state.doc === doc, show, replace(choice) {
    view.dispatch(view.state.tr.insertText(choice, from, to));
    view.focus();
  }};
}

function toolkitSpellFindTarget(event) {
  const snapshot = toolkitSpellMarks;
  const area = document.body.dataset.activeWorkspace;
  if (!snapshot || snapshot.area !== area || snapshot.language !== toolkitSpellOptions.language) return null;
  const keyboard = event.clientX === 0 && event.clientY === 0;
  const field = toolkitSpellNativeTarget(snapshot.field, event, keyboard);
  if (field) return field;
  if (area !== "text" && area !== "writer") return null;
  for (const run of snapshot.runs) {
    if (!run.block.isConnected || run.nodes.some(part => part.node.data !== part.source)) continue;
    if (!run.block.contains(event.target) && !(keyboard && event.target.contains(run.block))) continue;
    for (const token of run.tokens) {
      if (!toolkitSpellIsIssue(token) || !keyboard && !toolkitSpellAtPoint(token.range, event)) continue;
      const target = area === "text" ? toolkitSpellCodeTarget(run, token, keyboard, event)
        : toolkitSpellWriterTarget(run, token, keyboard, event);
      if (target) return target;
    }
  }
  return null;
}

function toolkitSpellConsumeMenu() {
  const context = toolkitPendingSpellMenu;
  if (!context || context.used || !context.target.valid()) return null;
  context.used = true;
  return context;
}

function toolkitSpellIsIssue(token) {
  return Boolean((token.language || token.rule) && !token.ignored);
}

function toolkitSpellIssueItems({target, area, scope}) {
  const {token} = target;
  const items = [];
  if (token.rule) items.push({label: "Doppeltes Wort entfernen", icon: "spell-check", action: () => {
    if (target.valid()) target.replace("");
    toolkitSpellSchedule();
  }});
  items.push({label: "Einmal ignorieren", icon: "eye-off", action: () => toolkitSpellIgnoreIssue(target, area, scope)});
  if (scope) items.push({label: "Im Dokument ignorieren", icon: "file-text", action: () => toolkitSpellIgnoreIssue(target, area, scope, true)});
  if (!token.rule && toolkitSpellPersonalKey(token.word)) items.push({label: "Zum Wörterbuch hinzufügen", icon: "book-open", action: () => {
    if (target.valid()) toolkitSpellRememberWord(token.word, true);
  }});
  return items;
}

function toolkitSpellMenuItems(items, context) {
  const start = context.target.token.rule ? [] : [{label: "Korrekturen werden gesucht …", icon: "spell-check", disabled: true}];
  return [...start, ...toolkitSpellIssueItems(context), ...(items.length ? [null, ...items] : [])];
}

function toolkitSpellFillMenu(context, menu, entries, close, x, y) {
  if (!context || context.target.token.rule) return;
  const placeholder = menu.firstElementChild;
  const {target, language, area} = context;
  const {token} = target;
  void toolkitSpellRequestSuggestions(token.word, language, token.language).then(choices => {
    if (!menu.isConnected) return;
    if (!target.valid() || document.body.dataset.activeWorkspace !== area) {
      placeholder.remove();
      return;
    }
    if (!choices.length) {
      placeholder.replaceChildren(document.createTextNode("Keine Korrekturvorschläge"));
      return;
    }
    const buttons = choices.map(choice => {
      const button = Po("button");
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("role", "menuitem");
      button.setAttribute("aria-label", `Durch „${choice}“ ersetzen`);
      button.append(kv("spell-check"), document.createTextNode(choice));
      button.addEventListener("click", () => {
        close();
        if (target.valid() && document.body.dataset.activeWorkspace === area) target.replace(choice);
        toolkitSpellSchedule();
      });
      return button;
    });
    entries.unshift(...buttons);
    placeholder.replaceWith(...buttons);
    const padding = 8;
    const scale = toolkitInterfaceScale();
    menu.style.left = Math.max(padding, Math.min(x, innerWidth / scale - menu.offsetWidth - padding)) + "px";
    menu.style.top = Math.max(padding, Math.min(y, innerHeight / scale - menu.offsetHeight - padding)) + "px";
  });
}

function toolkitSpellFallbackItems(target) {
  const field = target.field;
  const selection = field ? field.value.slice(field.selectionStart, field.selectionEnd) : document.getSelection()?.toString();
  const copy = {label: "Kopieren", icon: "copy", action: async () => {
    try { await navigator.clipboard.writeText(selection || target.token.word); }
    catch {
      if (field && !selection && target.valid()) field.setSelectionRange(target.token.from, target.token.to);
      document.execCommand("copy");
    }
  }};
  if (!field) return [copy];
  const cut = selection && {label: "Ausschneiden", icon: "scissors", action: () => document.execCommand("cut")};
  const paste = {label: "Einfügen", icon: "clipboard-paste", action: async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && field === document.activeElement && target.valid()) document.execCommand("insertText", false, text);
    } catch { document.execCommand("paste"); }
  }};
  return [copy, cut, paste].filter(Boolean);
}

function toolkitSpellContextMenu(event) {
  if (!toolkitSpellOptions.enabled || !(event.target instanceof Element) ||
    event.shiftKey && event.button === 2 || event.target.closest(".toolkit-context-menu")) return;
  const target = toolkitSpellFindTarget(event);
  if (!target) return;
  const {focus, field} = target;
  const area = document.body.dataset.activeWorkspace;
  const language = toolkitSpellOptions.language;
  const current = {target, area, language, scope: toolkitSpellScope(area), keyboard: event.clientX === 0 && event.clientY === 0,
    used: false, host: event.target.closest("dialog:modal")};
  toolkitPendingSpellMenu = current;
  event.preventDefault();
  setTimeout(() => {
    if (toolkitPendingSpellMenu !== current) return;
    if (!current.used && target.valid() && area === document.body.dataset.activeWorkspace) {
      const rect = focus.getBoundingClientRect();
      const keyboard = event.clientX === 0 && event.clientY === 0;
      const presentSelection = field?.matches(toolkitPresentTextSelector)
        ? {...toolkitSnapshotPresentSelection(field), keyboard} : undefined;
      sd({x: event.clientX || rect.left, y: event.clientY || rect.bottom, anchor: focus,
        items: toolkitSpellFallbackItems(target), presentSelection});
    }
    toolkitPendingSpellMenu = undefined;
  }, 0);
}

function toolkitSpellMenuSelection(context, presentSelection) {
  if (presentSelection) return presentSelection;
  const field = context?.target.field;
  if (!field) return undefined;
  return {...toolkitSnapshotPresentSelection(field), keyboard: context.keyboard};
}
