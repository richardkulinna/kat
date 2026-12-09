const toolkitDocumentTabMetrics = new WeakMap();
const toolkitDocumentTabText = new WeakMap();
const toolkitDocumentTabCharacters = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, {granularity: "grapheme"}) : null;

function toolkitOpenDocumentNameParts(title, filename) {
  const {extension} = toolkitDocumentNameParts(filename);
  const name = extension && title.length > extension.length &&
    title.toLowerCase().endsWith(extension.toLowerCase()) ? title.slice(0, -extension.length) : title;
  return {name, extension, fullName: name + extension};
}

function toolkitDocumentTabLabel(label, name) {
  const graphemes = toolkitDocumentTabCharacters
    ? [...toolkitDocumentTabCharacters.segment(name)].map(({segment}) => segment) : Array.from(name);
  const base = Po("span", name, "toolkit-tab-name");
  label.className = "toolkit-tab-label";
  label.dir = "auto";
  label.setAttribute("aria-hidden", "true");
  label.replaceChildren(base);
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
        base:label.firstElementChild, text:toolkitDocumentTabText.get(label), width:label.clientWidth
      }));
      if (!labels.length) return;
      const font = getComputedStyle(labels[0].base);
      canvas.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
      for (const {base, text, width} of labels) {
        if (!text || !width) continue;
        const available = width - 1;
        const visible = toolkitShortenDocumentTab(text, available, value => canvas.measureText(value).width);
        if (base.textContent !== visible) base.textContent = visible;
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
  const columns = String(Math.max(10, metrics.count));
  const rail = tabs.parentElement;
  if (rail.style.getPropertyValue("--toolkit-tab-columns") !== columns) {
    rail.style.setProperty("--toolkit-tab-columns", columns);
  }
  metrics.update();
}
