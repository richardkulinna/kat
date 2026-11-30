function installToolkitWorkspaceOverview(openTemplate) {
  const overview = document.getElementById("app-overview");
  const invoiceDashboard = document.getElementById("invoice-dashboard");
  const popover = document.getElementById("overview-template-popover");
  const options = document.getElementById("overview-template-options");
  const saved = document.getElementById("overview-template-custom");
  const browse = document.getElementById("overview-template-browse");
  const generalToggle = document.getElementById("overview-template-toggle");
  const invoiceToggle = document.getElementById("invoice-template-toggle");
  let trigger;
  let workspace;

  function expanded() {
    return popover.matches(":popover-open");
  }

  function close(restoreFocus = false) {
    if (!expanded()) return;
    if (restoreFocus) trigger?.focus({preventScroll: true});
    popover.hidePopover();
  }

  function position() {
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewport = document.documentElement;
    const padding = 10;
    const offset = 7;
    const below = viewport.clientHeight - rect.bottom - padding - offset;
    const above = rect.top - padding - offset;
    const up = below < 190 && above > below;
    const width = Math.min(350, viewport.clientWidth - 2 * padding);
    const left = Math.max(padding, Math.min(rect.right - width, viewport.clientWidth - width - padding));
    popover.dataset.above = String(up);
    popover.style.setProperty("--template-width", width + "px");
    popover.style.setProperty("--template-left", left + "px");
    popover.style.setProperty("--template-top", (up ? rect.top - offset : rect.bottom + offset) + "px");
    popover.style.setProperty("--template-limit", Math.min(350, Math.max(88, up ? above : below)) + "px");
  }

  function choose(id) {
    const area = workspace;
    close(true);
    openTemplate(area, id);
  }

  function render() {
    const templates = DV[workspace] ?? [];
    saved.hidden = workspace === "invoice";
    options.replaceChildren(...templates.map(template => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = _t("file-text");
      button.querySelector("svg")?.setAttribute("aria-hidden", "true");
      const text = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = template.title;
      text.append(title);
      if (template.description) {
        const description = document.createElement("small");
        description.textContent = template.description;
        text.append(description);
      }
      button.append(text);
      button.addEventListener("click", () => choose(template.id));
      row.append(button);
      return row;
    }));
  }

  function launch(button, area) {
    if (!area || !Object.hasOwn(DV, area)) return;
    if (expanded() && button === trigger) {
      close(true);
      return;
    }
    close();
    trigger?.setAttribute("aria-expanded", "false");
    trigger = button;
    workspace = area;
    popover.setAttribute("aria-labelledby", button.id);
    render();
    position();
    popover.showPopover();
    trigger.setAttribute("aria-expanded", "true");
    popover.querySelector("#overview-template-options button, #overview-template-browse")?.focus({preventScroll: true});
  }

  for (const [button, area] of [[generalToggle, () => document.body.dataset.overview], [invoiceToggle, () => "invoice"]]) {
    button.addEventListener("click", event => {
      event.preventDefault();
      launch(button, area());
    });
  }

  browse.addEventListener("click", () => choose(undefined));
  popover.addEventListener("toggle", () => {
    trigger?.setAttribute("aria-expanded", String(expanded()));
  });
  document.addEventListener("keydown", event => {
    if (!expanded()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close(true);
      return;
    }
    if (["ArrowDown", "ArrowUp"].includes(event.key) && popover.contains(document.activeElement)) {
      const buttons = [...popover.querySelectorAll("button:not(:disabled)")].filter(button => button.getClientRects().length);
      const index = buttons.indexOf(document.activeElement);
      if (index >= 0) {
        event.preventDefault();
        buttons[(index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
      }
    }
  }, true);
  window.addEventListener("resize", () => { if (expanded()) position(); });
  document.addEventListener("kulinna:overview", () => close());
  document.addEventListener("kulinna:workspace-changed", () => close());
  new MutationObserver(() => {
    if (overview.hidden && trigger === generalToggle || invoiceDashboard.hidden && trigger === invoiceToggle) close();
  }).observe(document.body, {attributes: true, attributeFilter: ["data-overview", "data-active-workspace"]});
}
