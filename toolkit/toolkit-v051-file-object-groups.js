const toolkitPdfIsolatedMarks = new WeakMap();
const toolkitPdfLinkedImageId = mark => mark.imageId || mark.captionFor;

function toolkitPdfLinkedMarks(page, mark) {
  if (!mark || !["image", "caption"].includes(mark.kind)) return [];
  const id = mark.kind === "image" ? mark.id : toolkitPdfLinkedImageId(mark);
  if (!id) return [];
  const image = page.marks.find(item => item.id === id && item.kind === "image");
  if (!image) return [];
  const sources = page.marks.filter(item => item.kind === "caption" && toolkitPdfLinkedImageId(item) === image.id);
  return sources.length ? [image, ...sources] : [];
}

function toolkitPdfMarkLayout(mark, dimensions) {
  if (mark.kind !== "caption") return mark;
  const text = r7(mark.text, dimensions, mark.width, mark.fontScale);
  return {...mark, ...text};
}

function toolkitPdfGroupBounds(marks, {width, height}) {
  const boxes = marks.map(mark => {
    const angle = (mark.rotation || 0) * Math.PI / 180;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const horizontal = (mark.width * cos + mark.height * height * sin / width) / 2;
    const vertical = (mark.height * cos + mark.width * width * sin / height) / 2;
    const cx = mark.x + mark.width / 2;
    const cy = mark.y + mark.height / 2;
    return {left: cx - horizontal, top: cy - vertical, right: cx + horizontal, bottom: cy + vertical};
  });
  const x = Math.min(...boxes.map(box => box.left));
  const y = Math.min(...boxes.map(box => box.top));
  return {x, y, width: Math.max(...boxes.map(box => box.right)) - x, height: Math.max(...boxes.map(box => box.bottom)) - y};
}

function toolkitPdfMarkElement(id) {
  return Dr?.querySelector(`.pdf-mark[data-mark-id="${CSS.escape(id)}"]`);
}

function toolkitPdfPaintLinkedGroup(page) {
  if (!Dr || !page || !Be.dimensions[page.source]) return;
  const selected = page.marks.find(mark => mark.id === Be.marked);
  const isolated = toolkitPdfIsolatedMarks.get(page);
  if (isolated && isolated !== selected?.id) toolkitPdfIsolatedMarks.delete(page);
  const individuallySelected = Boolean(isolated && isolated === selected?.id);
  const members = toolkitPdfLinkedMarks(page, selected);
  const memberIds = new Set(individuallySelected ? [] : members.map(mark => mark.id));
  for (const element of Dr.querySelectorAll(".pdf-mark[data-mark-id]")) {
    element.toggleAttribute("data-toolkit-pdf-linked-member", memberIds.has(element.dataset.markId));
  }
  let outline = Dr.querySelector(".toolkit-pdf-linked-group");
  if (!members.length) { outline?.remove(); return; }
  const dimensions = pf(Be.dimensions[page.source]);
  if (outline?.dataset.imageId !== members[0].id) {
    outline?.remove();
    outline = Po("div", "", "toolkit-pdf-linked-group");
    outline.dataset.imageId = members[0].id;
    outline.setAttribute("aria-hidden", "true");
    outline.append(...Gg("pdf-image-resize").filter(grip => grip.dataset.grip.length === 2));
    outline.addEventListener("pointerdown", event => toolkitPdfDragLinkedGroup(event, page, members[0], outline));
    Dr.append(outline);
  }
  outline.toggleAttribute("data-toolkit-pdf-isolated", individuallySelected);
  Kk(outline, toolkitPdfGroupBounds(members.map(mark => toolkitPdfMarkLayout(mark, dimensions)), dimensions));
}

function toolkitPdfSetLinkedSelection(page, mark, isolated) {
  if (isolated) toolkitPdfIsolatedMarks.set(page, mark.id);
  else toolkitPdfIsolatedMarks.delete(page);
}

