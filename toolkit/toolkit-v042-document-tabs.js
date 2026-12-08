const toolkitDocumentTabMetrics = new WeakMap();
const toolkitDocumentTabCharacters = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, {granularity: "grapheme"}) : null;
const toolkitDocumentTabColumns = 12;

function toolkitDocumentTabExtension(name) {
  return toolkitDocumentNameParts(name).extension;
}

function toolkitDocumentTabLabel(label, title, filename) {
  const extension = toolkitDocumentTabExtension(filename) || toolkitDocumentTabExtension(title);
  const name = extension && title.toLowerCase().endsWith(extension.toLowerCase())
    ? title.slice(0, -extension.length) : title;
  const graphemes = toolkitDocumentTabCharacters
    ? [...toolkitDocumentTabCharacters.segment(name)].map(({segment}) => segment) : Array.from(name);
  const split = Math.ceil(graphemes.length * 2 / 3);
  const part = (className, value) => {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = value;
    return node;
  };
  const prefix = part("toolkit-tab-prefix", graphemes.slice(0, split).join(""));
  const remainder = part("toolkit-tab-suffix", "");
  remainder.append(part("toolkit-tab-ending", graphemes.slice(split).join("")));
  const nameLine = part("toolkit-tab-name", "");
  nameLine.append(prefix, remainder);
  const type = part("toolkit-tab-type", extension);
  label.className = "toolkit-tab-label";
  label.dir = "auto";
  label.setAttribute("aria-hidden", "true");
  label.replaceChildren(nameLine, type);
  return extension;
}

function toolkitInstallDocumentTabSizing(tabs) {
  const state = toolkitDocumentTabMetrics.get(tabs) ?? {};
  toolkitDocumentTabMetrics.set(tabs, state);
  const observer = new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (state.width === width) return;
    const shrinking = width < state.width;
    const style = getComputedStyle(tabs);
    state.width = width;
    state.gap = parseFloat(style.columnGap) || 0;
    state.minFull = parseFloat(style.getPropertyValue("--toolkit-tab-min-full"));
    state.compact = parseFloat(style.getPropertyValue("--toolkit-tab-compact-size"));
    tabs.removeAttribute("data-toolkit-fixed-widths");
    toolkitRefreshDocumentTabSizing(tabs);
    if (shrinking && state.selected) {
      tabs.children[state.order.indexOf(state.selected)]?.scrollIntoView({block: "nearest", inline: "nearest"});
    }
  });
  observer.observe(tabs);
}

function toolkitUpdateDocumentTabSizing(tabs, records, selected) {
  const state = toolkitDocumentTabMetrics.get(tabs) ?? {};
  toolkitDocumentTabMetrics.set(tabs, state);
  const order = records.map(record => record.documentKey);
  if (state.selected === selected && state.order?.length === order.length &&
      order.every((key, index) => state.order[index] === key)) return;
  state.selected = selected;
  state.order = order;
  toolkitRefreshDocumentTabSizing(tabs);
}

function toolkitRefreshDocumentTabSizing(tabs) {
  const state = toolkitDocumentTabMetrics.get(tabs);
  if (!state?.width || tabs.hasAttribute("data-toolkit-fixed-widths")) return;
  const count = tabs.childElementCount;
  const gaps = Math.max(0, count - 1) * state.gap;
  const full = Math.max(state.minFull, (state.width - (toolkitDocumentTabColumns - 1) * state.gap) / toolkitDocumentTabColumns);
  const excess = count * full + gaps - state.width;
  const preserve = state.selected && full <= state.width ? 1 : 0;
  const collapse = Math.max(0, Math.min(count - preserve, Math.ceil((excess - .5) / (full - state.compact))));
  const keep = count - collapse;
  const selectedPosition = state.order?.indexOf(state.selected) ?? -1;
  const reserve = selectedPosition >= keep && keep > 0;
  for (const [index, node] of [...tabs.children].entries()) {
    const compact = index >= keep - Number(reserve) && (!reserve || index !== selectedPosition);
    if (node.hasAttribute("data-toolkit-compact") !== compact) {
      node.toggleAttribute("data-toolkit-compact", compact);
    }
  }
}
