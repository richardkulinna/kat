const toolkitWriterWrapChoices = [
  ["flow", "Im Text", "align-vertical-justify-center"],
  ["left", "Quadrat · Bild links", "panel-left"],
  ["right", "Quadrat · Bild rechts", "panel-right"],
  ["block", "Oben und unten", "panels-top-left"],
  ["front", "Vor den Text", "layers"],
  ["behind", "Hinter den Text", "layers-2"],
];
let toolkitWriterInlinePreview;
let toolkitWriterZoomAnchor;
let toolkitWriterZoomAnimation;
let toolkitCloseWriterWrap;

function toolkitWriterSourceIdent(id) {
  return typeof id === "string" && /^[a-z0-9_-]{1,120}$/iu.test(id) ? id : "";
}

function toolkitWriterSourceGeometry(value) {
  const {x, y, width} = value ?? {};
  if (![x, y, width].every(Number.isFinite) || width <= 0) return null;
  const clamp = (number, min, max) => Math.round(Math.max(min, Math.min(max, number)) * 100) / 100;
  return {x: clamp(x, -10000, 10000), y: clamp(y, -10000, 10000), width: clamp(width, 1, 10000)};
}

const toolkitWriterSourceGeometryProperties = {
  x: "--writer-source-offset-x", y: "--writer-source-offset-y", width: "--writer-source-width",
};

function toolkitWriterSourceAttributes(attribute) {
  const identity = value => toolkitWriterSourceIdent(value) || null;
  if (attribute === "sourceGeometry") return {
    default: null,
    parseHTML(node) {
      const property = node.getAttribute("data-writer-source-geometry");
      if (!property) return null;
      const [x, y, width] = property.split(",").map(Number);
      return toolkitWriterSourceGeometry({x, y, width});
    },
    renderHTML(attrs) {
      const geometry = attrs.captionFor && attrs.group && toolkitWriterSourceGeometry(attrs.sourceGeometry);
      return geometry ? {
        "data-writer-source-geometry": [geometry.x, geometry.y, geometry.width].join(","),
        style: Object.entries(toolkitWriterSourceGeometryProperties).map(([key, name]) => `${name}:${geometry[key]}px`).join(";"),
      } : {};
    },
  };
  if (attribute === "objectId") return {
    default: null,
    parseHTML: node => identity(node.getAttribute("data-writer-object")),
    renderHTML: attrs => identity(attrs.objectId) ? {
      "data-writer-object": attrs.objectId,
      style: "anchor-name:--writer-source-" + attrs.objectId,
    } : {},
  };
  if (attribute === "group" || attribute === "captionFor") {
    const name = "data-writer-" + (attribute === "group" ? "group" : "source");
    return {
      default: null,
      parseHTML: node => identity(node.getAttribute(name)),
      renderHTML: attrs => identity(attrs[attribute]) ? {
        [name]: attrs[attribute],
        ...attribute === "captionFor" && {style: "--writer-source-anchor:--writer-source-" + attrs.captionFor},
      } : {},
    };
  }
  return {default:null, rendered:false};
}

function toolkitWriterHasSource(node) {
  return node?.type.name === "paragraph" && node.attrs.captionFor && node.attrs.group;
}

function toolkitWriterSourceGroup(doc, node) {
  const linked = node?.attrs.group && (node.type.name === "image" ? node.attrs.objectId : node.attrs.captionFor);
  if (!linked) return [];
  const group = [];
  doc.descendants((item, position) => {
    if (item.attrs.group === node.attrs.group &&
        (item.type.name === "image" && item.attrs.objectId === linked || toolkitWriterHasSource(item) && item.attrs.captionFor === linked)) {
      group.push({node:item, position});
    }
  });
  return group;
}

