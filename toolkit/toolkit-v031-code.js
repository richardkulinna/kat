const toolkitCodePairs = new Map([["(", ")"], ["[", "]"], ["{", "}"]]);
const toolkitCodeClosers = new Set(toolkitCodePairs.values());

// Position effects let CodeMirror map auto-inserted closers through multi-cursor edits.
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
    for (const [position, char] of previous) {
      const current = transaction.changes.mapPos(position, 1, lc.TrackAfter);
      if (current !== null && transaction.newDoc.sliceString(current, current + 1) === char) mapped.set(current, char);
    }
    for (const effect of transaction.effects) {
      if (effect.is(toolkitCodeAddCloser)) mapped.set(effect.value.position, effect.value.char);
    }
    return mapped;
  },
});

const toolkitCodeAutoPairInput = Dt.inputHandler.of((view, from, to, char) => {
  const {state} = view;
  const closer = toolkitCodePairs.get(char);
  if (state.readOnly || view.composing || (!closer && !toolkitCodeClosers.has(char))) return false;
  if (state.selection.main.from !== from || state.selection.main.to !== to) return false;
  const markers = state.field(toolkitCodeAutoClosers);
  let paired = false;
  const changes = state.changeByRange(range => {
    const next = state.sliceDoc(range.to, range.to + 1);
    if (!closer && range.empty && markers.get(range.from) === char) {
      paired = true;
      return {range: Ze.cursor(range.from + 1)};
    }
    // Let typing before a word behave like plain insertion. An explicit selection can be wrapped.
    if (closer && (!range.empty || !next || /[\s)\]}:;>,]/u.test(next))) {
      paired = true;
      const selected = state.sliceDoc(range.from, range.to);
      return {
        changes: {from: range.from, to: range.to, insert: char + selected + closer},
        range: Ze.range(range.anchor + 1, range.head + 1),
        effects: toolkitCodeAddCloser.of({position: range.to + 1, char: closer}),
      };
    }
    return {changes: {from: range.from, to: range.to, insert: char}, range: Ze.cursor(range.from + 1)};
  });
  if (!paired) return false;
  view.dispatch({...changes, scrollIntoView: true, userEvent: 'input.type'});
  return true;
});

function toolkitCodeDeleteAutoPair(view) {
  const {state} = view;
  if (state.readOnly || view.composing) return false;
  const markers = state.field(toolkitCodeAutoClosers);
  const belongsToPair = range => {
    if (!range.empty || range.from === 0) return false;
    const closer = markers.get(range.from);
    return closer !== undefined && closer === toolkitCodePairs.get(state.sliceDoc(range.from - 1, range.from));
  };
  if (!state.selection.ranges.every(belongsToPair)) return false;
  const changes = state.changeByRange(range => ({
    changes: {from: range.from - 1, to: range.from + 1},
    range: Ze.cursor(range.from - 1),
  }));
  view.dispatch({...changes, scrollIntoView: true, userEvent: 'delete.backward'});
  return true;
}

function toolkitCodeConvenience(stored) {
  return {
    closeBrackets: stored?.closeBrackets === true,
    matchBrackets: stored?.matchBrackets !== false,
    indentOnSyntax: stored?.indentOnSyntax !== false,
  };
}

function toolkitCodeEditing() {
  return [
    jf.matchBrackets ? jAe() : [],
    jf.indentOnSyntax ? bAe() : [],
    jf.closeBrackets ? [toolkitCodeAutoClosers, toolkitCodeAutoPairInput,
      Vf.high(a2.of([{key: 'Backspace', run: toolkitCodeDeleteAutoPair}]))] : [],
  ];
}

const toolkitCodeLineEndingNames = {"\r\n": "CRLF", "\r": "CR", "\n": "LF"};

