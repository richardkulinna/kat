function installToolkitEditorControls(apps, goTo, current, ready) {
  const tabs = va("global-document-tabs");
  const history = [];
  const ribbonSelector = ".app-ribbon-tabs, .writer-sections, .slides-ribbon-tabs";
  let historyPending = false;
  let resizeTimer;
  let measuredTabs;

  function active() {
    if (document.body.dataset.overview || !va("toolkit-preferences").hidden) return;
    return ure(apps).find(record => record.workspace === current() && record.active);
  }

  function remember() {
    const record = active();
    if (!record) return;
    const index = history.findIndex(item => item.documentKey === record.documentKey);
    if (index >= 0) history.splice(index, 1);
    history.push(record);
    if (history.length > 200) history.shift();
  }

  function scheduleRemember() {
    if (historyPending) return;
    historyPending = true;
    queueMicrotask(() => {
      historyPending = false;
      remember();
    });
  }

  document.addEventListener("kulinna:documents", scheduleRemember);
  document.addEventListener("kulinna:workspace-changed", scheduleRemember);
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || (!event.ctrlKey && !event.metaKey) || event.altKey ||
      document.querySelector("dialog:modal")) return;
    const key = event.key.toLowerCase();
    const prompt = toolkitPendingClose?.menu?.isConnected ? toolkitPendingClose : null;
    if (key === "f" && !event.shiftKey && va("toolkit-preferences").hidden) {
      const area = current();
      const search = document.body.dataset.overview ? va("overview-document-search")
        : area === "home" ? va("home-filter")
        : area === "invoice" ? va("invoice-filter")
        : area === "references" ? va("refs-search") : null;
      if (search?.getClientRects().length) {
        event.preventDefault();
        event.stopImmediatePropagation();
        search.focus();
        search.select();
      }
      return;
    }
    if (key === "s" && prompt && !event.shiftKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) prompt.resolve("save");
      return;
    }
    if (key !== "w") return;
    const record = active();
    if (!record && !prompt) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (prompt) prompt.resolve("discard");
    else toolkitCloseDocument(record, apps, tabs.querySelector('[aria-selected="true"]'), {discard: event.shiftKey});
  }, {capture: true});

  function unlock() {
    clearTimeout(resizeTimer);
    tabs.removeAttribute("data-toolkit-fixed-widths");
    for (const tab of tabs.children) tab.style.removeProperty("--toolkit-locked-tab");
    measuredTabs = null;
  }

  function scheduleUnlock(event) {
    if (event?.relatedTarget instanceof Node && tabs.contains(event.relatedTarget)) return;
    if (event?.relatedTarget instanceof Element && event.relatedTarget.closest(".suite-context-menu")) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(unlock, 3000);
  }

  tabs.addEventListener("pointerenter", () => clearTimeout(resizeTimer));
  tabs.addEventListener("pointerleave", scheduleUnlock);
  tabs.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.target.closest(".global-document-close") || measuredTabs) return;
    measuredTabs = [...tabs.children].map(tab => [tab, tab.getBoundingClientRect().width / toolkitInterfaceScale()]);
    for (const [tab, width] of measuredTabs) tab.style.setProperty("--toolkit-locked-tab", width + "px");
    tabs.setAttribute("data-toolkit-fixed-widths", "");
  }, {capture: true});
  window.addEventListener("blur", scheduleUnlock);
  window.addEventListener("resize", unlock);

  document.addEventListener("click", event => {
    const tab = event.target.closest?.('[role="tab"][aria-controls]');
    const ribbon = tab?.closest(ribbonSelector);
    if (!ribbon || tab.classList.contains("toolkit-advanced-trigger")) return;
    if (event.isTrusted && tab.getAttribute("aria-selected") === "true" && !ribbon.hasAttribute("data-toolkit-collapsed")) {
      ribbon.setAttribute("data-toolkit-collapsed", "");
      tab.setAttribute("aria-expanded", "false");
      const panel = va(tab.getAttribute("aria-controls"));
      if (panel) panel.inert = true;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    expandRibbon(ribbon);
  }, {capture: true});
  document.addEventListener("keydown", event => {
    const ribbon = event.target.closest?.(ribbonSelector);
    if (ribbon && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) expandRibbon(ribbon);
  }, {capture: true});

  function expandRibbon(ribbon) {
    if (!ribbon.hasAttribute("data-toolkit-collapsed")) return;
    ribbon.removeAttribute("data-toolkit-collapsed");
    for (const tab of ribbon.querySelectorAll('[role="tab"][aria-controls]')) {
      tab.removeAttribute("aria-expanded");
      const panel = va(tab.getAttribute("aria-controls"));
      if (panel) panel.inert = false;
    }
  }

  remember();
  const shell = document.documentElement;
  const reveal = () => shell.removeAttribute("data-toolkit-booting");
  const fallback = setTimeout(reveal, 5000);
  function rememberWorkspace() {
    if (shell.hasAttribute("data-toolkit-booting") || location.hash.includes("fenster=")) return;
    try { localStorage.setItem("kulinna-toolkit-start-area", current()); } catch {}
  }
  document.addEventListener("kulinna:workspace-changed", rememberWorkspace);
  const begin = () => {
    clearTimeout(fallback);
    reveal();
    rememberWorkspace();
  };
  Promise.resolve(ready).then(begin, begin);

  return {
    beforeClose(record) {
      const selected = active();
      if (selected?.workspace !== record.workspace || selected?.id !== record.id) return null;
      return history.filter(item => item.documentKey !== selected.documentKey);
    },
    closed(record, earlier) {
      const index = history.findIndex(item => item.workspace === record.workspace && item.id === record.id);
      if (index >= 0) history.splice(index, 1);
      if (!earlier || current() !== record.workspace || document.body.dataset.overview) return;
      const live = new Set(ure(apps).map(item => item.documentKey));
      const target = earlier.findLast(item => live.has(item.documentKey));
      if (!target) { goTo("home", {focus: false}); return; }
      Fm(target, apps, goTo);
      remember();
    },
  };
}