function toolkitWriterUpdateSourceGroup(view, node, action) {
  const group = toolkitWriterSourceGroup(view.state.doc, node);
  if (!group.length) return;
  const tr = jo(view.state.tr);
  const items = action === "delete-group" ? group : group.filter(item =>
    action === "detach" || toolkitWriterHasSource(item.node) && item.node === node);
  for (const {node:item, position} of items.reverse()) {
    if (action === "detach") {
      tr.setNodeMarkup(position, undefined, {...item.attrs, group:null, captionFor:null, generatedCaption:null,
        ...toolkitWriterHasSource(item) && {sourceGeometry:null}});
    } else tr.delete(position, position + item.nodeSize);
  }
  if (tr.docChanged) view.dispatch(tr);
}

function toolkitWriterCleanRemovedSources(transactions, previous, next) {
  if (previous.doc === next.doc) return null;
  let changedImage = false;
  for (const transaction of transactions) {
    for (const [index, step] of transaction.steps.entries()) {
      step.getMap().forEach((from, to) => {
        if (changedImage || to <= from) return;
        transaction.docs[index].nodesBetween(from, to, node => {
          if (node.type.name === "image" && node.attrs.group && node.attrs.objectId) changedImage = true;
          return !changedImage;
        });
      });
      if (changedImage) break;
    }
  }
  if (!changedImage) return null;
  // Only remove a source when a bound image from the previous transaction disappeared.
  const surviving = new Set();
  const sources = [];
  next.doc.descendants((node, position) => {
    if (node.type.name === "image" && node.attrs.objectId) surviving.add(node.attrs.objectId);
    if (toolkitWriterHasSource(node) && !surviving.has(node.attrs.captionFor)) sources.push({node, position});
  });
  const removed = sources.filter(({node}) => !surviving.has(node.attrs.captionFor));
  if (!removed.length) return null;
  const known = new Set();
  previous.doc.descendants(node => {
    if (node.type.name === "image" && node.attrs.group && node.attrs.objectId) known.add(node.attrs.objectId);
  });
  const tr = next.tr;
  for (const {node, position} of removed.reverse()) {
    if (known.has(node.attrs.captionFor)) tr.delete(position, position + node.nodeSize);
  }
  return tr.docChanged ? tr : null;
}

function toolkitWriterImageAttrs(view, node, position, wrap) {
  const attrs = node.attrs;
  const image = view.nodeDOM(position);
  const floating = N7(wrap);
  const needsOrigin = image instanceof HTMLElement && floating && !N7(attrs.wrap);
  return {...attrs, wrap, ...needsOrigin && {imageX:image.offsetLeft, imageY:image.offsetTop}};
}

function toolkitWriterStartIsolatedImage(view, image, element, zoom) {
  if (element.dataset.writerGroupIsolation !== "member" || !CSS.supports("top", "anchor(bottom)") || !(zoom > 0)) return null;
  const source = toolkitWriterSourceGroup(view.state.doc, image).find(({position, node}) =>
    toolkitWriterHasSource(node) && view.nodeDOM(position) === element.nextElementSibling);
  if (!source) return null;
  const caption = view.nodeDOM(source.position);
  const bounds = caption.getBoundingClientRect();
  const anchor = element.getBoundingClientRect();
  return {source, view, x:element.offsetLeft, y:element.offsetTop, width:bounds.width / zoom,
    offsetX:(bounds.left - anchor.left) / zoom,
    offsetY:(bounds.top - anchor.bottom) / zoom - (parseFloat(getComputedStyle(caption).marginBlockStart) || 0),
    original:toolkitWriterSourceGeometry(source.node.attrs.sourceGeometry)};
}

function toolkitWriterPaintSourceGeometry(hold, geometry) {
  const caption = hold.view.nodeDOM(hold.source.position);
  if (!(caption instanceof HTMLElement)) return;
  hold.view.domObserver.stopped(() => {
    for (const [key, name] of Object.entries(toolkitWriterSourceGeometryProperties)) {
      if (geometry) caption.style.setProperty(name, geometry[key] + "px");
      else caption.style.removeProperty(name);
    }
  });
}

function toolkitWriterRestoreIsolatedImage(hold) {
  if (hold) toolkitWriterPaintSourceGeometry(hold, hold.original);
}

