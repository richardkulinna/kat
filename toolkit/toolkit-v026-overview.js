const toolkitWorkspaceDate = new Intl.DateTimeFormat("de-DE", {dateStyle: "medium", timeStyle: "short"});
const toolkitWorkspaceSize = new Intl.NumberFormat("de-DE", {maximumFractionDigits: 1});
const toolkitOverviewTemplateRecords = new WeakMap();

function toolkitWorkspaceFileRow(row, metadata) {
  const control = row.firstElementChild;
  const name = control.querySelector("strong");
  name.classList.add("toolkit-work-file-name");
  name.title = name.textContent;
  control.classList.add("toolkit-work-file-main");
  control.lastElementChild.replaceWith(name);
  row.classList.add("toolkit-work-file-row");
  let date;
  if (Number.isFinite(metadata.date) && metadata.date > 0) date = toolkitWorkspaceDate.format(metadata.date);
  let size;
  if (Number.isFinite(metadata.bytes)) {
    const units = ["B", "KB", "MB", "GB"];
    const unit = Math.min(units.length - 1, Math.max(0, Math.floor(Math.log2(Math.max(metadata.bytes, 1)) / 10)));
    size = toolkitWorkspaceSize.format(metadata.bytes / 1024 ** unit) + " " + units[unit];
  }
  const items = [["status", "Status", metadata.status], ["location", "Speicherort", metadata.location],
    ["date", metadata.dateLabel ?? "Datum", date], ["size", "Größe", size]];
  const descriptions = [];
  for (const [field, label, value] of items) {
    const cell = document.createElement(field === "date" && date ? "time" : "span");
    cell.className = "toolkit-work-file-cell";
    cell.dataset.fileField = field;
    if (date && field === "date") cell.dateTime = new Date(metadata.date).toISOString();
    cell.textContent = value || "—";
    if (value) {
      cell.title = value;
      descriptions.push(label + " " + value);
    } else cell.setAttribute("aria-hidden", "true");
    control.append(cell);
  }
  control.setAttribute("aria-description", descriptions.join(", "));
  return row;
}

function toolkitRememberSavedTemplate(button, record) {
  toolkitOverviewTemplateRecords.set(button, {
    id: record.id,
    title: record.title,
    custom: true,
    create: () => new File([record.blob], record.filename, {type: record.blob.type, lastModified: record.modified}),
  });
}

