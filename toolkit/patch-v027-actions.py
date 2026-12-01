"""Use existing commands and media selection workflows in the editor entry points."""

STYLES = """
.invoice-company {
  display: grid;
  gap: var(--studio-space-2, 8px);
  margin-block-end: 10px;
}
.invoice-company-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.invoice-company-header h2 { margin: 0; }
.invoice-company :is(.invoice-company-edit, .invoice-company-add) {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  justify-self: start;
}
.invoice-company-edit { padding-inline: 8px; }
.invoice-company-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  gap: 8px 14px;
  margin: 0;
}
.invoice-company-fields > div { min-width: 0; }
.invoice-company-fields dt {
  color: var(--studio-muted);
  font-size: .73rem;
  font-weight: 600;
  margin: 0 0 3px 1px;
}
.invoice-company-fields dd { margin: 0; }
.invoice-company button.invoice-company-value {
  display: flex;
  width: 100%;
  min-width: 0;
  justify-content: space-between;
  text-align: start;
  align-items: start;
  gap: 8px;
  padding: 6px 8px;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.invoice-company [aria-hidden=true] svg { width: 15px; height: 15px; }
.invoice-company-value > [aria-hidden=true] { flex: 0 0 auto; color: var(--studio-muted); }
.invoice-copy-buffer {
  position: fixed;
  inset: auto auto 0 -500px;
  opacity: 0;
  pointer-events: none;
}
.invoice-document-open .invoice-document-metadata {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px 12px;
  color: var(--studio-muted);
  text-align: end;
  font-size: .76rem;
}
.invoice-document-metadata > :last-child { font-variant-numeric: tabular-nums; }
.toolkit-start-shortcuts {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 4px;
}
.toolkit-start-shortcuts button {
  min-inline-size: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.toolkit-start-shortcuts svg { display: block; width: 16px; height: 16px; }
#slides-quick-color-field .toolkit-color-letter {
  font: 700 14px/1 Inter, sans-serif;
  color: var(--studio-ink);
  pointer-events: none;
}
:is(.writer-image-object, #slides-stage .slide-object, #data-media-layer [data-media-cell],
    #design-artboard [data-layer], #motion-canvas, #pdf-viewer .pdf-mark) { touch-action: manipulation; }
"""

