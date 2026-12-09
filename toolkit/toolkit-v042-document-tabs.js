const toolkitDocumentTabMetrics = new WeakMap();
const toolkitDocumentTabText = new WeakMap();
const toolkitDocumentTabCharacters = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, {granularity: "grapheme"}) : null;

function toolkitDocumentTabLabel(label, title, filename) {
  const extension = toolkitDocumentNameParts(filename).extension || toolkitDocumentNameParts(title).extension;
  const name = extension && title.toLowerCase().endsWith(extension.toLowerCase())
    ? title.slice(0, -extension.length) : title;
  const graphemes = toolkitDocumentTabCharacters
    ? [...toolkitDocumentTabCharacters.segment(name)].map(({segment}) => segment) : Array.from(name);
  const base = Po("span", name, "toolkit-tab-name");
  const type = Po("span", extension, "toolkit-tab-type");
  type.dir = "ltr";
  label.className = "toolkit-tab-label";
  label.dir = "auto";
  label.setAttribute("aria-hidden", "true");
  label.replaceChildren(base, type);
  toolkitDocumentTabText.set(label, {name, graphemes});
  toolkitDocumentTabMetrics.get(label.closest("#global-document-tabs"))?.update();
  return extension;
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
      const labels = [...tabs.querySelectorAll(".toolkit-tab-label")];
      const widestExtension = Math.max(0, ...labels.map(label => label.lastElementChild.offsetWidth));
      const minimum = Math.max(88, widestExtension + 76);
      const minimumWidth = `${minimum}px`;
      if (rail.style.getPropertyValue("--toolkit-tab-min") !== minimumWidth) {
        rail.style.setProperty("--toolkit-tab-min", minimumWidth);
      }
      for (const label of labels) {
        const {firstElementChild: base, lastElementChild: type} = label;
        const text = toolkitDocumentTabText.get(label);
        if (!text || !label.clientWidth) continue;
        const font = getComputedStyle(base);
        canvas.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
        const available = label.clientWidth - type.offsetWidth - 1;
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