function installToolkitWorkspaceOverview(openTemplate) {
  const overview = document.getElementById("app-overview");
  const invoiceDashboard = document.getElementById("invoice-dashboard");
  const popover = document.getElementById("overview-template-popover");
  const menu = document.getElementById("overview-template-menu");
  const preview = document.getElementById("overview-template-preview");
  const previewTitle = preview.querySelector("h3");
  const previewMedia = preview.querySelector(".toolkit-preview-media");
  const options = document.getElementById("overview-template-options");
  const saved = document.getElementById("overview-template-custom");
  const browse = document.getElementById("overview-template-browse");
  const generalToggle = document.getElementById("overview-template-toggle");
  const invoiceToggle = document.getElementById("invoice-template-toggle");
  let trigger;
  let workspace;
  let previewAnchor;
  let previewRun;

  function setExpanded(button, open) {
    if (!button || button.getAttribute("aria-expanded") === String(open)) return;
    const icon = document.createElement("template");
    icon.innerHTML = _t(open ? "x" : "layout-template");
    const graphic = icon.content.firstElementChild;
    graphic.setAttribute("aria-hidden", "true");
    const label = open ? "Vorlagen schließen" : "Vorlage nutzen";
    button.replaceChildren(graphic, document.createTextNode(label));
    button.title = label;
    button.setAttribute("aria-expanded", String(open));
  }

  function stopPreview() {
    previewRun?.abort();
    previewRun = undefined;
    previewAnchor?.removeAttribute("data-previewing");
    previewAnchor = undefined;
    preview.hidden = true;
    previewMedia.replaceChildren();
  }

  function showPreview(button, record) {
    if (!expanded() || previewAnchor === button) return;
    stopPreview();
    previewAnchor = button;
    button.dataset.previewing = "";
    previewTitle.textContent = record.title;
    preview.hidden = false;
    toolkitSetTemplateWorkspace(preview, workspace);
    position();
    previewRun = new AbortController();
    const {signal} = previewRun;
    toolkitMountTemplatePoster(previewMedia, workspace, record, signal, false);
    const layer = toolkitPreviewElement("div", "toolkit-preview-active");
    previewMedia.append(layer);
    toolkitMountTemplatePreview(layer, workspace, record, signal).then(() => {
      if (!signal.aborted) layer.dataset.previewReady = "true";
    }).catch(() => {
      if (!signal.aborted) layer.remove();
    });
  }

  function expanded() {
    return popover.matches(":popover-open");
  }

  function close(restoreFocus = false) {
    if (!expanded()) return;
    stopPreview();
    if (restoreFocus) trigger?.focus({preventScroll: true});
    popover.hidePopover();
  }

  function position() {
    if (!trigger) return;
    const rect = toolkitInterfaceRect(trigger);
    const scale = toolkitInterfaceScale();
    const widthAvailable = innerWidth / scale;
    const heightAvailable = innerHeight / scale;
    const padding = 10;
    const offset = 7;
    const below = heightAvailable - rect.bottom - padding - offset;
    const above = rect.top - padding - offset;
    const up = below < 190 && above > below;
    const width = Math.min(350, widthAvailable - 2 * padding);
    const left = Math.max(padding, Math.min(rect.right - width, widthAvailable - width - padding));
    const roomOnLeft = left - padding - offset;
    const sideBySide = roomOnLeft >= 275 && heightAvailable >= 430;
    const previewWidth = Math.min(roomOnLeft, 460);
    const previewHeight = Math.round(previewWidth * 9 / 16) + 52;
    const previewTop = Math.max(padding, Math.min(heightAvailable - previewHeight - padding,
      toolkitInterfaceRect(previewAnchor ?? trigger).top));
    popover.dataset.above = String(up);
    popover.dataset.previewSide = sideBySide ? "left" : "inline";
    popover.style.setProperty("--template-width", width + "px");
    popover.style.setProperty("--template-left", left + "px");
    popover.style.setProperty("--template-top", (up ? rect.top - offset : rect.bottom + offset) + "px");
    popover.style.setProperty("--template-bottom", (heightAvailable - rect.top + offset) + "px");
    popover.style.setProperty("--template-limit", Math.min(sideBySide ? 350 : 490, Math.max(88, up ? above : below)) + "px");
    if (sideBySide) {
      popover.style.setProperty("--template-preview-width", previewWidth + "px");
      popover.style.setProperty("--template-preview-left", left - offset - previewWidth + "px");
      popover.style.setProperty("--template-preview-top", previewTop + "px");
    }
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
      toolkitOverviewTemplateRecords.set(button, template);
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
    setExpanded(trigger, false);
    trigger = button;
    workspace = area;
    popover.setAttribute("aria-labelledby", button.id);
    render();
    setExpanded(trigger, true);
    position();
    popover.showPopover();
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
    setExpanded(trigger, expanded());
    if (!expanded()) stopPreview();
  });
  menu.addEventListener("pointerover", event => {
    const button = event.target.closest("button");
    const record = toolkitOverviewTemplateRecords.get(button);
    if (record && event.pointerType !== "touch") showPreview(button, record);
    if (button && !record && !previewAnchor?.matches(":focus-visible")) stopPreview();
  });
  menu.addEventListener("pointerleave", () => {
    if (!previewAnchor?.matches(":focus-visible")) stopPreview();
  });
  menu.addEventListener("focusin", event => {
    const record = toolkitOverviewTemplateRecords.get(event.target);
    if (record) showPreview(event.target, record);
    else stopPreview();
  });
  menu.addEventListener("scroll", () => { if (previewAnchor) position(); }, {passive: true});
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
