"""0.98 · Keep title layout, transient previews and startup preferences off the focus path."""


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise RuntimeError(f"0.98 switch anchor: {old[:80]}")
        bundle = bundle.replace(old, new, 1)

    edit('toolkitDocumentTabMetrics.get(label.closest("#global-document-tabs"))?.update();',
         'toolkitDocumentTabMetrics.get(label.closest("#global-document-tabs"))?.update(label);')
    edit('''  let frame;
  function update() {
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      const labels = Array.from(tabs.querySelectorAll(".toolkit-tab-label"), label => ({''',
         '''  let frame, all = false;
  const changed = new Set();
  function update(label) {
    // ResizeObserver, column counts, unlocked tabs and new fonts invalidate all widths.
    if (label instanceof HTMLElement) changed.add(label);
    else all = true;
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      const pending = all ? tabs.querySelectorAll(".toolkit-tab-label") :
        [...changed].filter(label => tabs.contains(label));
      all = false;
      changed.clear();
      const labels = Array.from(pending, label => ({''')
    edit('const h=new Map(records.map(record=>[record.documentKey,{...record,app:t[record.workspace]}]));',
         '''const h=new Map(), active98=new Map();
for(const record of records){
  if(!record.nativeWindow && record.active)active98.set(record.workspace,record.documentKey);
  h.set(record.documentKey,{...record,app:t[record.workspace]});
}''')
    edit('const f=overview?undefined:records.findLast(record=>!record.nativeWindow&&record.workspace===area&&record.active)?.documentKey;',
         'const f=overview?undefined:active98.get(area);')
    edit('const disabled=!records.some(record=>record.workspace===workspace&&!record.nativeWindow&&record.active);',
         'const disabled=!active98.has(workspace);')
    edit('''    try { localStorage.setItem("kulinna-toolkit-start-area", current()); } catch {}
  }
  document.addEventListener("kulinna:workspace-changed", rememberWorkspace);''',
         '''    pendingArea98 = current();
    clearTimeout(saveArea98);
    saveArea98 = setTimeout(flushArea98, 120);
  }
  let pendingArea98, saveArea98;
  function flushArea98() {
    if (pendingArea98 === undefined) return;
    clearTimeout(saveArea98);
    try { localStorage.setItem("kulinna-toolkit-start-area", pendingArea98); } catch {}
    pendingArea98 = undefined;
  }
  window.addEventListener("pagehide", flushArea98);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flushArea98(); });
  document.addEventListener("kulinna:workspace-changed", rememberWorkspace);''')
    edit('''const measurements82 = Array.from(document.querySelectorAll(".toolkit-home-filename[data-filename]"), name=>{
      const {name:filename}''',
         '''const measurements82 = Array.from(document.querySelectorAll(".toolkit-home-filename[data-filename]"), name=>{
      if (name.closest("[hidden]")) return null;
      const {name:filename}''')
    edit('function toolkitShowDocumentPeek(anchor, record, readBlob, delay, tab = false) {',
         '''// A switch can race a hover timer. Resume only the latest intent after focus and paint.
let previewBarrier98;
function switching98() {
  toolkitStopDocumentPeek();
  const barrier = new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  previewBarrier98 = barrier;
  barrier.then(() => { if (previewBarrier98 === barrier) previewBarrier98 = undefined; });
}
function toolkitShowDocumentPeek(anchor, record, readBlob, delay, tab = false) {''')
    edit('if(t!=="home")caller91=null;toolkitEditors82?.preload(t);',
         'if(t!==_u)switching98();if(t!=="home")caller91=null;toolkitEditors82?.preload(t);')
    edit('if(!alreadyVisible)n(t.workspace,{focus:!1});',
         'if(!alreadyVisible)n(t.workspace,{focus:!1});else switching98();')
    edit('preview.timer = setTimeout(async () => {\n    if (!anchor.isConnected',
         '''preview.timer = setTimeout(async () => {
    while (previewBarrier98 && !controller.signal.aborted) await previewBarrier98;
    if (controller.signal.aborted) return;
    if (!anchor.isConnected''')
    edit('ticket.timer = setTimeout(async () => {\n      if (intent !== ticket) return;',
         '''ticket.timer = setTimeout(async () => {
      while (previewBarrier98 && intent === ticket) await previewBarrier98;
      if (intent !== ticket) return;''')
    # The editor is already mounted when returning to its current document.
    # Do not retrigger openDocument (selection restoration and file handlers).
    edit('e[t.workspace]?.openDocument?.(t.id,{focus:!1})}function a7e',
         '''if(!alreadyVisible && (t.workspace==="writer"||t.workspace==="text") &&
   !document.body.dataset.overview && document.body.dataset.activeWorkspace===t.workspace &&
   e[t.workspace]?.documents().some(d=>d.active&&d.id===t.id))return;
e[t.workspace]?.openDocument?.(t.id,{focus:!1})}function a7e''')
    # Batch focus with workspace mutations within the same event, before paint.
    edit('    us(workspace, details);\n    if (forceOverview && workspace === "invoice")',
         '''    if ((workspace==="writer" || workspace==="text") && !Object.keys(details).length) {
      us(workspace,{focus:false});
      const before98=document.activeElement;
      queueMicrotask(()=>{
        if (_u===workspace && !document.body.dataset.overview && va("toolkit-preferences").hidden &&
            (document.activeElement===before98||document.activeElement===document.body) &&
            !document.querySelector("dialog:modal")) Ls[workspace]?.focus?.();
      });
    } else us(workspace, details);
    if (forceOverview && workspace === "invoice")''')
    return header, bundle