SCRIPT = r"""
function toolkitStartActionSetup() {
  const commands = {
    "writer-home": [
      ['#writer-file [data-cmd="save"]', "save", "Dokument speichern"],
      ['#writer-insert [data-cmd="media"]', "images", "Medien einfügen"],
      ['#writer-insert [data-cmd="table"]', "table-2", "Tabelle einfügen"],
    ],
    "slides-ribbon-start": [
      ["#slides-save", "save", "Präsentation speichern"],
      ["#slides-media", "images", "Medien einfügen"],
      ["#slides-show-beginning", "projector", "Präsentation von Beginn an starten"],
    ],
    "data-start": [
      ["#data-save", "save", "Tabelle speichern"],
      ["#data-media-pick", "images", "Medien einfügen"],
      ["#data-chart-create", "chart-column", "Diagramm aus Auswahl erstellen"],
    ],
    "design-start": [["#design-save", "save", "Entwurf speichern"]],
    "motion-tools-start": [
      ["#motion-new", "file-plus", "Neue Animation"],
      ["#motion-save", "save", "Animation speichern"],
      ["#motion-media", "images", "Medien einfügen"],
      ["#motion-placeholder", "frame", "Bildrahmen einfügen"],
      ["#motion-add-key", "diamond-plus", "Keyframe setzen"],
    ],
    "pdf-start-tools": [
      ["#pdf-new", "file-plus", "Neues PDF"],
      ["#pdf-save", "save", "PDF speichern"],
      ["#pdf-export", "download", "PDF exportieren"],
      ["#pdf-media", "images", "Medien einfügen"],
      ["#pdf-placeholder", "frame", "Bildrahmen einfügen"],
    ],
    "text-tools-home": [
      ["#new-document", "file-plus", "Neues Code-Dokument"],
      ["#save-document", "save", "Code-Dokument speichern"],
    ],
  };
  for (const [panelId, items] of Object.entries(commands)) {
    const panel = document.getElementById(panelId);
    if (!panel) continue;
    const group = Po("div", "", "toolkit-start-shortcuts");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Schnellzugriff");
    for (const [selector, icon, label] of items) {
      const command = document.querySelector(selector);
      if (!command) continue;
      const button = Po("button");
      button.type = "button";
      button.title = label;
      button.setAttribute("aria-label", label);
      button.append(kv(icon));
      if (command.hasAttribute("aria-haspopup")) button.setAttribute("aria-haspopup", command.getAttribute("aria-haspopup"));
      const sync = () => { button.disabled = command.disabled; };
      new MutationObserver(sync).observe(command, {attributes: true, attributeFilter: ["disabled"]});
      sync();
      button.addEventListener("click", () => command.click());
      group.append(button);
    }
    panel.prepend(group);
  }
}

function toolkitIsImageFrame(item) {
  return !!(item?.placeholder || item?.frameShape) && (item.type ?? item.kind) === "image";
}

async function toolkitFrameMedia(item) {
  if (item.kind !== "icon") return item;
  const src = await $c(item.name, item.color, item.stroke);
  return {...item, src};
}

async function toolkitChooseWriterFrame(session, node) {
  const selected = await xl({initial: "generated", profile: Rd(session.settings), documentColors: PZ(session)});
  if (selected && De === session) return cat(session, node, selected);
}

async function toolkitChooseSlideFrame(object) {
  const presentation = zi;
  const slide = yt();
  const selected = await xl({initial: "generated", profile: ze.standard, documentColors: kD()});
  if (selected && presentation === zi && slide === yt()) return Cqe(object, selected);
}

function toolkitFrameTarget(event, target = event.target) {
  if (!(target instanceof Element) || target.closest("dialog[open]")) return null;
  const writerFrame = target.closest(".writer-image-object");
  if (writerFrame && !target.closest(".writer-image-grip") && De?.editor && !De.editor.isDestroyed) {
    const session = De;
    const {view, state} = session.editor;
    if (view.dom.contains(writerFrame)) {
      let node;
      let position;
      state.doc.descendants((item, pos) => {
        if (item.type.name === "image" && (item.attrs.placeholder || item.attrs.frameShape) && view.nodeDOM(pos) === writerFrame) {
          node = item;
          position = pos;
        }
      });
      if (node) return {scope: session, key: position, choose: () => toolkitChooseWriterFrame(session, node)};
    }
  }
  const slideObject = target.closest("#slides-stage .slide-object[data-id]");
  if (slideObject && ze) {
    const slide = yt();
    const object = slide.objects.find(item => item.id === slideObject.dataset.id);
    if (toolkitIsImageFrame(object) && !object.locked) {
      return {scope: slide, key: object.id, choose: () => toolkitChooseSlideFrame(object)};
    }
  }
  const cell = target.closest("#data-media-layer [data-media-cell]");
  if (cell && ve && !target.closest(".data-layout-resize")) {
    const key = Number(cell.dataset.mediaCell);
    if (toolkitIsImageFrame(ve.media.get(key))) return {
      scope: ve, key, choose: () => Bk(state => xl({initial: "generated", profile: state.standard}),
        {row: Math.floor(key / 80), column: key % 80}),
    };
  }
  const designObject = target.closest("#design-artboard [data-layer]");
  if (designObject && Re) {
    const layer = Re.document.layers.find(item => item.id === designObject.dataset.layer);
    if (toolkitIsImageFrame(layer) && !layer.locked) {
      return {scope: Re, key: layer.id, choose: () => eke("generated", layer.id)};
    }
  }
  if (target.closest("#motion-canvas") && Ue) {
    const layer = QT(qt(), Ue.time, wA(event));
    if (toolkitIsImageFrame(layer) && !layer.locked) {
      return {scope: Ue, key: layer.id, choose: () => wke("generated", layer.id)};
    }
  }
  const markNode = target.closest("#pdf-viewer .pdf-mark[data-mark-id]");
  if (markNode && Be) {
    const page = Di();
    const mark = page?.marks.find(item => item.id === markNode.dataset.markId);
    if (mark?.kind === "image" && (mark.placeholder || mark.framed)) {
      return {scope: page, key: mark.id, choose: () => Wk(() => xY("generated", false), mark)};
    }
  }
  return null;
}

function toolkitFrameSelectionSetup() {
  let firstTap;
  let pointerStart;
  let lastPointerOpen = -Infinity;
  const sameFrame = (left, right) => left && right && left.scope === right.scope && left.key === right.key;
  const distance = (point, event) => Math.hypot(event.clientX - point.x, event.clientY - point.y);
  const position = event => ({x: event.clientX, y: event.clientY, time: performance.now()});
  function choose(frame) {
    if (document.querySelector("dialog[open]")) return;
    Promise.resolve().then(frame.choose).catch(error => {
      const feedback = document.querySelector("#toolkit-feedback");
      if (feedback) feedback.textContent = error.message || "Die Medienbibliothek konnte nicht geöffnet werden.";
    });
  }
  document.addEventListener("dblclick", event => {
    if (performance.now() - lastPointerOpen < 450 || event.button) return;
    const frame = toolkitFrameTarget(event);
    if (!frame) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    choose(frame);
  }, true);
  document.addEventListener("pointerdown", event => {
    // Design rerenders its SVG selection during each click. Track that gesture by layer ID.
    const designCanvas = event.target instanceof Element && event.target.closest("#design-artboard");
    const track = event.isPrimary && event.button === 0 && !event.altKey && !event.shiftKey &&
      !event.ctrlKey && !event.metaKey && (event.pointerType === "touch" || designCanvas);
    const frame = track ? toolkitFrameTarget(event) : null;
    pointerStart = frame ? {...position(event), id: event.pointerId, frame} : null;
    if (!pointerStart) firstTap = null;
  }, true);
  document.addEventListener("pointercancel", () => { firstTap = pointerStart = null; }, true);
  document.addEventListener("pointerup", event => {
    if (pointerStart?.id !== event.pointerId) return;
    const start = pointerStart;
    pointerStart = null;
    const now = position(event);
    if (distance(start, event) > 12 || now.time - start.time > 330) {
      firstTap = null;
      return;
    }
    const frame = toolkitFrameTarget(event, document.elementFromPoint(event.clientX, event.clientY));
    if (!sameFrame(start.frame, frame)) {
      firstTap = null;
      return;
    }
    if (firstTap && sameFrame(firstTap.frame, frame) && now.time - firstTap.time < 400 && distance(firstTap, event) < 24) {
      firstTap = null;
      lastPointerOpen = now.time;
      setTimeout(() => choose(frame), 0);
    } else {
      firstTap = {...now, frame};
    }
  }, true);
}
"""


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single v0.27 editor action anchor: {old[:120]}")
    return source.replace(old, new, 1)