function toolkitPdfLinkedClick(page, mark, event) {
  const [image] = toolkitPdfLinkedMarks(page, mark);
  if (!image) return false;
  if (event.detail === 2 && toolkitConfirmGroupDoubleClick(Dr,mark.id)) {
    toolkitPdfSetLinkedSelection(page, mark, true);
    // Continue through the normal inspector focus and field selection.
    return false;
  }
  EY(toolkitPdfIsolatedMarks.get(page) === mark.id ? mark.id : image.id, false);
  return true;
}

function toolkitPdfGroupChanges(original, bounds, target, scale, dimensions) {
  return original.map(mark => {
    const x = target.x + (mark.x - bounds.x) * scale;
    const y = target.y + (mark.y - bounds.y) * scale;
    const size = scale === 1 ? {} : {width: mark.width * scale, height: mark.height * scale};
    if (mark.kind === "caption" && scale !== 1) {
      size.fontScale = toolkitPdfFontScale((mark.fontScale || 1) * scale);
      size.height = r7(mark.text, dimensions, size.width, size.fontScale).height;
    }
    return {...AA(x, y), ...size};
  });
}

function toolkitPdfFontScale(value) {
  return Number.isFinite(value) ? Math.min(20, Math.max(.1, value)) : 1;
}

function toolkitPdfPreviewLinkedGroup(members, values, dimensions, layer) {
  const layouts = members.map((mark, index) => toolkitPdfMarkLayout({...mark, ...values?.[index]}, dimensions));
  const scale = layer.clientWidth / dimensions.width;
  for (const mark of layouts) {
    const element = toolkitPdfMarkElement(mark.id);
    if (!element) continue;
    Kk(element, mark);
    if (mark.kind === "caption") {
      element.style.fontSize = mark.font * scale + "px";
      element.style.lineHeight = mark.lineHeight * scale + "px";
      element.textContent = mark.lines.join("\n");
    }
  }
  const outline = layer.querySelector(".toolkit-pdf-linked-group");
  if (outline) Kk(outline, toolkitPdfGroupBounds(layouts, dimensions));
}