let toolkitEditorControls;

function toolkitFlashDocumentWindow() {
  const header = document.querySelector(".workspace-header");
  if (!header || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const running = header.getAnimations().find(animation => animation.id === "toolkit-document-window");
  running?.cancel();
  const flash = header.animate([
    {boxShadow: "inset 0 0 0 0 transparent"},
    {boxShadow: "inset 0 0 0 2px var(--studio-action)", offset: .24},
    {boxShadow: "inset 0 0 0 0 transparent"},
  ], {duration: 650, easing: "ease-out"});
  flash.id = "toolkit-document-window";
}

function toolkitCutEditorText(area) {
  const selector = area === "text" ? "#editor .cm-content" : '#writer-workspace .ProseMirror[contenteditable="true"]';
  const editor = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length);
  if (!editor) return false;
  editor.focus({preventScroll: true});
  if (document.getSelection()?.isCollapsed) return false;
  return document.execCommand("cut");
}

function toolkitCodeIndent(view) {
  if (view.state.readOnly) return false;
  if (view.state.selection.ranges.some(range => !range.empty)) return Wwe(view);
  view.dispatch(view.state.replaceSelection("\t"), {userEvent: "input.indent"});
  return true;
}

function toolkitCodeTabWidth(value) {
  const size = Number(value);
  return Number.isInteger(size) && size >= 1 && size <= 32 ? size : 4;
}

function installToolkitCodeFormatting() {
  const width = va("code-tab-width");
  const custom = va("code-custom-tab-width");
  const mono = va("code-monospace");
  width.value = jf.tabMode === "custom" ? "custom" : String(jf.tabWidth);
  custom.value = jf.tabWidth;
  mono.checked = jf.mono;
  custom.closest("label").hidden = width.value !== "custom";
  const save = () => {
    const manual = width.value === "custom";
    custom.closest("label").hidden = !manual;
    jf.tabMode = width.value;
    jf.tabWidth = toolkitCodeTabWidth(manual ? custom.value : width.value);
    custom.value = jf.tabWidth;
    jf.mono = mono.checked;
    WZt();
  };
  for (const field of [width, custom, mono]) field.addEventListener("change", save);
}

