const toolkitSelectionAnchors = new WeakMap();

function toolkitAdditiveSelection(event) {
  return !event.altKey && (event.ctrlKey || event.metaKey);
}

function toolkitSelectionModified(event) {
  return !event.altKey && (event.shiftKey || toolkitAdditiveSelection(event));
}

function toolkitRememberSelectionAnchor(owner, context, id) {
  if (id == null) toolkitSelectionAnchors.delete(owner);
  else toolkitSelectionAnchors.set(owner, {context, id});
}

function toolkitSelectionRange(owner, context, order, target, fallback, current, event) {
  if (!event.shiftKey || event.altKey) {
    toolkitRememberSelectionAnchor(owner, context, target);
    return null;
  }
  const saved = toolkitSelectionAnchors.get(owner);
  const anchor = saved?.context === context && order.includes(saved.id) ? saved.id : order.includes(fallback) ? fallback : target;
  const from = order.indexOf(anchor);
  const to = order.indexOf(target);
  if (from < 0 || to < 0) return null;
  toolkitRememberSelectionAnchor(owner, context, anchor);
  const range = order.slice(Math.min(from, to), Math.max(from, to) + 1);
  return toolkitAdditiveSelection(event) ? [...new Set([...current, ...range])] : range;
}

function toolkitCodeSelectionAt(head, event) {
  const selection = zn.state.selection;
  if (event.shiftKey) return selection.replaceRange(selection.main.extend(head));
  if (!toolkitAdditiveSelection(event)) return Ze.single(head);
  return selection.ranges.length > 1 && wht(selection, head) || selection.addRange(Ze.cursor(head));
}

function toolkitCodePasteSelections(view, packet) {
  if (view.state.selection.ranges.length < 2) return false;
  const text = Twt(packet);
  if (text) view.dispatch(view.state.replaceSelection(text), {userEvent: "input.paste"});
  view.focus();
  return true;
}

function toolkitPresentSelectGesture(id, event, order = yt().objects.map(item => item.id)) {
  const slide = yt();
  const range = toolkitSelectionRange(slide, null, order, id, La, Ho().map(item => item.id), event);
  if (range) {
    toolkitPresentIsolation = undefined;
    na.clear();
    for (const member of toolkitPresentLinkedObjects(slide.objects.filter(item => range.includes(item.id)))) na.add(member.id);
  }
  $O(id, !range && toolkitAdditiveSelection(event));
}

function toolkitDesignSelectGesture(id, event) {
  const {layers, artboardId} = Re.document;
  const range = toolkitSelectionRange(Re, artboardId, layers.map(layer => layer.id), id, Re.selected.at(-1), Re.selected, event);
  if (!range) {
    F1(id, toolkitAdditiveSelection(event) || Re.extendSelection);
    return;
  }
  toolkitIsolatedCanvasMembers.delete(Re);
  Re.selected = [...new Set(layers.filter(layer => range.includes(layer.id)).flatMap(layer => HU(layers, layer).map(member => member.id)))];
  z0();
}

function toolkitMotionSelectGesture(layer, event) {
  const {layers} = qt();
  const range = toolkitSelectionRange(Ue, null, layers.map(item => item.id), layer.id, Ue.selectedId,
    Bf().map(item => item.id), event);
  const members = range && [...new Set(layers.filter(item => range.includes(item.id)).flatMap(item => HU(layers,item).map(member => member.id)))];
  Qk(layer, Ue.time, !range && toolkitAdditiveSelection(event), members);
}

