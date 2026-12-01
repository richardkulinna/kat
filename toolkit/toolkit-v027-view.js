function installToolkitViewZoom() {
  const existing = {
    design: {area: "design-workspace", status: "design-zoom-fit"},
    motion: {area: "motion-workspace", status: "motion-zoom-reset"},
  };
  const pages = {
    home: "#home-workspace > .home-content",
    invoice: "#invoice-workspace > .toolkit-invoice-content",
    references: "#refs-body",
  };
  for (const controls of document.querySelectorAll("[data-view-zoom]")) {
    const area = controls.dataset.viewZoom;
    const output = controls.querySelector("[data-view-level]");
    const binding = existing[area];
    const editor = binding && va(binding.area);
    const status = binding && va(binding.status);
    const page = !binding && document.querySelector(pages[area]);
    if (!editor && !page) continue;
    let zoom = 100;
    function update() {
      const level = status?.textContent.trim() || zoom + " %";
      if (output.value !== level) output.value = level;
    }
    controls.addEventListener("click", event => {
      const button = event.target.closest("[data-view-step]");
      if (!button) return;
      const direction = Number(button.dataset.viewStep);
      if (editor) editor.dispatchEvent(new CustomEvent("kulinna:zoom", {detail: {direction}, cancelable: true}));
      else {
        zoom = direction ? Math.max(70, Math.min(160, zoom + direction * 10)) : 100;
        page.style.zoom = zoom === 100 ? "" : String(zoom / 100);
        controls.querySelector('[data-view-step="-1"]').disabled = zoom === 70;
        controls.querySelector('[data-view-step="1"]').disabled = zoom === 160;
      }
      update();
    });
    if (status) new MutationObserver(update).observe(status, {childList: true, subtree: true, characterData: true});
    update();
  }
  for (const trigger of document.querySelectorAll("[data-view-trigger]")) {
    const popup = va(trigger.getAttribute("aria-controls"));
    document.body.append(popup);
    popup.addEventListener("beforetoggle", event => {
      if (event.newState !== "open") return;
      const rect = trigger.getBoundingClientRect();
      popup.style.setProperty("--view-left", Math.max(8, Math.min(rect.left, innerWidth - 285)) + "px");
      popup.style.setProperty("--view-top", Math.min(rect.bottom + 5, innerHeight - 80) + "px");
    });
    popup.addEventListener("toggle", event => trigger.setAttribute("aria-expanded", String(event.newState === "open")));
    document.addEventListener("kulinna:workspace-changed", () => { if (popup.matches(":popover-open")) popup.hidePopover(); });
  }
}