def start_tab(header, prefix, original, original_panel, start_panel, panel_class):
    old = (
        f'<button id="{prefix}-tab-{original}" type="button" role="tab" aria-selected="true" '
        f'aria-controls="{original_panel}">'
    )
    tab = (
        f'<button id="{prefix}-tab-start" type="button" role="tab" aria-selected="true" '
        f'aria-controls="{start_panel}">Start</button>\n    '
        + old.replace('aria-selected="true"', 'aria-selected="false" tabindex="-1"')
    )
    header = replace(header, old, tab)
    panel = f'role="tabpanel" aria-labelledby="{prefix}-tab-{original}">'
    header = replace(header, panel, panel[:-1] + " hidden>")
    original_tab = f'role="tabpanel" aria-labelledby="{prefix}-tab-{original}" hidden>'
    panel_start = header.rfind("<div", 0, header.index(original_tab))
    markup = (
        f'<div id="{start_panel}" class="{panel_class}" role="tabpanel" '
        f'aria-labelledby="{prefix}-tab-start"></div>\n    '
    )
    return header[:panel_start] + markup + header[panel_start:]


def apply(header, bundle):
    header = header.replace("</style>", STYLES + "</style>", 1)
    header = start_tab(header, "motion", "insert", "motion-tools-insert", "motion-tools-start",
                       "suite-toolbar app-ribbon-actions motion-toolbar")
    header = start_tab(header, "pdf", "file", "pdf-file-tools", "pdf-start-tools",
                       "suite-toolbar app-ribbon-actions")
    header = replace(header, 'id="slides-quick-color-field" data-icon="baseline" title="Schriftfarbe">',
                     'id="slides-quick-color-field" title="Schriftfarbe"><span class="toolkit-color-letter" aria-hidden="true">A</span>')
    bundle = replace(bundle, "var va=t=>document.getElementById(t),yct=",
                     SCRIPT + "\nvar va=t=>document.getElementById(t),yct=")
    bundle = replace(bundle, "p7e();})();", "p7e();toolkitStartActionSetup();toolkitFrameSelectionSetup();})();")
    edits = (
        ('toolkitRememberBlank("motion",t.id),Ye("tab-insert").click()',
         'toolkitRememberBlank("motion",t.id),Ye("tab-start").click()'),
        ('e?Pe("pdf-tab-view").click():t||Pe("pdf-tab-file").click()',
         'e?Pe("pdf-tab-view").click():t||Pe("pdf-tab-start").click()'),
        ('async function cat(t,e,n){try{let r=await pl(n)',
         'async function cat(t,e,n){try{let r=await (n.kind?toolkitFrameMedia(n):pl(n))'),
        ('let l=i.state.tr.setNodeMarkup(o,void 0,a);s&&l.insert(o+e.nodeSize,',
         'let l=i.state.tr.setNodeMarkup(o,void 0,a);'
         'e.attrs.objectId&&i.state.doc.descendants((node,pos)=>{'
         'if(node.attrs.captionFor===e.attrs.objectId&&node.attrs.generatedCaption&&node.textContent===node.attrs.generatedCaption)'
         'l.delete(l.mapping.map(pos),l.mapping.map(pos+node.nodeSize))});'
         's&&l.insert(l.mapping.map(o+e.nodeSize),'),
        ('i.state.selection.node===e&&l.setSelection(Nt.create(l.doc,o)),i.view.dispatch(l),uo("Bildplatzhalter',
         'i.state.selection.node===e&&l.setSelection(Nt.create(l.doc,l.mapping.map(o))),i.view.dispatch(l),uo("Bildplatzhalter'),
        ('n?.attrs.placeholder&&(tA.multiple=!1,SZ={session:De,frame:n},tA.click());break',
         'n?.attrs.placeholder&&toolkitChooseWriterFrame(De,n).catch(error=>uo(error.message,De));break'),
        ('function Cqe(t,e){try{let n=await pl(e);if(!yt().objects.includes(t)||!t.placeholder)return;en(()=>{Object.assign',
         'function Cqe(t,e){try{let n=await (e.kind?toolkitFrameMedia(e):pl(e));'
         'if(!yt().objects.includes(t)||!toolkitIsImageFrame(t)||t.locked)return;en(()=>{'
         'let slide=yt();slide.objects=slide.objects.filter(item=>item.captionFor!==t.id||!item.generatedCaption||item.text!==item.generatedCaption);Object.assign'),
        ('r?.placeholder&&(bV=r,je("slides-image-file").multiple=!1,je("slides-image-file").click())',
         'r?.placeholder&&toolkitChooseSlideFrame(r).catch(error=>Yr(error.message))'),
        ('p?.placeholder&&{frameShape:p.frameShape||"rectangle"',
         'toolkitIsImageFrame(p)&&{frameShape:p.frameShape||"rectangle"'),
        ('m.ratio=p?.placeholder?p.ratio:', 'm.ratio=toolkitIsImageFrame(p)?p.ratio:'),
        ('if(n&&(!s?.placeholder||s.locked))return;', 'if(n&&(!toolkitIsImageFrame(s)||s.locked))return;'),
        ('if(n&&(!l?.placeholder||l.locked))return;', 'if(n&&(!toolkitIsImageFrame(l)||l.locked))return;'),
        ('o.layers.map(s=>s===e?t:s):[...o.layers,t]',
         'o.layers.filter(layer=>layer.captionFor!==e.id||!layer.generatedCaption||layer.text!==layer.generatedCaption).map(s=>s===e?t:s):[...o.layers,t]'),
        ('if(c&&!f?.placeholder)return null;', 'if(c&&(!toolkitIsImageFrame(f)||f.locked))return null;'),
        ('let x=d??h.layers;if(f?Object.assign(f,{...b,name:t,credit:i,placeholder:!1,imageFit:"cover"})',
         'let x=d??h.layers;if(f)for(let index=x.length-1;index>=0;index--){let item=x[index];'
         'if(item.captionFor===f.id&&item.generatedCaption&&item.text===item.generatedCaption)x.splice(index,1)}'
         'if(f?Object.assign(f,{...b,name:t,credit:i,placeholder:!1,imageFit:"cover"})'),
        ('e?i.marks.splice(i.marks.indexOf(e),1,...l):i.marks.push(...l),r.marked=c.id',
         'e?(i.marks=i.marks.filter(mark=>mark.imageId!==e.id||!mark.automatic||mark.text!==mark.generatedCaption),'
         'i.marks.splice(i.marks.indexOf(e),1,...l)):i.marks.push(...l),r.marked=c.id'),
    )
    for old, new in edits:
        bundle = replace(bundle, old, new)
    return header, bundle
