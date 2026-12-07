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
    if (event.defaultPrevented || event.isComposing || (!event.ctrlKey && !event.metaKey) || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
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
      return {workspace, stack, panels};
    }).filter(Boolean);
  let frame;
  const sizes = new WeakMap();
  function measure() {
    const scale = toolkitInterfaceScale();
    for (const {workspace, stack, panels} of groups) {
      const visible = panels.find(panel => !panel.hidden && !panel.inert);
      const width = stack.clientWidth || visible?.clientWidth;
      if (workspace.hidden || !width || !visible) continue;
      const previous = sizes.get(stack);
      if (previous?.width !== width) stack.style.removeProperty("--toolkit-ribbon-height");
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
      const preferred = Math.ceil(Math.max(visible.getBoundingClientRect().height,
        ...probes.map(probe => probe.getBoundingClientRect().height)) / scale);
      for (const probe of probes) probe.remove();
      const limit = Math.max(70, Math.floor(workspace.clientHeight * .35));
      const height = Math.min(preferred, limit);
      stack.style.setProperty("--toolkit-ribbon-limit", limit + "px");
      if (height && (previous?.width !== width || previous?.height !== height)) {
        sizes.set(stack, {width, height});
        stack.style.setProperty("--toolkit-ribbon-height", height + "px");
      }
    }
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  }
  const observer = new ResizeObserver(entries => {
    if (entries.some(({target}) => target.getBoundingClientRect().height / toolkitInterfaceScale() >
      (sizes.get(target.parentElement)?.height ?? 0) + 1)) schedule();
  });
  for (const {panels} of groups) for (const panel of panels) observer.observe(panel);
  window.addEventListener("resize", schedule, {passive: true});
  document.addEventListener("kulinna:workspace-changed", schedule);
  document.addEventListener("kulinna:theme", schedule);
  document.addEventListener("click", event => {
    if (event.target.closest?.(".writer-sections, .slides-ribbon-tabs, .app-ribbon-tabs")) schedule();
  });
  document.fonts?.ready.then(schedule);
  schedule();
}