function toolkitWriterHoldIsolatedImage(hold, image) {
  if (!hold || !N7(image.wrap)) return;
  const geometry = toolkitWriterSourceGeometry({
    x: hold.offsetX + hold.x - image.imageX,
    y: hold.offsetY + hold.y - image.imageY,
    width: hold.width,
  });
  if (!geometry) return;
  hold.preview = geometry;
  toolkitWriterPaintSourceGeometry(hold, geometry);
}

function toolkitWriterCommitIsolatedImage(transaction, hold, image) {
  if (!hold?.preview) return;
  const {position} = hold.source;
  const live = transaction.doc.nodeAt(position);
  if (toolkitWriterHasSource(live) && live.attrs.captionFor === image.objectId && live.attrs.group === image.group) {
    transaction.setNodeMarkup(position, undefined, {...live.attrs, sourceGeometry:hold.preview});
  }
}

function toolkitWriterNodeAtElement(view, element, type) {
  let result;
  view.state.doc.descendants((node, position) => {
    if (result) return false;
    if (node.type.name === type && view.nodeDOM(position) === element) result = {node, position};
  });
  return result;
}

let toolkitWriterIsolatedSourceGroup;
let toolkitWriterGroupFrame;
let toolkitWriterGroupFrameQueued;

function toolkitWriterQueueGroupFrame() {
  if (toolkitWriterGroupFrameQueued) return;
  toolkitWriterGroupFrameQueued = requestAnimationFrame(() => {
    toolkitWriterGroupFrameQueued = undefined;
    toolkitWriterPaintGroupFrame(De);
  });
}

function toolkitWriterPaintGroupFrame(current) {
  const view = current?.editor?.view;
  const paper = current?.paper;
  if (toolkitWriterGroupFrame && toolkitWriterGroupFrame.parentElement !== paper) {
    toolkitWriterGroupFrame.remove();
    toolkitWriterGroupFrame = undefined;
  }
  const isolated = toolkitWriterIsolatedSourceGroup?.view === view && toolkitWriterIsolatedSourceGroup?.member?.isConnected
    ? toolkitWriterIsolatedSourceGroup : null;
  const selected = view?.state.selection.node;
  const group = selected?.attrs.group;
  const identity = selected?.type.name === "image" ? selected.attrs.objectId : selected?.attrs.captionFor;
  let elements = isolated?.elements.filter(element => element.isConnected);
  if (!elements && group && identity) {
    const selector = '[data-writer-group="' + CSS.escape(group) + '"]';
    const id = CSS.escape(identity);
    elements = [...view.dom.querySelectorAll(selector + '[data-writer-object="' + id + '"],' +
      selector + '[data-writer-source="' + id + '"]')];
  }
  if (!paper || !paper.offsetWidth || !elements || elements.length < 2) {
    if (toolkitWriterGroupFrame) toolkitWriterGroupFrame.hidden = true;
    return;
  }
  if (!toolkitWriterGroupFrame) {
    toolkitWriterGroupFrame = Po("div", "", "toolkit-writer-group-frame");
    toolkitWriterGroupFrame.setAttribute("aria-hidden", "true");
    paper.append(toolkitWriterGroupFrame);
  }
  const frame = toolkitWriterGroupFrame;
  const boxes = elements.map(element => element.getBoundingClientRect());
  const bounds = paper.getBoundingClientRect();
  const scale = bounds.width / paper.offsetWidth || 1;
  const x = Math.min(...boxes.map(box => box.left));
  const y = Math.min(...boxes.map(box => box.top));
  Object.assign(frame.style,{
    left:(x - bounds.left) / scale - paper.clientLeft + "px",
    top:(y - bounds.top) / scale - paper.clientTop + "px",
    width:(Math.max(...boxes.map(box => box.right)) - x) / scale + "px",
    height:(Math.max(...boxes.map(box => box.bottom)) - y) / scale + "px",
  });
  frame.toggleAttribute("data-toolkit-writer-isolated", Boolean(isolated));
  frame.hidden = false;
}


