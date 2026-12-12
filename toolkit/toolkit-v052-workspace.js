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
  const levels = {
    writer:[35,200], text:[50,250], slides:[gfe,wfe], data:[60,180],
    design:[2,300], motion:[30,250], pdf:[50,300], references:[70,160], invoice:[70,160],
  };
  const [minimum, maximum] = levels[area];
  field.min = minimum;
  field.max = maximum;
  const indicator = document.querySelector(`#${area}-workspace .toolkit-footer-zoom > button:nth-child(2)`);
  const visible = Number.parseInt(indicator?.textContent, 10);
  field.value = visible || toolkitWorkspaceZoomLevels.get(area) || 100;
  const presets = document.createElement("div");
  presets.className = "toolkit-direct-zoom-presets";
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", "Zoomstufen");
  for (const percent of [75, 100, 125, 150]) {
    const shortcut = document.createElement("button");
    shortcut.type = "button";
    shortcut.textContent = percent + " %";
    shortcut.addEventListener("click", () => {
      field.value = percent;
      dialog.close("apply");
    });
    presets.append(shortcut);
  }
  field.closest("label").after(presets);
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
  toolkitInstallCodePreviewSplit();
  const targets = {
    writer:"#writer-scroll", slides:"#slides-viewport",
    design:"#design-viewport", motion:"#motion-viewport",
    pdf:"#pdf-viewer", references:"#refs-body", text:"#text-workspace .cm-editor",
    invoice:'#invoice-workspace[data-invoice-section="invoices"][data-invoice-editor="true"]',
  };
  const accent = {writer:"#0c7ffb",slides:"#fc4d4d",design:"#7d67fc",
    motion:"#fba529",pdf:"#fc4d4d",references:"#7d67fc",text:"#0c7ffb",invoice:"#ffcf46"};
  const layers = new WeakMap();
  let active;
  let refresh;

  function mount(viewport, area) {
    const glass = document.createElement("div");
    glass.className = "toolkit-editor-ambient";
    glass.setAttribute("aria-hidden", "true");
    viewport.prepend(glass);
    viewport.classList.add("toolkit-editor-ground");
    if (getComputedStyle(viewport).position === "static") viewport.classList.add("toolkit-editor-ground-position");
    viewport.style.setProperty("--toolkit-workspace-ground-ink", accent[area]);

    // Code, References and Invoices scroll inside their own workspaces.
    if (!["references","text","invoice"].includes(area)) {
      let scrollFrame;
      const position = () => {
        scrollFrame = undefined;
        if (viewport === active) glass.style.translate = `${viewport.scrollLeft}px ${viewport.scrollTop}px`;
      };
      viewport.addEventListener("scroll", () => {
        if (viewport === active) scrollFrame ??= requestAnimationFrame(position);
      }, {passive:true});
      layers.set(viewport, position);
    } else layers.set(viewport, null);
  }

  function update() {
    refresh = undefined;
    const area = document.body.dataset.activeWorkspace;
    const viewport = !document.body.dataset.overview && targets[area] ? document.querySelector(targets[area]) : null;
    const next = viewport && !viewport.closest("[hidden]") ? viewport : null;
    if (active === next) return;
    active?.removeAttribute("data-toolkit-ground-active");
    active = next;
    if (!active) return;
    if (!layers.has(active)) mount(active, area);
    active.setAttribute("data-toolkit-ground-active", "");
    layers.get(active)?.();
  }
  function schedule() {
    if (!document.hidden) refresh ??= requestAnimationFrame(update);
  }
  for (const change of ["kulinna:workspace-changed","kulinna:overview","kulinna:documents","kulinna:settings-saved"]) {
    document.addEventListener(change, schedule);
  }
  function setVisibility() {
    document.documentElement.toggleAttribute("data-toolkit-ground-paused", document.hidden);
    if (!document.hidden) schedule();
  }
  document.addEventListener("visibilitychange", setVisibility);
  setVisibility();

  const invoice = document.getElementById("invoice-workspace");
  if (invoice) new MutationObserver(schedule).observe(invoice, {
    attributes:true, attributeFilter:["data-invoice-editor","data-invoice-section","hidden"],
  });
  schedule();
}


function toolkitInstallCodePreviewSplit() {
  const panel = document.getElementById("editor-panel");
  const preview = document.getElementById("code-preview");
  if (!panel || preview?.parentElement !== panel || document.getElementById("code-preview-divider")) return;
  const separator = document.createElement("div");
  separator.id = "code-preview-divider";
  separator.tabIndex = 0;
  separator.title = "Vorschaugröße ändern · Doppelklick zum Zurücksetzen";
  separator.setAttribute("role", "separator");
  separator.setAttribute("aria-label", "Breite des Quelltexts");
  separator.setAttribute("aria-controls", "editor");
  separator.setAttribute("aria-orientation", "vertical");
  separator.setAttribute("aria-valuemin", "30");
  separator.setAttribute("aria-valuemax", "70");
  panel.insertBefore(separator, preview);

  const preference = "code.preview-source-width";
  const initialWidth = 52;
  const minimum = 30;
  const maximum = 70;
  let width = initialWidth;
  let gesture;
  function setWidth(value, save = false) {
    width = Math.min(maximum, Math.max(minimum, Math.round(value)));
    panel.style.setProperty("--toolkit-code-source-width", width + "%");
    separator.setAttribute("aria-valuenow", String(width));
    separator.setAttribute("aria-valuetext", width + " Prozent für Quelltext");
    if (save) Cr(preference, width);
  }
  const saved = vr(preference, initialWidth);
  setWidth(Number.isFinite(saved) ? saved : initialWidth);
  separator.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && gesture) {
      event.preventDefault();
      event.stopPropagation();
      separator.releasePointerCapture(gesture.pointer);
      return;
    }
    const step = event.shiftKey ? 10 : 2;
    const value = {ArrowLeft: width - step, ArrowRight: width + step, Home: minimum, End: maximum, Enter: initialWidth}[event.key];
    if (value === undefined) return;
    event.preventDefault();
    setWidth(value, true);
  });
  separator.addEventListener("dblclick", () => setWidth(initialWidth, true));
  separator.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || gesture) return;
    event.preventDefault();
    const {left, width: panelWidth} = panel.getBoundingClientRect();
    if (!panelWidth) return;
    gesture = {pointer: event.pointerId, start: width, offset: event.clientX - left - panelWidth * width / 100, left, panelWidth};
    separator.setPointerCapture(event.pointerId);
    separator.focus({preventScroll:true});
    separator.setAttribute("data-dragging", "");
  });
  function pointerWidth(event, active) {
    return (event.clientX - active.left - active.offset) * 100 / active.panelWidth;
  }
  separator.addEventListener("pointermove", event => {
    const active = gesture;
    if (!active || active.pointer !== event.pointerId) return;
    active.next = pointerWidth(event, active);
    active.frame ??= requestAnimationFrame(() => {
      active.frame = undefined;
      if (gesture === active) setWidth(active.next);
    });
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) separator.addEventListener(type, event => {
    const active = gesture;
    if (!active || active.pointer !== event.pointerId) return;
    gesture = undefined;
    if (active.frame) cancelAnimationFrame(active.frame);
    separator.removeAttribute("data-dragging");
    if (type === "pointerup") setWidth(pointerWidth(event, active), true);
    else setWidth(active.start);
  });
}