function installToolkitSelectionColors() {
  const colorVariable = "--toolkit-selection-background";
  let frame;
  const inkVariable = "--toolkit-selection-ink";
  const painted = new Set();
  const editableStyles = document.createElement("style");
  document.head.append(editableStyles);

  function channels(color) {
    if (/^#[\da-f]{6}$/i.test(color)) return color.slice(1).match(/../g).map(channel => parseInt(channel, 16)).concat(1);
    if (color.startsWith("color(srgb ")) {
      const values = color.slice(11, -1).split(/[\s/]+/).map(Number);
      if (values.slice(0, 3).every(Number.isFinite)) return values.slice(0, 3).map(channel => channel * 255).concat(values[3] ?? 1);
    }
    if (!/^rgba?\(/i.test(color)) return null;
    const values = color.match(/[\d.]+/g)?.map(Number);
    return values?.length >= 3 ? [values[0], values[1], values[2], values[3] ?? 1] : null;
  }

  function mix(a, b, weight) {
    return a.slice(0, 3).map((value, index) => Math.round(value * weight + b[index] * (1 - weight)));
  }

  function luminance(color) {
    return color.slice(0, 3).reduce((sum, channel, index) => {
      const value = channel / 255;
      return sum + (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][index];
    }, 0);
  }

  function contrast(a, b) {
    const values = [luminance(a), luminance(b)].sort((first, second) => second - first);
    return (values[0] + .05) / (values[1] + .05);
  }

  function selectionTarget(element) {
    const segments = [];
    for (let node = element; node !== document.body; node = node.parentElement) {
      const position = Array.prototype.indexOf.call(node.parentElement.children, node) + 1;
      segments.unshift(`:nth-child(${position})`);
    }
    return `:where(${["body", ...segments].join(" > ")})`;
  }

  function render() {
    for (const element of painted) {
      element.style.removeProperty(colorVariable);
      element.style.removeProperty(inkVariable);
    }
    painted.clear();
    editableStyles.textContent = "";
    const selection = document.getSelection();
    const field = document.activeElement;
    const fieldHasSelection = field?.matches("input, textarea") && field.selectionStart !== field.selectionEnd;
    if (!fieldHasSelection && (!selection?.rangeCount || selection.isCollapsed)) return;
    const node = fieldHasSelection ? field : selection.getRangeAt(0).commonAncestorContainer;
    const origin = node instanceof Element ? node : node.parentElement;
    if (!origin || !document.body.contains(origin)) return;
    const context = getComputedStyle(origin);
    const ink = channels(context.color);
    const accent = channels(getComputedStyle(document.body).getPropertyValue("--toolkit-selection-accent").trim());
    if (!ink || !accent) return;
    const layers = [];
    for (let element = origin; element; element = element.parentElement) {
      const fill = channels(getComputedStyle(element).backgroundColor);
      if (!fill?.[3]) continue;
      layers.push(fill);
      if (fill[3] === 1) break;
    }
    const paper = layers.reduceRight((under, fill) => mix(fill, under, fill[3]), [255, 255, 255]);
    const close = accent.slice(0, 3).every((channel, index) => Math.abs(channel - paper[index]) <= 14);
    const candidate = close ? accent.slice(0, 3).map(channel => 255 - channel) : accent;
    if (origin.closest(".cm-editor")) {
      const editor = origin.closest(".cm-editor");
      editor.style.setProperty(colorVariable, `rgba(${candidate.slice(0, 3).join(", ")}, .54)`);
      painted.add(editor);
      return;
    }
    const weights = [1, .84, .68, .52, .4, .31, .23];
    const colors = weights.map(weight => mix(candidate, paper, weight));
    const editableRules = new Map();
    const paint = (element, foreground, rgb) => {
      const highlight = colors.find(color => contrast(rgb, color) >= 4.5) ?? colors.at(-1);
      const background = `rgb(${highlight.join(", ")})`;
      if (element.closest('[contenteditable]:not([contenteditable="false"])')) {
        editableRules.set(element, `${selectionTarget(element)} {${colorVariable}: ${background}; ${inkVariable}: ${foreground}}`);
        return;
      }
      element.style.setProperty(colorVariable, background);
      element.style.setProperty(inkVariable, foreground);
      painted.add(element);
    };
    paint(origin, context.color, ink);
    if (node.nodeType !== Node.TEXT_NODE && !fieldHasSelection) {
      const range = selection.getRangeAt(0);
      const walker = document.createTreeWalker(origin, NodeFilter.SHOW_TEXT);
      let leaf;
      while (painted.size + editableRules.size <= 180 && (leaf = walker.nextNode())) {
        const element = leaf.parentElement;
        if (!element || painted.has(element) || editableRules.has(element) || !range.intersectsNode(leaf)) continue;
        const foreground = getComputedStyle(element).color;
        const rgb = channels(foreground);
        if (rgb) paint(element, foreground, rgb);
      }
    }
    // ProseMirror reparses inline mutations. Apply selection colors outside the editable DOM.
    if (editableRules.size) editableStyles.textContent = [...editableRules.values()].join("\n");
  }

  function update() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  }

  for (const event of ["selectionchange", "select", "kulinna:theme", "kulinna:workspace-changed"]) {
    document.addEventListener(event, update, {passive: true});
  }
}