function toolkitBindReferenceSelection(row, id, visible) {
  row.addEventListener("click", event => {
    if (event.button !== 0 || event.target.closest("a, [data-ref-source-action], button:not([data-ref-source]), input:not([data-ref-check])")) return;
    const list = Ne("refs-records");
    const range = toolkitSelectionRange(list, null, visible.map(record => record.id), id, vi, zc, event);
    if (!range && !toolkitAdditiveSelection(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (range) {
      zc.clear();
      for (const source of range) zc.add(source);
    } else if (zc.has(id)) zc.delete(id);
    else zc.add(id);
    // The browser rolls a canceled checkbox activation back after the event.
    queueMicrotask(() => {
      for (const checkbox of list.querySelectorAll("[data-ref-check]")) {
        checkbox.checked = zc.has(checkbox.dataset.refCheck);
        checkbox.closest("tr").classList.toggle("checked", checkbox.checked);
      }
      jat(visible);
    });
  }, {capture:true});
}

const toolkitPdfPageSelections = new WeakMap();

function toolkitPdfSelectedPages() {
  const pages = Be?.project.pages;
  if (!pages) return [];
  const selection = toolkitPdfPageSelections.get(Be);
  const selected = selection && pages.filter(page => selection.has(page));
  return selected?.length ? selected : [pages[Be.page]].filter(Boolean);
}

function toolkitResetPdfPageSelection(index) {
  toolkitPdfPageSelections.delete(Be);
  toolkitRememberSelectionAnchor(Be, null, Be.project.pages[index]);
}

function toolkitPdfPageGesture(index, event) {
  const pages = Be?.project.pages;
  const target = pages?.[index];
  if (!target) return;
  const previous = toolkitPdfSelectedPages();
  const range = toolkitSelectionRange(Be, null, pages, target, Di(), previous, event);
  if (range) toolkitPdfPageSelections.set(Be, new Set(range));
  else if (toolkitAdditiveSelection(event)) {
    const selected = new Set(previous);
    if (selected.has(target)) selected.delete(target);
    else selected.add(target);
    toolkitPdfPageSelections.set(Be, selected);
  } else {
    gv(index);
    return;
  }
  if (!toolkitAdditiveSelection(event) || range) gv(index, true);
  else {
    toolkitPaintPdfPageSelection(Pe("pdf-page-list"));
    toolkitPdfPageActions();
  }
}

function toolkitPaintPdfPageSelection(list) {
  const selected = Be && toolkitPdfPageSelections.get(Be);
  for (const button of list.querySelectorAll("button[data-index]")) {
    button.setAttribute("aria-pressed", String(Boolean(selected?.has(Be.project.pages[Number(button.dataset.index)]))));
  }
}

function toolkitPdfPageActions() {
  const selected = new Set(toolkitPdfSelectedPages());
  const pages = Be?.project.pages ?? [];
  for (const [command, offset] of [["pdf-move-up", -1], ["pdf-move-down", 1]]) {
    Pe(command).disabled = !pages.some((page, index) => selected.has(page) && pages[index + offset] && !selected.has(pages[index + offset]));
  }
  Pe("pdf-remove-page").disabled = selected.size >= pages.length;
}

function Hlt(offset) {
  if (!Be || Pe(offset < 0 ? "pdf-move-up" : "pdf-move-down").disabled) return;
  const selected = new Set(toolkitPdfSelectedPages());
  const current = Di();
  const pages = Be.project.pages;
  ic(() => {
    for (let step = 0; step < pages.length; step++) {
      const index = offset < 0 ? step : pages.length - 1 - step;
      const target = index + offset;
      if (pages[target] && selected.has(pages[index]) && !selected.has(pages[target])) {
        [pages[index], pages[target]] = [pages[target], pages[index]];
      }
    }
    Be.page = pages.indexOf(current);
  }, {pages:true});
  Bn(selected.size === 1 ? "Seite verschoben." : selected.size + " Seiten verschoben.");
}

function xrn() {
  const selected = new Set(toolkitPdfSelectedPages());
  if (!selected.size || selected.size >= z1()) return;
  const current = Di();
  ic(() => {
    const pages = Be.project.pages.filter(page => !selected.has(page));
    const previous = pages.indexOf(current);
    Be.page = previous < 0 ? Math.min(Be.page, pages.length - 1) : previous;
    Be.project.pages = pages;
    toolkitResetPdfPageSelection(Be.page);
  }, {pages:true});
  Bn(selected.size === 1 ? "Seite gelöscht." : selected.size + " Seiten gelöscht.");
}

function toolkitRotatePdfPages(rotation) {
  const selected = toolkitPdfSelectedPages();
  if (!selected.length) return;
  ic(() => {
    for (const page of selected) page.rotation = Ty(page.rotation + rotation);
  }, {pages:true});
  Bn((selected.length === 1 ? "Seite" : selected.length + " Seiten") + " um 90° nach " + (rotation < 0 ? "links" : "rechts") + " gedreht.");
}

function toolkitPdfExtractSelection() {
  const selected = new Set(toolkitPdfSelectedPages());
  return Be.project.pages.flatMap((page,index) => selected.has(page) ? [index + 1] : []).join(", ");
}

const toolkitLocalSelectedFiles = new Set();

function toolkitLocalArchiveRows() {
  return [...document.querySelectorAll("#home-archived-documents [data-toolkit-selectable-file]")];
}

function toolkitPaintLocalFileSelection(row, button = row.querySelector(".home-document-open")) {
  const selected = toolkitLocalSelectedFiles.has(row.dataset.toolkitSelectableFile);
  row.toggleAttribute("data-toolkit-file-selected", selected);
  button?.setAttribute("aria-pressed", String(selected));
}

function toolkitLocalDocumentSelection(triggerId) {
  const ids = toolkitLocalArchiveRows().map(row => row.dataset.toolkitSelectableFile).filter(id => toolkitLocalSelectedFiles.has(id));
  return ids.length && (!triggerId || ids.includes(triggerId)) ? ids : undefined;
}

function toolkitBindLocalFileSelection(row, button, id) {
  row.dataset.toolkitSelectableFile = id;
  toolkitPaintLocalFileSelection(row, button);
  row.addEventListener("click", event => {
    if (!button.contains(event.target) || event.button !== 0) return;
    const list = document.getElementById("home-archived-documents");
    const rows = toolkitLocalArchiveRows();
    if (!list?.contains(row)) return;
    const order = rows.map(item => item.dataset.toolkitSelectableFile);
    const current = order.filter(item => toolkitLocalSelectedFiles.has(item));
    const range = toolkitSelectionRange(list, null, order, id, current.at(-1), current, event);
    const next = range ?? (toolkitAdditiveSelection(event) ? current.includes(id) ? current.filter(item=>item!==id) : [...current,id] : []);
    toolkitLocalSelectedFiles.clear();
    for (const item of next) toolkitLocalSelectedFiles.add(item);
    for (const item of rows) toolkitPaintLocalFileSelection(item);
    if (toolkitSelectionModified(event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, {capture:true});
}

function toolkitZipFileGesture(list, selection, id, event) {
  if (selection.busy()) return;
  const order = [...list.querySelectorAll('[data-tree-key^="file:"]')].map(button => button.dataset.treeKey.slice(5));
  const current = order.filter(selection.includes);
  const range = toolkitSelectionRange(list, null, order, id, current.at(-1), current, event);
  if (range && selection.setVisibleSelection) selection.setVisibleSelection(order, range);
  else selection.change([id], !selection.includes(id));
}

const toolkitPdfAnnotationSelections = new WeakMap();

function toolkitPdfAnnotationSelected(id) {
  const page = Di();
  const active = Be?.marked;
  const selected = toolkitPdfAnnotationSelections.get(page);
  if (selected && (active ? selected.has(active) : !selected.size)) return selected.has(id);
  if (selected) toolkitPdfAnnotationSelections.delete(page);
  return id === active;
}

function toolkitPdfSelectedAnnotations() {
  return Di()?.marks.filter(mark => toolkitPdfAnnotationSelected(mark.id)) ?? [];
}

function toolkitPdfAnnotationGesture(id, event) {
  const page = Di();
  if (!page) return false;
  const current = toolkitPdfSelectedAnnotations().map(mark => mark.id);
  const range = toolkitSelectionRange(page, null, page.marks.map(mark => mark.id), id, Be.marked, current, event);
  if (!range && !toolkitAdditiveSelection(event)) return false;
  const members = new Set((range ?? [id]).flatMap(key => {
    const group = toolkitPdfLinkedMarks(page, page.marks.find(mark => mark.id === key));
    return group.length ? group.map(mark => mark.id) : [key];
  }));
  const selected = range ? members : new Set(current);
  if (!range) {
    const toggle = selected.has(id) ? "delete" : "add";
    for (const member of members) selected[toggle](member);
  }
  toolkitPdfAnnotationSelections.set(page, selected);
  toolkitPdfIsolatedMarks.delete(page);
  EY(selected.has(id) ? id : [...selected].at(-1), false, true);
  return true;
}

function toolkitBindPdfAnnotationSelection(element, page, mark) {
  const editing = event => event.target.closest("input, textarea, select, [contenteditable], [data-grip], .pdf-text-grip");
  element.addEventListener("pointerdown", event => {
    if (page !== Di() || event.button !== 0 || editing(event)) return;
    if (!toolkitPdfAnnotationGesture(mark.id, event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    element.focus({preventScroll:true});
  }, {capture:true});
  element.addEventListener("click", event => {
    if (!toolkitSelectionModified(event) || editing(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture:true});
}

function toolkitRemovePdfSelectedAnnotations() {
  const page = Di();
  const selected = new Set(toolkitPdfSelectedAnnotations());
  if (!selected.size) return;
  ic(() => {
    page.marks = page.marks.filter(mark => !selected.has(mark));
    toolkitPdfAnnotationSelections.delete(page);
    Be.marked = null;
  });
  Bn(selected.size === 1 ? "Anmerkung gelöscht." : selected.size + " Anmerkungen gelöscht.");
}
