const toolkitEditorRibbonTabs = ".writer-sections, .slides-ribbon-tabs, .app-ribbon-tabs";
const toolkitEditorRibbonActions = 'button, select, input:not([type="hidden"]), summary';

function toolkitEditorActionLabel(control) {
  const names = control.getAttribute("aria-labelledby");
  const labelledBy = names?.split(/\s+/u).map(id => document.getElementById(id)?.textContent.trim()).filter(Boolean).join(" ");
  const wrappingLabel = control.labels?.[0];
  const label = wrappingLabel && [...wrappingLabel.childNodes].filter(node => node !== control &&
    !(node instanceof Element && node.matches("button, select, input, svg"))).map(node => node.textContent).join(" ");
  const text = control.matches("select, input") ? "" : control.textContent.trim();
  return (control.getAttribute("aria-label") || labelledBy || label?.trim() || text || control.title ||
    control.getAttribute("placeholder") || "").replace(/\s+/gu, " ").trim();
}

function toolkitEditorActionIcon(control) {
  return control.dataset.uiIcon || control.dataset.icon ||
    [...(control.querySelector("svg")?.classList ?? [])].find(name => name.startsWith("lucide-"))?.slice(7) ||
    (control.matches("select, input:not([type=button])") ? "sliders-horizontal" : "chevron-right");
}

function toolkitEditorRailControls(rail, tabs) {
  const selector = tabs ? ':scope > button[role="tab"]' : toolkitEditorRibbonActions;
  return [...rail.querySelectorAll(selector)].filter(control => control.getClientRects().length &&
    !control.closest('[hidden], [inert], [aria-hidden="true"], dialog, [popover]:not(:popover-open)') &&
    getComputedStyle(control).visibility !== "hidden");
}

function toolkitEditorRailBounds(rail) {
  const frame = rail.getBoundingClientRect();
  const scale = rail.offsetWidth ? frame.width / rail.offsetWidth : 1;
  return {left: frame.left + rail.clientLeft * scale, top: frame.top + rail.clientTop * scale,
    right: frame.left + (rail.clientLeft + rail.clientWidth) * scale,
    bottom: frame.top + (rail.clientTop + rail.clientHeight) * scale, scale};
}

function toolkitEditorControlClipped(control, bounds) {
  const box = control.getBoundingClientRect();
  return box.left < bounds.left - 2 || box.right > bounds.right + 2 || box.top < bounds.top - 2 || box.bottom > bounds.bottom + 2;
}

function toolkitEditorRevealControl(rail, control) {
  const bounds = toolkitEditorRailBounds(rail);
  const box = control.getBoundingClientRect();
  const horizontal = box.left < bounds.left ? box.left - bounds.left : Math.max(0, box.right - bounds.right);
  const vertical = box.top < bounds.top ? box.top - bounds.top : Math.max(0, box.bottom - bounds.bottom);
  const {scrollLeft, scrollTop} = rail;
  if (horizontal || vertical) rail.scrollBy({left: horizontal / bounds.scale, top: vertical / bounds.scale, behavior: "instant"});
  return scrollLeft !== rail.scrollLeft || scrollTop !== rail.scrollTop;
}

function toolkitEditorActivateOverflow(rail, control) {
  if (!control.isConnected || control.disabled || control.closest('[hidden], [inert], [aria-disabled="true"]')) return;
  const scrolled = toolkitEditorRevealControl(rail, control);
  control.focus({preventScroll: true});
  if (control.matches('select, input[type="color"]')) {
    try { control.showPicker?.(); } catch { /* The focused original is still keyboard-operable. */ }
  } else if (control.matches('button, summary, input:is([type="checkbox"], [type="radio"], [type="button"])')) {
    // Let the reveal scroll finish before an original control opens its own popup.
    if (scrolled) requestAnimationFrame(() => { if (control.getClientRects().length) control.click(); });
    else control.click();
  }
}