function toolkitPdfDragLinkedGroup(event, page, mark, handle) {
  if (event.button !== 0 || !event.isPrimary || toolkitPdfIsolatedMarks.get(page) === mark.id) return;
  const members = toolkitPdfLinkedMarks(page, mark);
  if (!members.length) return;
  const layer = Dr;
  const ownGrip = event.target.closest(".pdf-image-resize")?.dataset.grip;
  const grip = handle.classList.contains("toolkit-pdf-linked-group") ? ownGrip : undefined;
  const duplicate = event.altKey && !grip;
  event.preventDefault();
  event.stopImmediatePropagation();
  toolkitPdfSetLinkedSelection(page, mark, false);
  EY(members[0].id, false);
  handle.setPointerCapture(event.pointerId);
  const start = qC(event);
  const dimensions = pf(Be.dimensions[page.source]);
  const original = members.map(item => toolkitPdfMarkLayout(item, dimensions));
  const bounds = toolkitPdfGroupBounds(original, dimensions);
  const session = Be;
  const width = layer.clientWidth;
  const height = layer.clientHeight;
  const box = {x: bounds.x * width, y: bounds.y * height, width: bounds.width * width, height: bounds.height * height, rotation: 0};
  const widest = Math.max(...original.map(item => item.width));
  const tallest = Math.max(...original.map(item => item.height));
  const smallest = Math.min(...original.map(item => item.width));
  const minimum = Math.min(1, .02 / smallest);
  let values;
  let ghosts = [];
  const signals = new AbortController();
  const listeners = {signal: signals.signal};
  function update(pointer) {
    if (pointer.pointerId !== event.pointerId || session !== Be || page !== Di() || layer !== Dr) return;
    const position = qC(pointer);
    const dx = position.x - start.x;
    const dy = position.y - start.y;
    if (!values && Math.max(Math.abs(dx), Math.abs(dy)) < .002) return;
    const next = grip ? th(box, grip, {x: dx * width, y: dy * height},
      {proportional: true, centered: pointer.ctrlKey || pointer.metaKey, min: 1}) : null;
    const scale = next ? Math.max(minimum, Math.min(1 / widest, 1 / tallest, next.width / box.width)) : 1;
    let target;
    if (next) {
      const x = pointer.ctrlKey || pointer.metaKey ? bounds.x + bounds.width * (1 - scale) / 2 :
        grip.includes("w") ? bounds.x + bounds.width * (1 - scale) : bounds.x;
      const y = pointer.ctrlKey || pointer.metaKey ? bounds.y + bounds.height * (1 - scale) / 2 :
        grip.includes("n") ? bounds.y + bounds.height * (1 - scale) : bounds.y;
      target = {x, y};
    } else {
      // Clamp translation once for the group so all relative positions remain intact.
      const clamp = (delta, key) => Math.min(2 - Math.max(...original.map(item => item[key])),
        Math.max(-1 - Math.min(...original.map(item => item[key])), delta));
      target = {x: bounds.x + clamp(dx, "x"), y: bounds.y + clamp(dy, "y")};
    }
    values = toolkitPdfGroupChanges(original, bounds, target, scale, dimensions);
    if (duplicate && !ghosts.length) {
      ghosts = members.flatMap(item => {
        const element = toolkitPdfMarkElement(item.id);
        if (!element) return [];
        const ghost = element.cloneNode(true);
        ghost.inert = true;
        ghost.removeAttribute("data-mark-id");
        ghost.setAttribute("aria-pressed", "false");
        element.before(ghost);
        return [ghost];
      });
    }
    toolkitPdfPreviewLinkedGroup(members, values, dimensions, layer);
  }
  const autoScroll = yy(handle.closest(".pdf-viewer"), update);
  function stop(pointer) {
    if (pointer.pointerId !== event.pointerId) return;
    autoScroll.stop();
    signals.abort();
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    for (const ghost of ghosts) ghost.remove();
    if (session !== Be || page !== Di() || layer !== Dr || !members.every(item => page.marks.includes(item))) return;
    if (pointer.type !== "pointerup" || !values) {
      if (values) toolkitPdfPreviewLinkedGroup(members, null, dimensions, layer);
      return;
    }
    ic(() => {
      if (!duplicate) {
        members.forEach((item, index) => Object.assign(item, values[index]));
        return;
      }
      const id = $e();
      const group = members[0].group ? $e() : undefined;
      const copies = members.map((item, index) => ({...structuredClone(item), ...values[index], group,
        id: index ? $e() : id, ...index && {imageId: id, ...item.captionFor && {captionFor: id}}}));
      page.marks.push(...copies);
      Be.marked = copies[0].id;
    });
  }
  handle.addEventListener("pointermove", pointer => { update(pointer); if (values) autoScroll.track(pointer); }, listeners);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) handle.addEventListener(type, stop, listeners);
  document.addEventListener("keydown", key => {
    if (key.key !== "Escape") return;
    key.preventDefault();
    stop({pointerId: event.pointerId, type: "pointercancel"});
  }, listeners);
}

function toolkitPdfBindLinkedMark(element, page, mark) {
  if (!["image", "caption"].includes(mark.kind)) return;
  toolkitBindGroupClickGuard(Dr,event=>event.target.closest("[data-mark-id]")?.dataset.markId);
  element.addEventListener("pointerdown", event => toolkitPdfDragLinkedGroup(event, page, mark, element), {capture: true});
  element.addEventListener("keydown", event => {
    if (event.key !== "Escape" || toolkitPdfIsolatedMarks.get(page) !== mark.id) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitPdfSetLinkedSelection(page, mark, false);
    EY(mark.id, false);
  });
}
