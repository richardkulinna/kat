function installToolkitGlobalKeys() {
  const commands = va("toolkit-commands");
  const settings = va("toolkit-options");
  const palette = va("command-palette");
  commands.setAttribute("aria-keyshortcuts", "Control+T Meta+T Control+Shift+P Meta+Shift+P");
  commands.title = "Befehle suchen (Strg+T)";
  settings.setAttribute("aria-keyshortcuts", "Control+, Meta+,");

  function open(control) {
    const modal = document.activeElement?.closest("dialog:modal") ?? document.querySelector("dialog:modal");
    if (!modal) {
      control.click();
      return;
    }
    if (modal === palette && control === commands) {
      palette.close();
      return;
    }
    if (modal.matches(".toolkit-menu-confirmation")) return;
    // Ask the current dialog to close through its existing unsaved-changes guard.
    if (typeof modal.requestClose === "function") modal.requestClose();
    else if (modal.dispatchEvent(new Event("cancel", {cancelable: true}))) modal.close();
    if (!modal.open) modal.addEventListener("close", () => control.click(), {once: true});
  }

  const heldDuplicate = new Set();
  document.addEventListener("keyup", event => heldDuplicate.delete(event.code), {capture: true});
  window.addEventListener("blur", () => heldDuplicate.clear());
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing || event.altKey) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey && event.shiftKey && !event.metaKey && key === "q") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat && !toolkitIsolationArea()) void toolkitCloseWorkspace(toolkitSuiteClose);
      return;
    }
    if ((!event.ctrlKey && !event.metaKey) || event.shiftKey) return;
    const action = key === "t" ? commands : key === "," || event.code === "Comma" ? settings : null;
    if (action) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) open(action);
      return;
    }
    if (key !== "d" && key !== "j") return;
    // Block reserved WebView behavior only when Toolkit has a matching edit action.
    if (event.repeat) {
      if (!heldDuplicate.has(event.code)) return;
    } else {
      if (!toolkitDuplicateSelection(event.target)) return;
      heldDuplicate.add(event.code);
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true});
}

function toolkitDuplicateSelection(target) {
  if (!(target instanceof Element)) return false;
  const area = document.body.dataset.activeWorkspace;
  if (area === "text" && target.closest("#editor .cm-content")) {
    if (zn.state.readOnly || zn.state.selection.ranges.every(range => range.empty)) return false;
    const state = zn.state;
    const change = state.changeByRange(range => {
      if (range.empty) return {range};
      const insert = state.doc.slice(range.from, range.to);
      const end = range.to + insert.length;
      return {changes: {from: range.to, insert}, range: Ze.range(range.to, end)};
    });
    zn.dispatch({...change, scrollIntoView: true, userEvent: "input.duplicate"});
    return true;
  }
  if (target.matches("input, textarea")) {
    const {selectionStart: start, selectionEnd: end} = target;
    if (target.readOnly || target.disabled || target.type === "password" || start === null || start === end) return false;
    const insert = target.value.slice(start, end);
    target.setSelectionRange(end, end);
    if (!document.execCommand("insertText", false, insert)) {
      target.setRangeText(insert, end, end, "end");
      target.dispatchEvent(new InputEvent("input", {bubbles: true, inputType: "insertText", data: insert}));
    }
    target.setSelectionRange(end, end + insert.length);
    return true;
  }
  const editable = target.closest('[contenteditable="true"], [contenteditable="plaintext-only"]');
  if (editable) {
    if (area === "writer" && De?.editor?.view.dom === editable) {
      const {state, view} = De.editor;
      const selection = state.selection;
      if (!selection.node) {
        if (selection.empty || typeof selection.constructor.between !== "function") return false;
        const {from, to} = selection;
        const transaction = state.tr.replaceRange(to, to, state.doc.slice(from, to));
        if (!transaction.docChanged) return false;
        const start = transaction.mapping.map(to, -1);
        const end = transaction.mapping.map(to, 1);
        transaction.setSelection(selection.constructor.between(transaction.doc.resolve(start), transaction.doc.resolve(end)));
        view.dispatch(transaction.scrollIntoView());
        return true;
      }
      // A selected Writer image is handled by the object duplicate command.
    } else {
      const selection = document.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed || !editable.contains(selection.anchorNode) || !editable.contains(selection.focusNode)) return false;
      const original = selection.getRangeAt(0).cloneRange();
      const insert = selection.toString();
      if (!insert) return false;
      selection.collapse(original.endContainer, original.endOffset);
      if (document.execCommand("insertText", false, insert)) {
        const end = selection.focusNode;
        const offset = selection.focusOffset;
        if (end?.nodeType === Node.TEXT_NODE && editable.contains(end) && offset >= insert.length) {
          selection.setBaseAndExtent(end, offset - insert.length, end, offset);
        }
        return true;
      }
      selection.removeAllRanges();
      selection.addRange(original);
      return false;
    }
  }
  return !document.body.dataset.overview && !document.querySelector("dialog:modal") && va("toolkit-preferences").hidden &&
    typeof toolkitPowerDuplicate === "function" && toolkitPowerDuplicate(area);
}