function toolkitEditorMountRibbon(rail, tabs, workspace) {
  const host = rail.parentElement;
  rail.dataset.toolkitEditorRail = tabs ? "tabs" : "tools";
  const overflow = Po("button", "", "toolkit-editor-overflow toolkit-icon-only");
  overflow.type = "button";
  overflow.hidden = true;
  overflow.setAttribute("aria-haspopup", "menu");
  const title = tabs ? "Weitere Registerkarten" : "Weitere Werkzeuge";
  function setOpen(open) {
    const label = open ? `${title} schließen` : title;
    overflow.setAttribute("aria-expanded", String(open));
    overflow.setAttribute("aria-label", label);
    overflow.title = label;
    overflow.replaceChildren(kv(open ? "x" : "ellipsis"));
  }
  setOpen(false);
  host.insertBefore(overflow, rail);
  let menu;

  function refresh() {
    const visible = !workspace.hidden && !rail.closest("[hidden], [inert]") && rail.getClientRects().length;
    if (!visible || !rail.clientWidth) {
      if (!overflow.hidden) overflow.hidden = true;
      rail.removeAttribute("data-toolkit-editor-overflow");
      return;
    }
    const gutter = parseFloat(getComputedStyle(rail).getPropertyValue("--toolkit-editor-ribbon-gutter"));
    const reserve = rail.hasAttribute("data-toolkit-editor-overflow") ? gutter : 0;
    const needed = rail.scrollWidth - rail.clientWidth > reserve + 2 || rail.scrollHeight - rail.clientHeight > 2;
    rail.toggleAttribute("data-toolkit-editor-overflow", needed);
    if (overflow.hidden === needed) overflow.hidden = !needed;
    if (!needed) return;
    const bounds = toolkitEditorRailBounds(rail);
    const base = host.getBoundingClientRect();
    const scale = host.offsetWidth ? base.width / host.offsetWidth : bounds.scale;
    const rtl = getComputedStyle(rail).direction === "rtl";
    const edge = rtl ? bounds.left - gutter * scale : bounds.right;
    const left = (edge - base.left) / scale + host.scrollLeft - host.clientLeft + (gutter - overflow.offsetWidth) / 2 + "px";
    const top = (bounds.top - base.top) / scale + host.scrollTop - host.clientTop +
      Math.max(0, (bounds.bottom - bounds.top) / scale - overflow.offsetHeight) / 2 + "px";
    if (overflow.style.left !== left) overflow.style.left = left;
    if (overflow.style.top !== top) overflow.style.top = top;
  }

  overflow.addEventListener("click", () => {
    if (menu?.isConnected) { JU?.(); return; }
    const controls = toolkitEditorRailControls(rail, tabs);
    const bounds = toolkitEditorRailBounds(rail);
    const outside = controls.filter(control => toolkitEditorControlClipped(control, bounds));
    const items = (outside.length ? outside : controls).flatMap(control => {
      const label = toolkitEditorActionLabel(control);
      if (!label) return [];
      const state = control.getAttribute("aria-pressed");
      const checked = control.matches('input[type="checkbox"], input[type="radio"]') ? control.checked :
        state === null ? undefined : state === "true";
      const icon = checked || control.getAttribute("aria-selected") === "true" ? "check" : toolkitEditorActionIcon(control);
      const inactive = control.closest('[aria-disabled="true"]') || control.disabled;
      return [{label, icon, checked, disabled: inactive, action: () => toolkitEditorActivateOverflow(rail, control)}];
    });
    if (!items.some(item => !item.disabled)) items.push({label: "Schließen", icon: "x", action: () => {}});
    menu = sd({anchor: overflow, keepTrigger: true, items, onClose: () => { menu = undefined; setOpen(false); }});
    if (menu) {
      menu.classList.add("toolkit-editor-overflow-menu");
      menu.setAttribute("aria-label", title);
      const scale = toolkitInterfaceScale();
      const {top, bottom} = overflow.getBoundingClientRect();
      const roomBelow = (innerHeight - bottom) / scale - 12;
      const roomAbove = top / scale - 12;
      const below = roomBelow >= Math.min(menu.offsetHeight, roomAbove);
      menu.style.setProperty("--toolkit-editor-menu-space", (below ? roomBelow : roomAbove) + "px");
      menu.style.top = (below ? bottom / scale + 4 : top / scale - menu.offsetHeight - 4) + "px";
      setOpen(true);
    }
  });
  rail.addEventListener("focusin", event => {
    if (rail.hasAttribute("data-toolkit-editor-overflow") && event.target instanceof HTMLElement) {
      toolkitEditorRevealControl(rail, event.target);
    }
  });
  return {rail, host, workspace, refresh};
}

function toolkitInstallEditorRibbons() {
  const pending = new Map();
  const records = [];
  let frame;
  function schedule() {
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      for (const record of records) record.refresh();
    });
  }
  const size = new ResizeObserver(schedule);
  const content = new MutationObserver(schedule);
  for (const tabs of document.querySelectorAll(toolkitEditorRibbonTabs)) {
    const workspace = tabs.closest('[id$="-workspace"]');
    if (!workspace || workspace.id === "home-workspace") continue;
    if (!pending.has(workspace)) pending.set(workspace, new Map());
    const rails = pending.get(workspace);
    rails.set(tabs, true);
    for (const tab of tabs.querySelectorAll(':scope > [role="tab"][aria-controls]')) {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      if (workspace.contains(panel) && panel.matches(".writer-tool-row, .suite-toolbar, .app-ribbon-actions") &&
          !rails.has(panel)) rails.set(panel, false);
    }
  }
  function mountVisible() {
    for (const [workspace, rails] of pending) {
      if (workspace.hidden) continue;
      pending.delete(workspace);
      const hosts = new Set([...rails.keys()].map(rail => rail.parentElement));
      const staticHosts = [...hosts].filter(host => getComputedStyle(host).position === "static");
      for (const host of staticHosts) host.dataset.toolkitEditorRailHost = "";
      for (const [rail, tabs] of rails) {
        records.push(toolkitEditorMountRibbon(rail, tabs, workspace));
        size.observe(rail);
        content.observe(rail, {childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "inert", "class"]});
      }
    }
    schedule();
  }
  document.addEventListener("kulinna:workspace-changed", mountVisible);
  document.addEventListener("kulinna:theme", schedule);
  window.addEventListener("resize", schedule, {passive: true});
  document.fonts?.ready.then(schedule);
  mountVisible();
}

queueMicrotask(toolkitInstallEditorRibbons);