function toolkitWriterClearIsolatedSourceGroup() {
  if (!toolkitWriterIsolatedSourceGroup) return;
  for (const element of toolkitWriterIsolatedSourceGroup.elements) delete element.dataset.writerGroupIsolation;
  toolkitWriterIsolatedSourceGroup = undefined;
  toolkitWriterQueueGroupFrame();
}

function toolkitWriterIsolateSourceGroup(view, node, position) {
  toolkitWriterClearIsolatedSourceGroup();
  const elements = toolkitWriterSourceGroup(view.state.doc,node)
    .map(item => view.nodeDOM(item.position))
    .filter(element => element instanceof HTMLElement);
  if (elements.length < 2) return false;
  const member = view.nodeDOM(position);
  if (!(member instanceof HTMLElement)) return false;
  member.dataset.writerGroupIsolation = "member";
  toolkitWriterIsolatedSourceGroup = {elements, member, view};
  toolkitWriterQueueGroupFrame();
  return true;
}

function toolkitWriterSourceInteraction(current, view, event) {
  if (current !== De || !view.editable || event.shiftKey) return false;
  const target = event.target instanceof Element && event.target;
  const caption = target?.closest?.("p[data-writer-source][data-writer-group]");
  const image = target?.closest?.(".writer-image-object");
  const sourceSelection = view.state.selection;
  let found = caption && toolkitWriterNodeAtElement(view, caption, "paragraph") ||
    image && toolkitWriterNodeAtElement(view, image, "image");
  if (!found && event.type === "contextmenu" && event.button === 0 &&
      (sourceSelection.node?.type.name === "image" || toolkitWriterHasSource(sourceSelection.node))) {
    found = {node:sourceSelection.node, position:sourceSelection.from};
  }
  if (!found && event.type === "contextmenu" && !image && !caption && sourceSelection.empty) {
    // Behind-text images still respond in uncovered parts of their rectangle.
    const {clientX:x, clientY:y} = event;
    const direct = typeof document.caretPositionFromPoint === "function" && document.caretPositionFromPoint(x, y);
    const text = direct?.offsetNode;
    const range = text?.nodeType === Node.TEXT_NODE && document.createRange();
    if (range) {
      range.setStart(text, Math.max(0, direct.offset - 1));
      range.setEnd(text, Math.min(text.length, direct.offset + 1));
      if ([...range.getClientRects()].some(box => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)) return false;
    }
    const beneath = [...view.dom.querySelectorAll('.writer-image-object[data-image-wrap="behind"]')].findLast(element => {
      const box = element.getBoundingClientRect();
      return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    });
    if (beneath) found = toolkitWriterNodeAtElement(view, beneath, "image");
  }
  if (!found) return false;
  const {node, position} = found;
  const isImage = node.type.name === "image";
  if (event.type === "pointerdown") {
    if (isImage || event.button !== 0 || !event.isPrimary || event.ctrlKey || event.metaKey || event.altKey ||
        toolkitWriterIsolatedSourceGroup?.member === caption) return false;
    const image = toolkitWriterSourceGroup(view.state.doc,node).find(item=>item.node.type.name === "image");
    if (!image) return false;
    event.preventDefault();
    view.domSel.suppressChanges();
    view.dispatch(view.state.tr.setSelection(Nt.create(view.state.doc,image.position)));
    view.focus();
    toolkitWriterQueueGroupFrame();
    return true;
  }
  if (event.type === "dblclick") {
    if (!view.domObserver.stopped(() => toolkitWriterIsolateSourceGroup(view,node,position))) return false;
    event.preventDefault();
    view.domSel.suppressChanges();
    view.dispatch(view.state.tr.setSelection(Nt.create(view.state.doc, position)));
    view.focus();
    return true;
  }
  const sources = toolkitWriterSourceGroup(view.state.doc, node);
  const grouped = sources.some(item => toolkitWriterHasSource(item.node));
  const select = () => {
    if (current !== De || view.state.doc.nodeAt(position) !== node) return false;
    view.dispatch(view.state.tr.setSelection(Nt.create(view.state.doc, position)));
    return true;
  };
  const items = isImage ? ["front", "behind", "flow"].map(value =>
    toolkitWriterWrapChoices.find(([wrap]) => wrap === value))
    .map(([wrap, label, icon]) => ({label, icon, checked:node.attrs.wrap === wrap, action:() => {if (select()) iVe(current.editor, wrap);}})) : [];
  if (grouped) items.push({label:"Gruppe auflösen", icon:"ungroup", action:() => {if (select()) toolkitWriterUpdateSourceGroup(view, node, "detach");}});
  if (!isImage || grouped) items.push({label:isImage ? "Bild mit Quelle löschen" : "Quellenblock löschen", icon:"trash-2",
    action:() => {if (select()) toolkitWriterUpdateSourceGroup(view, node, isImage ? "delete-group" : "delete-source");}});
  if (!items.length) return false;
  event.preventDefault();
  event.stopPropagation();
  sd({x:event.clientX, y:event.clientY, anchor:view.nodeDOM(position), items, restoreFocus:view.dom});
  return true;
}