function toolkitCodeStatusText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function toolkitCodeUpdateStatus(caretOnly) {
  const visible = Boolean(nt);
  if (snt.hidden === visible) snt.hidden = !visible;
  if (!nt) return;
  const {doc, selection: {main: {head}}} = zn.state;
  const line = doc.lineAt(head);
  toolkitCodeStatusText(lnt, `Zeile ${line.number}, Spalte ${head - line.from + 1}`);
  // In mixed-ending files this comparison can read every line after an equivalent reinsert.
  // A move changes the caret only. The other callers update file metadata and document content.
  if (caretOnly) return;
  const ending = toolkitCodeLineEndingNames[nt.lineEnding];
  const mixed = nt.mixedEndings && doc.eq(nt.originalText);
  toolkitCodeStatusText(FZt, vF(zs(nt)));
  toolkitCodeStatusText(qZt, nt.format.label);
  toolkitCodeStatusText(ent, mixed ? "Gemischt" : ending);
  const explanation = mixed ? `Gemischte Zeilenenden. Beim Speichern mit Änderungen gilt ${ending}.` : `Zeilenenden · ${ending}`;
  if (ent.title !== explanation) ent.title = explanation;
  const project = nt.project?.title ?? "";
  if (lK.hidden === Boolean(nt.project)) lK.hidden = !nt.project;
  toolkitCodeStatusText(lK, project);
  if (lK.title !== project) lK.title = project;
}

const toolkitCodeMarkdownSyntax = SAe(w8.define([
  {tag: ae.heading, class: 'toolkit-code-markdown-heading'},
  {tag: ae.quote, class: 'toolkit-code-markdown-quote'},
  {tag: ae.monospace, class: 'toolkit-code-markdown-mono'},
  {tag: ae.link, class: 'toolkit-code-markdown-link'},
  {tag: ae.processingInstruction, class: 'toolkit-code-markdown-mark'},
]));

function toolkitCodeMarkdownPreview(source, theme) {
  const parsed = uue(Ni.parse(source, {async: false}));
  const tasks = parsed.content.querySelectorAll('li > input[type="checkbox"][disabled], li > p:first-child > input[type="checkbox"][disabled]');
  for (const checkbox of tasks) {
    const icon = document.createElement('span');
    icon.className = 'toolkit-markdown-task-status';
    const done = checkbox.hasAttribute('checked');
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', done ? 'Erledigt' : 'Offen');
    icon.textContent = done ? '✓' : '';
    checkbox.closest('li').classList.add('toolkit-markdown-task');
    checkbox.replaceWith(icon);
  }
  // Keep the existing Code sanitization, image policy and sandbox for Markdown HTML.
  const safe = uue(vLe(parsed));
  for (const table of safe.content.querySelectorAll('table')) {
    const wrap = document.createElement('div');
    wrap.className = 'toolkit-markdown-table';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Tabelle');
    table.replaceWith(wrap);
    wrap.append(table);
  }
  const mode = theme === 'dark' ? 'dark' : 'light';
  return U_(`<article class="toolkit-markdown-preview" data-theme="${mode}">${safe.innerHTML}</article>`,
    toolkitCodeMarkdownPreviewStyles);
}

queueMicrotask(() => {
  if (typeof registerToolkitAdvancedPanel !== 'function') return;
  registerToolkitAdvancedPanel('text', {
    title: 'Editor-Hilfen',
    mount(container) {
      const fields = [
        ['closeBrackets', 'Klammern automatisch schließen'],
        ['matchBrackets', 'Klammerpaare hervorheben'],
        ['indentOnSyntax', 'Bei Syntaxzeichen automatisch einrücken'],
      ];
      for (const [key, title] of fields) {
        const label = document.createElement('label');
        label.className = 'toolkit-code-editor-help';
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.name = key;
        toggle.checked = jf[key];
        toggle.addEventListener('change', () => {
          jf[key] = toggle.checked;
          WZt();
        });
        label.append(toggle, title);
        container.append(label);
      }
    },
  });
});
