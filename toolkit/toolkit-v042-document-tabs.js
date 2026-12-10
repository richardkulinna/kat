const toolkitDocumentTabMetrics = new WeakMap();
const toolkitDocumentTabText = new WeakMap();
const toolkitDocumentNameMotion = new WeakMap();
const toolkitDocumentNameMotionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const toolkitDocumentTabCharacters = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, {granularity: "grapheme"}) : null;

function toolkitBindDocumentNameMotion(control, label) {
  if (!label || toolkitDocumentNameMotion.has(label)) return;
  const idle = Po("span", label.textContent, "toolkit-document-name-idle");
  const full = Po("span", label.textContent, "toolkit-document-name-moving");
  full.setAttribute("aria-hidden", "true");
  label.classList.add("toolkit-document-name-viewport");
  label.dir = "auto";
  label.replaceChildren(idle, full);
  const state = {idle, full};
  toolkitDocumentNameMotion.set(label, state);
  let hovered = false;

  function stop() {
    state.animation?.cancel();
    state.animation = undefined;
    label.removeAttribute("data-document-name-moving");
  }

  function update() {
    if (!hovered && !control.matches(":focus-visible")) { stop(); return; }
    if (state.animation || toolkitDocumentNameMotionPreference.matches || document.documentElement.dataset.motion === "reduce") return;
    const distance = full.offsetWidth - label.clientWidth;
    if (distance <= 2) return;
    const rtl = getComputedStyle(label).direction === "rtl";
    label.setAttribute("data-document-name-moving", "");
    state.animation = full.animate([
      {transform:"translateX(0)"},
      {transform:`translateX(${rtl ? distance : -distance}px)`},
    ], {delay:350, duration:distance / 42 * 1000, easing:"linear", fill:"forwards"});
  }
  state.stop = stop;
  control.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    hovered = true;
    update();
  });
  control.addEventListener("pointerleave", () => { hovered = false; update(); });
  control.addEventListener("focusin", update);
  control.addEventListener("focusout", stop);
  for (const event of ["contextmenu", "dragstart", "click"]) control.addEventListener(event, stop);
}

function toolkitSetDocumentNameMotion(label, name, visible = name) {
  const state = toolkitDocumentNameMotion.get(label);
  if (!state) { label.textContent = visible; return; }
  if (state.full.textContent !== name) {
    state.stop();
    state.full.textContent = name;
  }
  if (state.idle.textContent !== visible) state.idle.textContent = visible;
}

function toolkitOpenDocumentNameParts(title, filename) {
  const {extension} = toolkitDocumentNameParts(filename);
  const name = extension && title.length > extension.length &&
    title.toLowerCase().endsWith(extension.toLowerCase()) ? title.slice(0, -extension.length) : title;
  return {name, extension, fullName: name + extension};
}

function toolkitDocumentTabLabel(label, name) {
  const graphemes = toolkitDocumentTabCharacters
    ? [...toolkitDocumentTabCharacters.segment(name)].map(({segment}) => segment) : Array.from(name);
  label.classList.add("toolkit-tab-label");
  label.setAttribute("aria-hidden", "true");
  toolkitBindDocumentNameMotion(label.parentElement, label);
  toolkitSetDocumentNameMotion(label, name);
  toolkitDocumentTabText.set(label, {name, graphemes});
  toolkitDocumentTabMetrics.get(label.closest("#global-document-tabs"))?.update();
}

function toolkitShortenDocumentTab({name, graphemes}, available, measure) {
  if (measure(name) <= available) return name;
  const dots = "…";
  let result = measure(dots) <= available ? dots : "";
  let low = 1;
  let high = graphemes.length - 1;
  while (low <= high) {
    const count = (low + high) >> 1;
    const end = count > 1 ? Math.max(1, Math.floor(count / 3)) : 0;
    const candidate = graphemes.slice(0, count - end).join("") + dots + (end ? graphemes.slice(-end).join("") : "");
    if (measure(candidate) <= available) {
      result = candidate;
      low = count + 1;
    } else high = count - 1;
  }
  return result;
}

function toolkitInstallDocumentTabSizing(tabs) {
  const rail = tabs.parentElement;
  const canvas = document.createElement("canvas").getContext("2d");
  let frame;
  function update() {
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      const labels = Array.from(tabs.querySelectorAll(".toolkit-tab-label"), label => ({
        label, text:toolkitDocumentTabText.get(label), width:label.clientWidth
      }));
      if (!labels.length) return;
      const font = getComputedStyle(labels[0].label);
      canvas.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
      for (const {label, text, width} of labels) {
        if (!text || !width) continue;
        const available = width - 1;
        const visible = toolkitShortenDocumentTab(text, available, value => canvas.measureText(value).width);
        toolkitSetDocumentNameMotion(label, text.name, visible);
      }
    });
  }
  toolkitDocumentTabMetrics.set(tabs, {update});
  new ResizeObserver(update).observe(rail);
  document.fonts?.ready.then(update);
  tabs.addEventListener("focusin", ({target}) => {
    const tab = target.closest(".global-document-tab");
    if (!tab) return;
    const column = tab.getBoundingClientRect();
    const frame = rail.getBoundingClientRect();
    const relative = column.left < frame.left ? column.left - frame.left : Math.max(0, column.right - frame.right);
    if (relative) rail.scrollBy({left: relative / toolkitInterfaceScale(), behavior: "instant"});
  });
  update();
}

function toolkitUpdateDocumentTabSizing(tabs, records) {
  const metrics = toolkitDocumentTabMetrics.get(tabs);
  if (!metrics || metrics.count === records.length) return;
  metrics.count = records.length;
  const columns = String(Math.max(8, metrics.count));
  const rail = tabs.parentElement;
  if (rail.style.getPropertyValue("--toolkit-tab-columns") !== columns) {
    rail.style.setProperty("--toolkit-tab-columns", columns);
  }
  metrics.update();
}