function toolkitWriterInstallWrap() {
  document.addEventListener("pointerdown", event => {
    const group = toolkitWriterIsolatedSourceGroup;
    if (group && !group.member.contains(event.target)) toolkitWriterClearIsolatedSourceGroup();
  }, {capture:true, passive:true});
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") toolkitWriterClearIsolatedSourceGroup();
  });

  const select = ft("writer-image-wrap");
  const control = ft("toolkit-writer-wrap");
  const menu = Po("div", "", "toolkit-context-menu");
  menu.id = "toolkit-writer-wrap-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Textumbruch");
  menu.setAttribute("popover", "auto");
  document.body.append(menu);
  let current;
  let items = [];
  const preview = value => {
    if (!current) return;
    if (current.document !== current.view.state.doc) return;
    current.element.dispatchEvent(new CustomEvent("toolkit:writer-image-preview", {detail:value || null}));
    aA();
  };
  function reset() {
    preview("");
    current = undefined;
    control.setAttribute("aria-expanded", "false");
    control.lastElementChild.replaceChildren(kv("chevron-down"));
  }
  toolkitCloseWriterWrap = (refocus = false) => {
    if (!current) return;
    if (menu.matches(":popover-open")) menu.hidePopover();
    reset();
    if (refocus) control.focus({preventScroll:true});
  };
  function position() {
    const scale = toolkitInterfaceScale();
    const box = toolkitInterfaceRect(control);
    const maximum = document.documentElement.clientHeight / scale;
    const below = maximum - box.bottom - 12;
    const above = box.top - 12;
    const down = below >= Math.min(menu.offsetHeight, above);
    menu.style.maxBlockSize = `${Math.max(80,down ? below : above)}px`;
    menu.style.left = `${Math.max(8,Math.min(box.left,document.documentElement.clientWidth / scale - menu.offsetWidth - 8))}px`;
    menu.style.top = `${down ? box.bottom + 5 : Math.max(8,box.top - menu.offsetHeight - 5)}px`;
  }
  control.addEventListener("click", event => {
    if (current) return toolkitCloseWriterWrap(true);
    if (!De) return;
    const {view} = De.editor;
    const selection = view.state.selection;
    const node = selection.node;
    const element = view.nodeDOM(selection.from);
    if (node?.type.name !== "image" || !(element instanceof HTMLElement)) return;
    current = {view, document:view.state.doc, node, element, writer:De};
    items = toolkitWriterWrapChoices.map(([wrap,label,icon]) => {
      const option = Po("button");
      option.type = "button";
      option.tabIndex = -1;
      option.dataset.wrap = wrap;
      option.setAttribute("role", "menuitemradio");
      option.setAttribute("aria-checked", String(select.value === wrap));
      option.append(kv(icon), Po("span", label, "toolkit-wrap-label"));
      option.addEventListener("pointerenter", () => preview(wrap));
      option.addEventListener("focus", () => preview(wrap));
      option.addEventListener("click", () => {
        const {writer, document:doc} = current;
        toolkitCloseWriterWrap();
        if (writer === De && view.state.doc === doc) iVe(writer.editor, wrap);
      });
      return option;
    });
    menu.replaceChildren(...items);
    menu.style.removeProperty("max-block-size");
    menu.showPopover();
    position();
    control.setAttribute("aria-expanded", "true");
    control.lastElementChild.replaceChildren(kv("x"));
    if (!event.detail) (items.find(item => item.dataset.wrap === select.value) ?? items[0]).focus({preventScroll:true});
  });
  control.addEventListener("keydown", event => {
    if (current && event.key === "Escape") {
      event.preventDefault();
      toolkitCloseWriterWrap(true);
    }
  });
  menu.addEventListener("pointerleave", () => preview(""));
  menu.addEventListener("toggle", () => {if (!menu.matches(":popover-open") && current) reset();});
  menu.addEventListener("keydown", event => {
    const index = items.indexOf(document.activeElement);
    const next = {ArrowDown:(index + 1) % items.length, ArrowUp:(index + items.length - 1) % items.length, Home:0, End:items.length - 1}[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items[next].focus({preventScroll:true});
    } else if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      toolkitCloseWriterWrap(true);
    }
  });
  window.addEventListener("resize", () => toolkitCloseWriterWrap());
  document.addEventListener("kulinna:documents", () => {
    if (current && (current.writer !== De || current.document !== current.view.state.doc)) toolkitCloseWriterWrap();
  });
  document.addEventListener("kulinna:workspace-changed", () => {
    if (aa.hidden) toolkitCloseWriterWrap();
  });
}