function installToolkitRibbonSizing() {
  const groups = [...document.querySelectorAll(".writer-sections, .slides-ribbon-tabs, .app-ribbon-tabs")]
    .map(ribbon => {
      const workspace = ribbon.closest('[id$="-workspace"]');
      if (!workspace) return;
      const panels = [...ribbon.querySelectorAll('[role="tab"][aria-controls]')]
        .map(tab => va(tab.getAttribute("aria-controls"))).filter(panel => panel?.getAttribute("role") === "tabpanel");
      const stack = panels[0]?.parentElement;
      if (!stack || !panels.every(panel => panel.parentElement === stack)) return;
      for (const panel of panels) panel.dataset.toolkitRibbonPanel = "";
      return {workspace, stack, panels, size:undefined, needsMeasurement:true};
    }).filter(Boolean);
  let frame;
  const owners = new WeakMap();
  for (const group of groups) {
    owners.set(group.stack, group);
    for (const panel of group.panels) owners.set(panel, group);
  }
  function measure() {
    frame = undefined;
    const scale = toolkitInterfaceScale();
    const viewportWidth = window.innerWidth;
    for (const group of groups) {
      const {workspace, stack, panels} = group;
      if (workspace.hidden) continue;
      const visible = panels.find(panel => !panel.hidden && !panel.inert);
      const width = stack.clientWidth || visible?.clientWidth;
      if (!width || !visible) continue;
      const previous = group.size;
      const dimensionsChanged = previous?.width !== width || previous?.scale !== scale || previous?.viewportWidth !== viewportWidth;
      const contentChanged = group.needsMeasurement;
      group.needsMeasurement = false;
      const limit = Math.max(70, Math.floor(workspace.clientHeight * .35));
      if (!dimensionsChanged && !contentChanged && previous.limit === limit) continue;
      let preferred = previous?.preferred;
      if (dimensionsChanged || contentChanged) {
        if (dimensionsChanged) stack.style.removeProperty("--toolkit-ribbon-height");
        const probes = panels.map(panel => {
          const probe = panel.cloneNode(true);
          probe.removeAttribute("data-toolkit-ribbon-panel");
          probe.hidden = false;
          probe.inert = false;
          probe.setAttribute("aria-hidden", "true");
          probe.classList.add("toolkit-ribbon-probe");
          probe.style.width = width + "px";
          return probe;
        });
        stack.append(...probes);
        preferred = Math.ceil(Math.max(visible.getBoundingClientRect().height,
          ...probes.map(probe => probe.getBoundingClientRect().height)) / scale);
        for (const probe of probes) probe.remove();
      }
      const height = Math.min(preferred, limit);
      if (previous?.limit !== limit) stack.style.setProperty("--toolkit-ribbon-limit", limit + "px");
      if (height && (dimensionsChanged || previous?.height !== height)) {
        stack.style.setProperty("--toolkit-ribbon-height", height + "px");
      }
      group.size = {width, scale, viewportWidth, preferred, limit, height};
    }
  }
  function schedule() {
    frame ??= requestAnimationFrame(measure);
  }
  const resize = new ResizeObserver(entries => {
    const scale = toolkitInterfaceScale();
    for (const {target} of entries) {
      const group = owners.get(target);
      if (group.workspace.hidden || target.hidden || target.inert) continue;
      const previous = group.size;
      if (target === group.stack) {
        if (previous?.width !== target.clientWidth) schedule();
      } else if (target.getBoundingClientRect().height / scale > (previous?.height ?? 0) + 1) {
        group.needsMeasurement = true;
        schedule();
      }
    }
  });
  const content = new MutationObserver(records => {
    for (const record of records) {
      const element = record.target instanceof Element ? record.target : record.target.parentElement;
      const panel = element?.closest("[data-toolkit-ribbon-panel]");
      if (!panel) continue;
      // Selecting a tab only changes the visibility of the panel itself.
      if (record.type === "attributes" && (element.getAttribute(record.attributeName) === record.oldValue ||
        element === panel && (record.attributeName === "hidden" || record.attributeName === "inert"))) continue;
      const group = owners.get(panel);
      if (!group || group.needsMeasurement) continue;
      group.needsMeasurement = true;
      if (!group.workspace.hidden) schedule();
    }
  });
  for (const {stack, panels} of groups) {
    resize.observe(stack);
    for (const panel of panels) {
      resize.observe(panel);
      content.observe(panel, {subtree:true, childList:true, characterData:true, attributes:true,
        attributeOldValue:true, attributeFilter:["class", "hidden", "inert"]});
    }
  }
  function invalidateAll() {
    for (const group of groups) group.needsMeasurement = true;
    schedule();
  }
  window.addEventListener("resize", schedule, {passive: true});
  document.addEventListener("kulinna:workspace-changed", schedule);
  document.addEventListener("kulinna:theme", invalidateAll);
  document.addEventListener("click", event => {
    if (event.target.closest?.(".writer-sections, .slides-ribbon-tabs, .app-ribbon-tabs")) schedule();
  });
  // The initial schedule and loadingdone cover loaded and pending fonts.
  document.fonts?.addEventListener("loadingdone", invalidateAll);
  schedule();
}
