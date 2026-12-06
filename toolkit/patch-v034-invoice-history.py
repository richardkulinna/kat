"""Install transaction history and scoped clipboard handling for invoice templates."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Invoice history patch expected one occurrence of {old[:110]!r}.")
    return source.replace(old, new, 1)


def apply(header, bundle):
    helper = (ROOT / "toolkit-v034-invoice-history.js").read_text(encoding="utf-8")
    anchor = 'const toolkitInvoiceKey = '
    bundle = replace(bundle, anchor, helper + "\n" + anchor)
    header = replace(header, '</head>', '''<style>
.invoice-editorial-history { display: inline-flex; gap: .3rem; flex: 0 0 auto; align-items: center }
</style>
</head>''')
    bundle = replace(bundle, '''    form.addEventListener("input", event => { if (event.target.type !== "file") setDirty(); });
    const saveForm = async () => {''', '''    const originalTemplateLayout = layout;
    const templateName = kind === "templates" ? controls.get("name") : null;
    const originalTemplateName = templateName?.value.trim();
    function syncTemplateDirty() {
      const dirty = !toolkitInvoiceLayoutEqual(originalTemplateLayout, layout) ||
        templateName.value.trim() !== originalTemplateName;
      form.dataset.dirty = String(dirty);
      if (archive) archive.disabled = dirty;
    }
    form.addEventListener("input", event => {
      if (event.target === templateName) syncTemplateDirty();
      else if (event.target.type !== "file") setDirty();
    });
    const saveForm = async () => {''')
    bundle = replace(bundle, '''    if (kind === "templates") form.append(editInvoiceLayout(layout, proposed => {
      layout = proposed;
      setDirty();
    }));''', '''    if (kind === "templates") form.append(editInvoiceLayout(layout, proposed => {
      layout = proposed;
      syncTemplateDirty();
    }));''')
    update = '''    function update(values, refresh = false) {
      layout = toolkitInvoiceLayout({...layout, ...values});'''
    bundle = replace(bundle, update, '''    let templateHistory;
    function update(values, refresh = false, snapshot = false) {
      const next = toolkitInvoiceLayout(snapshot ? values : {...layout, ...values});
      if (toolkitInvoiceLayoutEqual(layout, next)) return;
      templateHistory?.record();
      layout = next;''')
    bundle = replace(bundle, '''    function setLayout(values) {
      update(values);
      addRule.hidden''', '''    function setLayout(values, snapshot = false) {
      update(values, false, snapshot);
      addRule.hidden''')
    bundle = replace(bundle, '''      input.addEventListener(input.type === "color" ? "input" : "change", () =>
        change(input.type === "number" ? input.valueAsNumber : input.type === "checkbox" ? input.checked : input.value));''',
        '''      if (input.type === "color") {
        input.addEventListener("input", () => templateHistory.batch(input, () => change(input.value)));
        input.addEventListener("change", () => templateHistory.endBatch(input));
        input.addEventListener("blur", () => templateHistory.endBatch(input));
      } else {
        input.addEventListener("change", () =>
          change(input.type === "number" ? input.valueAsNumber : input.type === "checkbox" ? input.checked : input.value));
      }''')
    anchor = '''    document.dispatchEvent(new CustomEvent("kulinna:invoice-template-editor", '''
    bundle = replace(bundle, anchor, '''    function focusTemplateBox() {
      const target = handles.querySelector('[data-box-key="' + CSS.escape(selected) + '"]');
      (target ?? toolbar.querySelector(".invoice-editorial-history button:enabled"))?.focus({preventScroll: true});
    }

    templateHistory = toolkitInvoiceTemplateHistory({
      section, toolbar, tool, getState: () => ({layout, selected}), announce: report,
      busy: () => Boolean(gesture), focusedBox: () => handles.contains(document.activeElement),
      restore(state, focus) {
        selected = state.selected;
        setLayout(state.layout, true);
        if (focus) focusTemplateBox();
      },
      remove(key) {
        const editorial = layout.editorial;
        setLayout({editorial: {...editorial, decorations: editorial.decorations.filter(item => item.id !== key)}});
        focusTemplateBox();
      },
      updateStyle(key, style) {
        if (key !== selected) select(key);
        updateBox(key, style, true);
      },
      add(item, key) {
        const editorial = layout.editorial;
        const id = $e();
        const anchor = editableBox(key);
        const source = item.plain ? {x: 38, y: 120, width: 250, height: 48, ...item.box} : item.box;
        const box = toolkitInvoiceEditorialBox({...source, type: item.type}, id, layout.customFont);
        const origins = item.plain && anchor ? {...box, x: anchor.x, y: anchor.y} : box;
        const candidates = [12, 24, 36, 48, -12, -24, -36, 0].map(offset => moved(origins, offset, offset));
        const position = candidates.find(({x, y}) => (item.plain || x !== box.x || y !== box.y) &&
          !editorial.decorations.some(other => other.x === x && other.y === y)) ?? candidates[0];
        const decoration = {...box, ...position, id, type: item.type,
          text: item.type === "text" ? String(source.text ?? "").slice(0, 240) : ""};
        setLayout({editorial: {...editorial, decorations: [...editorial.decorations, decoration]}});
        select(id, true);
        return true;
      },
    });
''' + anchor)
    return header, bundle