function toolkitWriterFocusPoint(point) {
  const area = fC.getBoundingClientRect();
  if (point && point.x >= area.left && point.x < area.right && point.y >= area.top && point.y < area.bottom) return point;
  return {x:(area.left + area.right) / 2, y:(area.top + area.bottom) / 2};
}

function toolkitWriterKeepZoomAnchor(anchor) {
  if (anchor.current !== De || aa.hidden) return;
  const rect = anchor.current.paper.getBoundingClientRect();
  const area = fC.getBoundingClientRect();
  const scale = area.width / fC.offsetWidth || 1;
  fC.scrollBy({
    left:(rect.left + anchor.u * rect.width - anchor.point.x) / scale,
    top:(rect.top + anchor.v * rect.width - anchor.point.y) / scale,
    behavior:"instant",
  });
}

function toolkitWriterZoomAt(target, point) {
  if (!De || kh === target) return;
  toolkitWriterZoomAnimation?.cancel();
  toolkitWriterCancelCaretMove();
  const paper = De.paper.getBoundingClientRect();
  const currentPoint = toolkitWriterFocusPoint(point);
  toolkitWriterZoomAnchor = paper.width && {current:De, point:currentPoint, u:(currentPoint.x - paper.left) / paper.width,
    v:(currentPoint.y - paper.top) / paper.width, direction:target > kh ? 1 : -1};
  kh = target;
  TZ();
  if (toolkitWriterZoomAnchor) toolkitWriterKeepZoomAnchor(toolkitWriterZoomAnchor);
}

function toolkitWriterFinishZoom(current) {
  const anchor = toolkitWriterZoomAnchor;
  if (!anchor || anchor.current !== current) return;
  toolkitWriterZoomAnchor = undefined;
  toolkitWriterKeepZoomAnchor(anchor);
  if (!toolkitWriterMotionAllowed() || !current.paper.animate) return;
  const x = `${anchor.u * 100}%`;
  const y = `${Math.max(0, anchor.point.y - current.paper.getBoundingClientRect().top)}px`;
  toolkitWriterZoomAnimation = current.paper.animate(
    [{transform:`scale(${1 - anchor.direction * .012})`,transformOrigin:`${x} ${y}`},
      {transform:"none",transformOrigin:`${x} ${y}`}],
    {duration:125,easing:"cubic-bezier(.16,1,.3,1)"},
  );
}

