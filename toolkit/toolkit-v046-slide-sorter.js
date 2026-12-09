function zNe({outline, deck, current, draw, reorder, open}) {
  const workspace = document.getElementById("slides-workspace");
  const returnTo = document.activeElement;
  const dialog = Po("dialog", "", "toolkit-dialog present-browser-dialog");
  dialog.dataset.mode = outline ? "outline" : "sorter";
  const heading = Po("h2", outline ? "Gliederung" : "Foliensortierung");
  heading.id = "slides-browser-title";
  dialog.setAttribute("aria-labelledby", heading.id);
  const header = Po("header", "", "present-browser-header");
  const items = Po("div", "", "present-browser-items");
  const actions = Po("footer", "", "present-browser-actions");
  const count = Po("output", "", "present-browser-count");
  count.setAttribute("aria-live", "polite");
  const entries = [];
  let selected = current;
  let dragged;
  let dropTarget;

  function action(label, icon, execute, iconOnly = false) {
    const button = Po("button", "", iconOnly ? "toolkit-icon-only" : "");
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.append(kv(icon));
    if (!iconOnly) button.append(label);
    button.addEventListener("click", execute);
    return button;
  }
  function openSelected() {
    dialog.close();
    open(selected);
  }
  function select(index, focus = false) {
    selected = index;
    for (const [position, {button}] of entries.entries()) {
      button.setAttribute("aria-pressed", String(position === index));
      button.tabIndex = position === index ? 0 : -1;
    }
    earlier.disabled = index === 0;
    later.disabled = index === entries.length - 1;
    count.value = `${index + 1} von ${entries.length}`;
    if (focus) entries[index].button.focus();
  }
  function updateNumber(entry, index) {
    entry.number.textContent = String(index + 1);
    const state = entry.slide.hidden ? " · ausgeblendet" : "";
    entry.button.setAttribute("aria-label", `Folie ${index + 1} · ${entry.title}${state}`);
  }
  function move(from, to) {
    if (from === to || to < 0 || to >= entries.length) return;
    reorder(from, to);
    const [entry] = entries.splice(from, 1);
    entries.splice(to, 0, entry);
    items.insertBefore(entry.button, entries[to + 1]?.button ?? null);
    entries.forEach(updateNumber);
    select(to, true);
  }
  function clearDropTarget() {
    dropTarget?.removeAttribute("data-present-drop");
    dropTarget = undefined;
  }

  const closer = action("Foliensortierung schließen", "x", () => dialog.close(), true);
  if (outline) {
    closer.title = "Gliederung schließen";
    closer.setAttribute("aria-label", closer.title);
  }
  const earlier = action("Folie früher einordnen", "arrow-left", () => move(selected, selected - 1), true);
  const later = action("Folie später einordnen", "arrow-right", () => move(selected, selected + 1), true);
  earlier.hidden = later.hidden = outline;
  const openButton = action("Folie öffnen", "external-link", openSelected);
  openButton.className = "primary";
  header.append(heading, closer);
  actions.append(earlier, later, count, openButton);
  dialog.append(header, items, actions);

  // Keep each preview attached to its own slide when reordering the list.
  const visiblePreviews = typeof IntersectionObserver === "function" ? new IntersectionObserver(records => {
    for (const record of records) {
      if (!record.isIntersecting) continue;
      const entry = entries.find(candidate => candidate.preview === record.target);
      if (entry) draw(entry.preview, entry.slide);
      visiblePreviews.unobserve(record.target);
    }
  }, {root: items, rootMargin: "120px"}) : undefined;

  for (const [index, slide] of deck.slides.entries()) {
    const headline = slide.objects.find(object => object.role === "heading" && object.text.trim()) ??
      slide.objects.find(object => object.text.trim());
    const title = headline?.text.trim().replace(/\s+/gu, " ") || "Leere Folie";
    const button = Po("button", "", "present-browser-card");
    button.type = "button";
    button.dataset.slideHidden = String(!!slide.hidden);
    button.title = title;
    const metadata = Po("span", "", "present-browser-card-label");
    const number = Po("span", "", "present-browser-number");
    metadata.append(number, Po("span", title, "present-browser-name"));
    if (slide.hidden) metadata.append(kv("eye-off"));
    let preview;
    if (outline) {
      button.append(metadata);
      const bulletList = Po("ul");
      for (const object of slide.objects) {
        if (object === headline || !["text", "artText"].includes(object.type)) continue;
        for (const line of object.text.split("\n")) if (line.trim()) bulletList.append(Po("li", line));
      }
      if (bulletList.childElementCount) button.append(bulletList);
    } else {
      preview = Po("div", "", "slide-surface");
      preview.setAttribute("aria-hidden", "true");
      preview.style.aspectRatio = deck.aspect === "standard" ? "4 / 3" : "16 / 9";
      button.append(preview, metadata);
      if (visiblePreviews) visiblePreviews.observe(preview);
      else draw(preview, slide);
      button.draggable = true;
      button.addEventListener("dragstart", event => {
        dragged = slide.id;
        select(entries.findIndex(entry => entry.slide === slide));
        event.dataTransfer.setData("application/x-kulinna-slide", slide.id);
        event.dataTransfer.effectAllowed = "move";
      });
      button.addEventListener("dragover", event => {
        if (!dragged || dragged === slide.id || !event.dataTransfer.types.includes("application/x-kulinna-slide")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (dropTarget === button) return;
        clearDropTarget();
        button.dataset.presentDrop = "";
        dropTarget = button;
      });
      button.addEventListener("dragleave", event => {
        if (dropTarget === button && !button.contains(event.relatedTarget)) clearDropTarget();
      });
      button.addEventListener("dragend", () => { dragged = undefined; clearDropTarget(); });
      button.addEventListener("drop", event => {
        const from = entries.findIndex(entry => entry.slide.id === dragged);
        const to = entries.findIndex(entry => entry.slide === slide);
        clearDropTarget();
        if (from < 0 || from === to || event.dataTransfer.getData("application/x-kulinna-slide") !== dragged) return;
        event.preventDefault();
        dragged = undefined;
        move(from, to);
      });
    }
    button.addEventListener("click", () => select(entries.findIndex(entry => entry.button === button)));
    button.addEventListener("dblclick", openSelected);
    button.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); openSelected(); return; }
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      const from = entries.findIndex(entry => entry.button === button);
      const columns = getComputedStyle(items).gridTemplateColumns.split(" ").length;
      const target = {ArrowLeft: from - 1, ArrowRight: from + 1, ArrowUp: from - columns,
        ArrowDown: from + columns, Home: 0, End: entries.length - 1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      if (event.altKey && !outline) move(from, target);
      else select(Math.max(0, Math.min(entries.length - 1, target)), true);
    });
    const entry = {slide, title, button, number, preview};
    entries.push(entry);
    updateNumber(entry, index);
    items.append(button);
  }
  workspace.append(dialog);
  dialog.addEventListener("close", () => {
    visiblePreviews?.disconnect();
    dialog.remove();
    const fallback = document.getElementById("slides-open-sorter");
    (returnTo?.getClientRects().length ? returnTo : fallback)?.focus({preventScroll: true});
  }, {once: true});
  dialog.showModal();
  select(selected, true);
}

function toolkitPresentRevealActiveThumb() {
  const list = je("slides-thumbnails");
  const id = zi + "/" + ze.slides[Jr]?.id;
  if (list.dataset.presentActiveSlide === id) return;
  list.dataset.presentActiveSlide = id;
  requestAnimationFrame(() => {
    if (list.dataset.presentActiveSlide !== id || !list.clientHeight) return;
    const thumb = list.querySelector('.slide-thumb[aria-pressed="true"]');
    if (!thumb) return;
    const scale = toolkitInterfaceScale();
    const outer = list.getBoundingClientRect();
    const inner = thumb.getBoundingClientRect();
    const horizontal = inner.left < outer.left ? inner.left - outer.left : Math.max(0, inner.right - outer.right);
    const vertical = inner.top < outer.top ? inner.top - outer.top : Math.max(0, inner.bottom - outer.bottom);
    if (horizontal || vertical) list.scrollBy({top: vertical / scale, left: horizontal / scale, behavior: "instant"});
  });
}
