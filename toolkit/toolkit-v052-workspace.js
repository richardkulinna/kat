let toolkitWheelZoom;
let toolkitWheelZoomFunction;
const toolkitWorkspaceZoomLevels = new Map();

function toolkitZoomPercent(current, detail, minimum, maximum, standard = 100) {
  const request = Number.isFinite(detail.percent) ? detail.percent :
    detail.direction === 0 ? standard : current + (detail.deltaPercent ?? detail.direction * 10);
  const target = Math.max(minimum, Math.min(maximum, Math.round(request)));
  toolkitWorkspaceZoomLevels.set(act(), target);
  return target;
}

function toolkitZoomSelectOption(select, value) {
  const transient = select.querySelector("[data-toolkit-fine-zoom]");
  if (transient?.value === value) return value;
  for (const option of Array.from(select.options)) {
    if (option !== transient && Number(option.value) === Number(value)) {
      transient?.remove();
      return option.value;
    }
  }
  const option = transient ?? new Option();
  option.dataset.toolkitFineZoom = "";
  option.value = value;
  option.textContent = Math.round(Number(value) * 100) + " %";
  select.append(option);
  return value;
}

function toolkitQueueWheelZoom(event) {
  const area = act();
  if ((!event.ctrlKey && !event.metaKey) || event.altKey || !event.deltaY ||
      !oct.includes(area) || document.body.dataset.overview || document.querySelector("dialog:modal")) return;
  const time = performance.now();
  if (!toolkitWheelZoom || toolkitWheelZoom.area !== area || time - toolkitWheelZoom.time > 280) {
    if (toolkitWheelZoom?.frame) cancelAnimationFrame(toolkitWheelZoom.frame);
    toolkitWheelZoom = {area, time, delta:0, frame:0};
  }
  event.preventDefault();
  const state = toolkitWheelZoom;
  const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  state.delta = Math.max(-35, Math.min(35, state.delta - pixels * .045));
  state.time = time;
  state.point = {x:event.clientX, y:event.clientY};
  if (state.frame) return;
  state.frame = requestAnimationFrame(() => {
    state.frame = 0;
    if (state.area !== act() || document.body.dataset.overview) return;
    const step = Math.trunc(state.delta);
    if (!step) return;
    state.delta -= step;
    toolkitWheelZoomFunction(Math.sign(step), state.point, step);
  });
}

function toolkitOpenDirectZoom() {
  const area = act();
  if (!oct.includes(area) || document.body.dataset.overview || document.querySelector("dialog:modal")) return false;
  const dialog = document.createElement("dialog");
  dialog.className = "toolkit-dialog toolkit-direct-zoom";
  const labelId = "toolkit-direct-zoom-heading";
  dialog.setAttribute("aria-labelledby", labelId);
  dialog.innerHTML = `<form method="dialog">
    <h2 id="${labelId}">Zoom einstellen</h2>
    <label>Zoom in Prozent <input type="number" step="1" min="2" max="350" required></label>
    <div class="dialog-actions">
      <button value="cancel" formnovalidate>Abbrechen</button>
      <button class="primary" value="apply">Anwenden</button>
    </div>
  </form>`;
  const field = dialog.querySelector("input");
  field.value = toolkitWorkspaceZoomLevels.get(area) ?? 100;
  const returnFocus = document.activeElement;
  dialog.addEventListener("close", () => {
    const apply = dialog.returnValue === "apply";
    const percent = field.valueAsNumber;
    dialog.remove();
    if (apply && act() === area) toolkitWheelZoomFunction(1, undefined, undefined, percent);
    if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus({preventScroll:true});
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  field.select();
  return true;
}

function toolkitInstallWorkspaceGround() {
  const areas = {
    writer:"#writer-scroll", slides:"#slides-viewport",
    data:"#data-scroll", design:"#design-viewport", motion:"#motion-viewport",
    pdf:"#pdf-viewer", references:"#refs-body", text:"#text-workspace .cm-editor",
    invoice:"#invoice-workspace .invoice-editorial-paper-scroll:not([hidden]), #invoice-workspace",
  };
  const accent = {writer:"#0c7ffb",slides:"#fc4d4d",data:"#04dea6",design:"#7d67fc",
    motion:"#fba529",pdf:"#fc4d4d",references:"#7d67fc",text:"#0c7ffb",invoice:"#ffcf46"};
  let current;
  let shift;
  let refresh;
  const update = () => {
    const area = document.body.dataset.activeWorkspace;
    const workspace = document.getElementById(area + "-workspace");
    const viewport = areas[area] && [...document.querySelectorAll(areas[area])].reverse().find(node => !node.closest("[hidden]"));
    const drawn = viewport && !document.body.dataset.overview && !workspace?.hidden;
    if (current?.viewport === viewport && drawn) return;
    if (current) {
      current.controller.abort();
      current.glass.remove();
      current.viewport.classList.remove("toolkit-editor-ground", "toolkit-editor-ground-position");
      current.viewport.style.removeProperty("--toolkit-workspace-ground-ink");
      current = undefined;
    }
    cancelAnimationFrame(shift);
    shift = undefined;
    if (!drawn) return;
    viewport.classList.add("toolkit-editor-ground");
    if (getComputedStyle(viewport).position === "static") viewport.classList.add("toolkit-editor-ground-position");
    viewport.style.setProperty("--toolkit-workspace-ground-ink", accent[area]);
    const glass = document.createElement("div");
    glass.className = "toolkit-editor-ambient";
    glass.setAttribute("aria-hidden", "true");
    viewport.prepend(glass);
    const controller = new AbortController();
    const position = () => {
      shift = undefined;
      glass.style.translate = `${viewport.scrollLeft}px ${viewport.scrollTop}px`;
    };
    viewport.addEventListener("scroll", () => {
      shift ??= requestAnimationFrame(position);
    }, {passive:true,signal:controller.signal});
    current = {viewport,glass,controller};
    position();
  };
  const schedule = () => {
    refresh ??= requestAnimationFrame(() => { refresh = undefined; update(); });
  };
  for (const change of ["kulinna:workspace-changed","kulinna:documents","kulinna:settings-saved"]) {
    document.addEventListener(change, schedule);
  }
  // The invoice paper is created lazily after selecting an invoice layout.
  const invoice = document.getElementById("invoice-workspace");
  if (invoice) new MutationObserver(records => {
    if (document.body.dataset.activeWorkspace === "invoice" && records.some(record =>
        Array.from(record.addedNodes).some(node => node.nodeType === 1 &&
          (node.matches(".invoice-editorial-paper-scroll") || node.querySelector(".invoice-editorial-paper-scroll"))))) schedule();
  }).observe(invoice,{childList:true,subtree:true});
  schedule();
}
