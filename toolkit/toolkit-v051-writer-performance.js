const toolkitWriterSheetPaint = new WeakMap();
let toolkitWriterToolbarFrame;
let toolkitWriterDetailTimer;
let toolkitWriterDetailWork;

function toolkitWriterVisualLines(view, element, origin, scale) {
  const tree = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: node => node.parentElement.closest(".writer-page-spacer,[contenteditable=false]")
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const range = document.createRange();
  const measured = [];
  for (let text = tree.nextNode(); text; text = tree.nextNode()) {
    if (!text.length) continue;
    range.selectNodeContents(text);
    const rectangles = range.getClientRects();
    for (let index = 0; index < rectangles.length; index += 1) {
      const box = rectangles[index];
      if (!box.height) continue;
      measured.push({
        text, index, order:measured.length,
        center:(zbe(box) - origin) / scale,
        size:box.height / scale,
        top:(box.top - origin) / scale,
        bottom:(box.bottom - origin) / scale,
      });
    }
  }

  // Bidi text and adjacent marked runs can produce multiple rectangles for one line.
  measured.sort((a,b) => a.center - b.center || a.order - b.order);
  const lines = [];
  for (const row of measured) {
    const prior = lines.at(-1);
    if (!prior || row.center - prior.center >= Math.min(row.size, prior.size) * .45) {
      lines.push(row);
      continue;
    }
    if (row.order < prior.order) lines[lines.length - 1] = row;
  }

  lines.sort((a,b) => a.top - b.top || a.order - b.order);
  for (const line of lines) {
    line.position = () => {
      const {text, index, center} = line;
      let start = 0;
      if (index) {
        let end = text.length - 1;
        const threshold = origin + (center - 2) * scale;
        while (start < end) {
          const mid = start + end >> 1;
          range.setStart(text, mid);
          range.setEnd(text, mid + 1);
          if (zbe(range.getBoundingClientRect()) < threshold) start = mid + 1;
          else end = mid;
        }
      }
      return view.posAtDOM(text, start);
    };
  }
  return lines;
}

function toolkitWriterPageBlockElements(view) {
  // Root children are in document order. Decorations at page boundaries add widgets.
  const blocks = [...view.dom.children].filter(element => !element.classList.contains("ProseMirror-widget"));
  return blocks.length === view.state.doc.childCount ? blocks : null;
}

function toolkitWriterPaintSheets(current, count, lineNumbers) {
  if (toolkitWriterIsEditingPagePart(current)) return;
  const {settings, sheets} = current;
  const signature = [
    count, settings.header, settings.footer, settings.headerAlignment, settings.footerAlignment,
    settings.headerDistance, settings.footerDistance, settings.pageNumbers, settings.pageNumberStart, ma(),
  ];
  const prior = toolkitWriterSheetPaint.get(sheets);
  if (!lineNumbers.length && prior && prior.every((value, index) => value === signature[index])) return;
  const rendered = Array.from({length:count}, (_, index) => qen(settings, index, count));
  for (const {page, top, number} of lineNumbers) {
    const marker = document.createElement("span");
    marker.className = "writer-line-number";
    marker.textContent = number;
    marker.style.top = "calc(var(--page-top) + " + top + "px)";
    marker.style.right = "calc(100% - var(--page-left) + " + settings.lineNumbers.distance + "mm)";
    rendered[page]?.append(marker);
  }
  sheets.replaceChildren(...rendered);
  if (lineNumbers.length) toolkitWriterSheetPaint.delete(sheets);
  else toolkitWriterSheetPaint.set(sheets, signature);
}

function toolkitWriterApplySpacers(view, decorations) {
  const previous = AZ.getState(view.state)?.find() ?? [];
  if (previous.length === decorations.length && previous.every((item, index) =>
    item.from === decorations[index].from && item.spec.key === decorations[index].spec.key)) return;
  view.dispatch(view.state.tr.setMeta(AZ, Vr.create(view.state.doc, decorations))
    .setMeta("addToHistory", false).setMeta("preventUpdate", true));
}

function toolkitWriterCancelToolbar() {
  if (toolkitWriterToolbarFrame) cancelAnimationFrame(toolkitWriterToolbarFrame);
  toolkitWriterToolbarFrame = undefined;
}

function toolkitWriterQueueToolbar(current) {
  if (toolkitWriterToolbarFrame) return;
  toolkitWriterToolbarFrame = requestAnimationFrame(() => {
    toolkitWriterToolbarFrame = undefined;
    if (current !== De || aa.hidden || current.editor.isDestroyed) return;
    pC();
    Zot();
  });
}

function toolkitWriterCancelDetailWork() {
  clearTimeout(toolkitWriterDetailTimer);
  toolkitWriterDetailTimer = undefined;
  toolkitWriterDetailWork = undefined;
}

function toolkitWriterQueueDetails(current, transaction) {
  if (current !== De || aa.hidden || current.editor.isDestroyed) return;
  const {doc} = current.editor.state;
  if (transaction?.getMeta("toolkit-writer-page-break")) {
    toolkitWriterCancelDetailWork();
    Kot();
    return;
  }
  const clock = performance.now();
  const large = doc.content.size > 24000 || doc.childCount > 300;
  const delay = large ? 115 : 60;
  const initial = toolkitWriterDetailWork?.current === current ? toolkitWriterDetailWork.started : clock;
  toolkitWriterDetailWork = {current, started:initial};
  clearTimeout(toolkitWriterDetailTimer);
  // Paint native input immediately and update document-wide statistics, notes and
  // structure after the keystroke. Continuous input still gets periodic refreshes.
  toolkitWriterDetailTimer = setTimeout(() => {
    toolkitWriterCancelDetailWork();
    if (current === De && !aa.hidden && !current.editor.isDestroyed) Kot();
  }, Math.max(0, Math.min(delay, 450 - (clock - initial))));
  if (!large) aA();
}

function toolkitWriterFontDifferences(editor, from, to) {
  const families = new Set();
  const sizes = new Set();
  const measured = new Set();
  editor.state.doc.nodesBetween(from, to, (node, position, parent) => {
    if (families.size > 1 && sizes.size > 1) return false;
    if (!node.isText) return;
    const typography = node.marks.find(mark => mark.type.name === "textStyle");
    const inlineCode = node.marks.some(mark => mark.type.name === "code");
    const key = JSON.stringify([parent?.type.name, parent?.attrs.level, inlineCode, typography?.attrs.fontFamily, typography?.attrs.fontSize]);
    if (measured.has(key)) return;
    measured.add(key);
    const {node:dom} = editor.view.domAtPos(Math.min(position + 1, to));
    const style = getComputedStyle(dom.nodeType === Node.ELEMENT_NODE ? dom : dom.parentElement);
    families.add(style.fontFamily);
    sizes.add(style.fontSize);
  });
  return {family:families.size > 1, size:sizes.size > 1};
}


function toolkitWriterSetAttribute(element, attribute, value) {
  if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
}