function toolkitWriterMotionAllowed() {
  const motion = document.documentElement.dataset.motion;
  return motion === "full" || motion !== "reduce" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function toolkitWriterClearInlinePreview() {
  const prior = toolkitWriterInlinePreview;
  toolkitWriterInlinePreview = undefined;
  if (!prior || prior.view.isDestroyed || prior.view.state.doc !== prior.document) return;
  const tr = prior.view.state.tr.setMeta(toolkitWriterPreviewKey, Vr.empty)
    .setMeta("addToHistory", false).setMeta("preventUpdate", true);
  prior.view.dispatch(tr);
}

function toolkitWriterPreviewStyle(owner, styles, block = false) {
  if (!styles || !De || aa.hidden || !De.editor.view.editable) {
    if (owner === toolkitWriterInlinePreview?.owner) toolkitWriterClearInlinePreview();
    return;
  }
  const {view} = De.editor;
  const {doc, selection} = view.state;
  if (selection.node) return;
  if (toolkitWriterInlinePreview?.owner !== owner || toolkitWriterInlinePreview.document !== doc) toolkitWriterClearInlinePreview();
  const style = Object.entries(styles).map(([name,value]) => name + ":" + value).join(";");
  const paragraphSample = typeof block === "object" ? block : null;
  const signature = paragraphSample ? JSON.stringify(paragraphSample) : style;
  const {from, to} = selection;
  if (toolkitWriterInlinePreview?.signature === signature && toolkitWriterInlinePreview.from === from && toolkitWriterInlinePreview.to === to) return;
  toolkitWriterInlinePreview = {owner, view, document:doc, signature, from, to};
  const decorations = [];
  if (block) {
    doc.nodesBetween(from, to, (node, position) => {
      if (!node.isTextblock) return;
      const attributes = paragraphSample
        ? toolkitWriterParagraphDecoration(paragraphSample, doc, node, position, decorations.length + 1)
        : {style, "data-toolkit-writer-inline-preview":""};
      if (attributes) decorations.push(Na.node(position, position + node.nodeSize, attributes));
      return false;
    });
  } else if (from !== to) {
    decorations.push(Na.inline(from, to, {style, "data-toolkit-writer-inline-preview":"", nodeName:"span"}));
  } else {
    decorations.push(Na.widget(from, () => {
      const sample = Po("span", "Aa", "toolkit-writer-inline-caret-preview");
      sample.setAttribute("aria-hidden", "true");
      sample.contentEditable = "false";
      sample.style.cssText = style;
      sample.dataset.toolkitWriterInlinePreview = "";
      return sample;
    }, {key:"writer-inline-" + style, side:1}));
  }
  const tr = view.state.tr.setMeta(toolkitWriterPreviewKey, Vr.create(doc,decorations))
    .setMeta("addToHistory", false).setMeta("preventUpdate", true);
  view.dispatch(tr);
}

function toolkitWriterPreviewPalette(input, color) {
  if (input.id !== "writer-color" && input.id !== "writer-highlight") return;
  const valid = color && Zv(color);
  toolkitWriterPreviewStyle(input, valid && {
    [input.id === "writer-color" ? "--writer-preview-ink" : "--writer-preview-marker"]:valid,
  });
}

function toolkitBindPaletteHover(panel, base, shades, input, setShades) {
  let timer;
  let previousBase;
  let open = false;
  const cancel = () => {clearTimeout(timer); timer = undefined;};
  const clear = () => {cancel(); toolkitWriterPreviewPalette(input, "");};
  const show = (swatch, updateShades) => {
    const color = swatch.dataset.color;
    if (updateShades) {
      previousBase = color;
      setShades(color);
    }
    toolkitWriterPreviewPalette(input, color);
  };
  panel.addEventListener("pointerover", event => {
    const swatch = event.target.closest(".palette-swatch");
    if (!swatch || swatch.contains(event.relatedTarget)) return;
    cancel();
    timer = setTimeout(() => {
      if (open && swatch.matches(":hover")) show(swatch, base.contains(swatch) && previousBase !== swatch.dataset.color);
    }, 175);
  });
  panel.addEventListener("focusin", event => {
    const swatch = event.target.closest(".palette-swatch");
    if (!swatch?.matches(":focus-visible")) return;
    cancel();
    show(swatch, base.contains(swatch) && previousBase !== swatch.dataset.color);
  });
  panel.addEventListener("pointerout", event => {
    const swatch = event.target.closest(".palette-swatch");
    if (!swatch || swatch.contains(event.relatedTarget)) return;
    clear();
  });
  panel.addEventListener("click", event => {
    if (event.target.closest(".palette-swatch")) clear();
  }, {capture:true});
  if (typeof shades.animate === "function") {
    const change = new MutationObserver(() => {
      if (!open || !toolkitWriterMotionAllowed()) return;
      const tones = shades.firstElementChild;
      tones?.animate([{opacity:.55,transform:"translateY(2px)"},{opacity:1,transform:"none"}],
        {duration:125,easing:"ease-out"});
    });
    change.observe(shades, {childList:true});
  }
  return value => {
    open = value;
    if (!value) {
      previousBase = undefined;
      clear();
    }
  };
}

function toolkitWriterPreviewTypography(control, raw) {
  let value;
  let property;
  if (control.id === "writer-font") {
    const family = a5(raw);
    value = family && JSON.stringify(family);
    property = "--writer-preview-font";
  } else if (control.id === "writer-size") {
    const size = FQ(raw, 5, 144);
    value = size && size + "pt";
    property = "--writer-preview-size";
  } else return;
  toolkitWriterPreviewStyle(control, value && {[property]:value});
}

function toolkitWriterInstallFormatHover() {
  const formats = {
    bold:["bold", "font-weight", "700", "400"],
    italic:["italic", "font-style", "italic", "normal"],
    underline:["underline", "text-decoration-line", "underline", "none"],
    strike:["strike", "text-decoration-line", "line-through", "none"],
    sub:["subscript", "vertical-align", "sub", "baseline"],
    sup:["superscript", "vertical-align", "super", "baseline"],
  };
  for (const control of aa.querySelectorAll(".writer-tool-row button[data-cmd]")) {
    const command = control.dataset.cmd;
    const entry = formats[command];
    const aligned = ["left","right","center","justify"].includes(command);
    const paragraphSample = toolkitWriterParagraphPreviewControlChoices.includes(command);
    if (!entry && !aligned && !paragraphSample) continue;
    const show = () => {
      if (!De || control.disabled) return;
      if (paragraphSample) return toolkitWriterParagraphSample(control, command);
      const [mark, prop, active, inactive] = entry || [];
      toolkitWriterPreviewStyle(control, aligned ? {"text-align":command} :
        {[prop]:De.editor.isActive(mark) ? inactive : active}, aligned);
    };
    const reset = () => toolkitWriterPreviewStyle(control, null);
    control.addEventListener("pointerenter", show);
    control.addEventListener("pointerleave", reset);
    control.addEventListener("focus", () => {if (control.matches(":focus-visible")) show();});
    control.addEventListener("blur", reset);
    control.addEventListener("click", reset, {capture:true});
  }
  for (const id of ["writer-font", "writer-size"]) {
    const control = ft(id);
    control.addEventListener("input", () => toolkitWriterPreviewTypography(control, control.value));
    for (const event of ["blur", "change"]) control.addEventListener(event, () => toolkitWriterPreviewTypography(control,""), {capture:true});
  }
  document.addEventListener("kulinna:workspace-changed", () => {if (aa.hidden) toolkitWriterClearInlinePreview();});
  document.addEventListener("kulinna:documents", () => {
    if (toolkitWriterInlinePreview && De?.editor.view !== toolkitWriterInlinePreview.view) toolkitWriterClearInlinePreview();
  });
}
