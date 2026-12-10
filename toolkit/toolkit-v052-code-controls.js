const toolkitFindColors = new Map();
let toolkitFindColorContext;

function toolkitFindRgba(color) {
  if (!color) return [0, 0, 0, 0];
  const cached = toolkitFindColors.get(color);
  if (cached) return cached;
  if (!toolkitFindColorContext) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    toolkitFindColorContext = canvas.getContext("2d", {willReadFrequently: true});
  }
  const context = toolkitFindColorContext;
  if (!context) return [0, 0, 0, 0];
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = "transparent";
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const bytes = context.getImageData(0, 0, 1, 1).data;
  const rgba = [bytes[0], bytes[1], bytes[2], bytes[3] / 255];
  if (toolkitFindColors.size >= 200) toolkitFindColors.clear();
  toolkitFindColors.set(color, rgba);
  return rgba;
}

function toolkitFindBlend(top, under) {
  const alpha = top[3] + under[3] * (1 - top[3]);
  if (!alpha) return [0, 0, 0, 0];
  return top.slice(0, 3).map((value, index) =>
    (value * top[3] + under[index] * under[3] * (1 - top[3])) / alpha).concat(alpha);
}

function toolkitFindHex(rgba) {
  return "#" + rgba.slice(0, 3).map(value => Math.round(value).toString(16).padStart(2, "0")).join("");
}

function toolkitFindContrastResolver(matchFill = "") {
  const styles = new WeakMap();
  const backgrounds = new WeakMap();
  const inkByElement = new WeakMap();
  const style = element => {
    if (!styles.has(element)) styles.set(element, getComputedStyle(element));
    return styles.get(element);
  };
  function background(element) {
    if (!element) return [255, 255, 255, 1];
    if (backgrounds.has(element)) return backgrounds.get(element);
    if (matchFill && element.matches(matchFill)) return background(element.parentElement);
    const computed = style(element);
    const paper = element.matches(".writer-paper") && computed.getPropertyValue("--document-paper").trim();
    const fill = toolkitFindRgba(paper || computed.backgroundColor);
    const paint = fill[3] === 1 ? fill : toolkitFindBlend(fill, background(element.parentElement));
    backgrounds.set(element, paint);
    return paint;
  }
  return element => {
    if (inkByElement.has(element)) return inkByElement.get(element);
    const computed = style(element);
    const accent = toolkitFindRgba(computed.getPropertyValue("--toolkit-selection-accent").trim());
    const paint = background(element);
    const overlay = toolkitFindHex(toolkitFindBlend([...accent.slice(0, 3), .25], paint));
    const ink = toolkitFindBlend(toolkitFindRgba(computed.color), paint);
    // Keep syntax color except where the ordinary selection rule calls for inversion.
    const replacement = Xn(toolkitFindHex(ink), overlay) < 2.5
      ? toolkitFindHex(ink.slice(0, 3).map(channel => 255 - channel))
      : undefined;
    inkByElement.set(element, replacement);
    return replacement;
  };
}

const toolkitCodeMatchInk = uc.fromClass(class {
  constructor(view) {
    this.view = view;
    this.names = new Set();
    this.styles = document.createElement("style");
    document.head.append(this.styles);
    this.highContrast = matchMedia("(forced-colors: active)");
    this.onAppearance = () => this.schedule();
    this.highContrast.addEventListener("change", this.onAppearance);
    document.addEventListener("kulinna:theme", this.onAppearance);
    document.addEventListener("kulinna:workspace-changed", this.onAppearance);
    this.schedule();
  }
  update(update) {
    const state = update.state.field(mk, false);
    const previous = update.startState.field(mk, false);
    if (state?.panel !== previous?.panel || !toolkitSameCodeQuery(state?.query.spec, previous?.query.spec) ||
        state?.panel && (update.docChanged || update.viewportChanged || update.selectionSet || update.geometryChanged)) {
      this.schedule();
    }
  }
  schedule() {
    this.frame ??= requestAnimationFrame(() => this.paint());
  }
  clear() {
    for (const name of this.names) CSS.highlights.delete(name);
    this.names.clear();
  }
  paint() {
    this.frame = undefined;
    this.clear();
    if (this.highContrast.matches || typeof Highlight !== "function" || !CSS.highlights ||
        !this.view.state.field(mk, false)?.panel) return;
    const replacementFor = toolkitFindContrastResolver(".cm-searchMatch");
    const groups = new Map();
    for (const match of this.view.contentDOM.querySelectorAll(".cm-searchMatch")) {
      const tree = document.createTreeWalker(match, NodeFilter.SHOW_TEXT);
      while (tree.nextNode()) {
        const node = tree.currentNode;
        if (!node.length) continue;
        const ink = replacementFor(node.parentElement);
        if (!ink) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        if (!groups.has(ink)) groups.set(ink, []);
        groups.get(ink).push(range);
      }
    }
    const rules = [];
    for (const [ink, ranges] of groups) {
      const name = "toolkit-code-find-" + ink.slice(1);
      const highlight = new Highlight();
      for (const range of ranges) highlight.add(range);
      highlight.priority = 1;
      CSS.highlights.set(name, highlight);
      this.names.add(name);
      rules.push(`::highlight(${name}){color:${ink}}`);
    }
    const css = rules.sort().join("\n");
    if (css !== this.styles.textContent) this.styles.textContent = css;
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.clear();
    this.styles.remove();
    this.highContrast.removeEventListener("change", this.onAppearance);
    document.removeEventListener("kulinna:theme", this.onAppearance);
    document.removeEventListener("kulinna:workspace-changed", this.onAppearance);
  }
});
