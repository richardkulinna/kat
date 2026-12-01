let toolkitDuplicateChain;

function toolkitDuplicateBox(x, y, width, height, angle = 0, scale = 1) {
  return {x: x + width / 2, y: y + height / 2, width, height, angle, scale};
}

function toolkitDuplicateAngle(angle) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}

function toolkitDuplicateRatio(live, previous) {
  return live > 0 && previous > 0 ? live / previous : 1;
}

function toolkitDuplicateDelta(previous, live) {
  const angle = toolkitDuplicateAngle(live.angle - previous.angle);
  if (Math.abs(angle) < 1e-7 &&
      ["x", "y", "width", "height", "scale"].every(key => Math.abs(live[key] - previous[key]) < 1e-7)) {
    return null;
  }

  return {
    x: live.x - previous.x,
    y: live.y - previous.y,
    width: toolkitDuplicateRatio(live.width, previous.width),
    height: toolkitDuplicateRatio(live.height, previous.height),
    scale: toolkitDuplicateRatio(live.scale, previous.scale),
    angle,
  };
}

function toolkitDuplicateStep(delta, anchor) {
  if (!delta) return null;
  const from = anchor.angle * Math.PI / 180;
  const to = (anchor.angle + delta.angle) * Math.PI / 180;
  const [cosFrom, sinFrom, cosTo, sinTo] = [Math.cos(from), Math.sin(from), Math.cos(to), Math.sin(to)];

  return {...delta, point(x, y) {
    const dx = x - anchor.x;
    const dy = y - anchor.y;
    const localX = (dx * cosFrom + dy * sinFrom) * delta.width;
    const localY = (-dx * sinFrom + dy * cosFrom) * delta.height;
    return {
      x: anchor.x + delta.x + localX * cosTo - localY * sinTo,
      y: anchor.y + delta.y + localX * sinTo + localY * cosTo,
    };
  }};
}

function toolkitDuplicateGeometry(box, delta) {
  if (!delta) return box;
  return {
    ...delta.point(box.x, box.y),
    width: box.width * delta.width,
    height: box.height * delta.height,
    angle: toolkitDuplicateAngle(box.angle + delta.angle),
    scale: box.scale * delta.scale,
  };
}

function toolkitDuplicatePosition(box) {
  return {x: box.x - box.width / 2, y: box.y - box.height / 2};
}

function toolkitDuplicateSlideSelection() {
  if (!rh || document.getElementById("slides-presentation").open) return null;
  const slide = yt();
  const active = $a();
  if (!active) return null;
  const items = vre(slide.objects, Ho());
  const box = item => toolkitDuplicateBox(item.x, item.y, item.w, item.h, item.rotation);
  return {
    context: zi + "/" + slide.id,
    ids: items.map(item => item.id),
    member: active.id,
    anchor: box(active),
    perform(delta) {
      if (slide.objects.length + items.length > 1000) throw new Error("Für die Kopien gibt es zu wenige freie Objekte auf dieser Folie.");
      const placements = delta && items.map(item => {
        const next = toolkitDuplicateGeometry(box(item), delta);
        return {...toolkitDuplicatePosition(next), w: next.width, h: next.height, rotation: next.angle};
      });
      const copies = WU(items, slide, mr(), placements ?? false);
      const selected = copies[items.indexOf(active)];
      en(() => {
        slide.objects.push(...copies);
        na.clear();
        for (const copy of copies) na.add(copy.id);
        La = selected.id;
      });
      Yr(copies.length === 1 ? "Objekt dupliziert." : "Objekte dupliziert.");
    },
  };
}

function toolkitDuplicateDesignSelection() {
  const selected = q0();
  if (!selected.length) return null;
  const design = Re.document;
  const items = vre(design.layers, selected);
  const box = item => toolkitDuplicateBox(item.x, item.y, item.width, item.height, item.rotation);
  const primary = selected.findLast(layer => !layer.captionFor) ?? selected.at(-1);
  return {
    context: Re.id + "/" + design.artboardId,
    ids: items.map(item => item.id),
    member: primary.id,
    anchor: box(primary),
    perform(delta) {
      const placements = items.map(layer => {
        if (!delta) return {layer, values: {x: layer.x, y: layer.y}};
        const next = toolkitDuplicateGeometry(box(layer), delta);
        return {layer, values: {...toolkitDuplicatePosition(next), width: next.width, height: next.height, rotation: next.angle}};
      });
      oY(placements);
    },
  };
}

function toolkitDuplicateMotionSelection() {
  if (!Ue) return null;
  const items = Bf();
  const active = sa();
  if (!active || !items.length) return null;
  const time = Ue.time;
  const pose = Za(active, time);
  return {
    context: Ue.id + "/" + time,
    ids: items.map(item => item.id),
    member: active.id,
    anchor: toolkitDuplicateBox(pose.x - active.w * pose.scale / 200, pose.y - active.h * pose.scale / 200,
      active.w * pose.scale / 100, active.h * pose.scale / 100, pose.angle, pose.scale),
    perform(delta) {
      if (qt().layers.length + items.length > wp) throw new Error("Für die Kopien reichen die freien Ebenen nicht aus.");
      const transform = current => {
        if (!delta) return current;
        return L2({...current, ...delta.point(current.x, current.y),
          angle: current.angle + delta.angle, scale: current.scale * delta.scale});
      };
      const copies = _U(items.map(item => {
        const copy = structuredClone(item);
        copy.id = $e();
        copy.name = item.name.slice(0, 72) + " – Kopie";
        if (delta) {
          copy.w *= delta.width / delta.scale;
          copy.h *= delta.height / delta.scale;
        }
        copy.transform = transform(copy.transform);
        copy.keyframes = copy.keyframes.map(key => ({...key, id: $e(), value: transform(key.value)}));
        return copy;
      }), items);
      const primary = copies[items.indexOf(active)];
      Mo(project => {
        project.layers.push(...copies);
        Ue.selectedId = primary.id;
        Ue.extraSelected = copies.filter(copy => copy !== primary).map(copy => copy.id);
      });
      ni(copies.length === 1 ? "Ebene dupliziert." : "Ebenen dupliziert.");
    },
  };
}

function toolkitDuplicatePdfSelection() {
  const page = Be && Di();
  const selected = page && Hu();
  if (!selected) return null;
  const active = (selected.imageId && page.marks.find(mark => mark.id === selected.imageId)) || selected;
  const items = vre(page.marks, [active]);
  const {width, height} = Be.dimensions[page.source] ? pf(Be.dimensions[page.source]) : {width: 595, height: 842};
  const box = mark => toolkitDuplicateBox(mark.x * width, mark.y * height,
    (mark.width ?? 0) * width, (mark.height ?? 0) * height, mark.rotation ?? 0, mark.fontSize ?? ipe(width));
  return {
    context: Be.id + "/" + Be.page + "/" + page.source,
    ids: items.map(item => item.id),
    member: active.id,
    anchor: box(active),
    perform(delta) {
      if (page.marks.length + items.length > 10000) throw new Error("Für die Kopien gibt es zu wenige freie Anmerkungen auf dieser Seite.");
      const copies = items.map((item, index) => {
        const copy = {...structuredClone(item), id: $e()};
        if (delta) {
          const next = toolkitDuplicateGeometry(box(item), delta);
          const origin = toolkitDuplicatePosition(next);
          copy.x = origin.x / width;
          copy.y = origin.y / height;
          if (item.width != null) copy.width = next.width / width;
          if (item.height != null) copy.height = next.height / height;
          if (item.kind === "image") copy.rotation = next.angle;
          if (item.kind === "text") copy.fontSize = next.scale;
        }
        return TD(copy, index);
      });
      _U(copies, items);
      const ids = new Map(items.map((item, index) => [item.id, copies[index].id]));
      for (const copy of copies) if (ids.has(copy.imageId)) copy.imageId = ids.get(copy.imageId);
      ic(() => {
        page.marks.push(...copies);
        Be.marked = ids.get(active.id);
      });
      Bn("Anmerkung dupliziert.");
    },
  };
}

function toolkitDuplicateDataSelection() {
  if (!ve) return null;
  const selected = dv();
  if (!selected) return null;
  const selectedKey = tr(ve.selected.row, ve.selected.column);
  const all = [...ve.media].map(([key, item]) => ({...item, key}));
  const active = all.find(item => item.key === selectedKey);
  const items = active.id ? vre(all, [active]) : [active];
  const zoom = Oh / 100;
  const size = CC();
  const cellWidth = size.width / zoom;
  const cellHeight = size.height / zoom;
  const box = item => {
    const {w, h} = Aw(item);
    const {row, col} = xC(item.key);
    return toolkitDuplicateBox(col * cellWidth + (item.dx || 0), row * cellHeight + (item.dy || 0), w, h, item.rotation || 0);
  };
  return {
    context: ve.id + "/" + Oh,
    ids: items.map(item => item.key),
    member: active.key,
    anchor: box(active),
    perform(delta) {
      const occupied = new Set(ve.media.keys());
      const ids = new Map(items.map(item => [item, $e()]));
      const sourceIds = new Map(items.filter(item => item.id).map(item => [item.id, ids.get(item)]));
      const groups = new Map();
      const patches = items.map(item => {
        const next = toolkitDuplicateGeometry(box(item), delta);
        const origin = toolkitDuplicatePosition(next);
        const {row, col} = kC(ZB(item.key));
        const source = xC(item.key);
        const frozen = ve.frozenTop && source.row === 0;
        let best;
        let distance = Infinity;
        for (let y = row; y < Math.min(row + Mr.rows, 1000); y++) {
          for (let x = col; x < Math.min(col + Mr.columns, 80); x++) {
            if (ve.frozenTop && (y === 0) !== frozen) continue;
            const key = tr(y, x);
            const score = Math.hypot(origin.x - x * cellWidth, origin.y - y * cellHeight);
            if (!occupied.has(key) && score < distance) {
              distance = score;
              best = key;
            }
          }
        }
        if (best === undefined) throw new Error("Auf dieser Druckseite ist kein freier Objektanker verfügbar.");
        occupied.add(best);
        if (item.group && !groups.has(item.group)) groups.set(item.group, $e());
        const {row: y, col: x} = xC(best);
        const canResize = item.kind !== "html" && item.kind !== "icon";
        const captionCell = item.caption && uA(item, source.row, source.col);
        const captionPoint = captionCell && {
          x: captionCell.column * cellWidth,
          y: captionCell.row * cellHeight,
        };
        const caption = captionPoint && (delta?.point(captionPoint.x, captionPoint.y) ?? captionPoint);
        const value = CD({...item, id: ids.get(item), group: groups.get(item.group),
          captionFor: sourceIds.get(item.captionFor) ?? item.captionFor,
          dx: origin.x - x * cellWidth, dy: origin.y - y * cellHeight, rotation: next.angle,
          ...(caption && {captionRow: Math.round(caption.y / cellHeight) - y,
            captionColumn: Math.round(caption.x / cellWidth) - x}),
          size: canResize ? Math.max(next.width, next.height) : item.size * (delta?.width ?? 1),
          ratio: canResize && next.height > 0 ? next.width / next.height : item.ratio});
        if (!value) throw new Error("Dieses Objekt kann nicht dupliziert werden.");
        return {key: best, old: undefined, value};
      });
      const mediaSize = [...ve.media.values(), ...patches.map(patch => patch.value)]
        .reduce((sum, item) => sum + Ow(item), 0);
      if (mediaSize > q3) throw new Error("Die Kopien überschreiten den Medienspeicher des Blatts.");
      Fu(ve, {media: patches});
      const {row, col} = xC(patches[items.indexOf(active)].key);
      L1(row, col, false, false);
      $r(patches.length === 1 ? "Objekt dupliziert." : "Objekte dupliziert.");
    },
  };
}

function toolkitDuplicateWriterSelection() {
  if (!De || De.texBlocked || !De.editor.isEditable) return null;
  const {editor} = De;
  const {state, view} = editor;
  const {node, from, to} = state.selection;
  if (node?.type.name !== "image") return null;
  const source = node.attrs;
  const element = view.nodeDOM(from);
  if (!(element instanceof HTMLElement)) return null;
  const floating = N7(source.wrap);
  const box = toolkitDuplicateBox(floating ? source.imageX : element.offsetLeft,
    floating ? source.imageY : element.offsetTop,
    source.width || element.offsetWidth, source.height || element.offsetHeight, source.rotation);
  return {
    context: De.documentId,
    ids: [source.objectId ?? from],
    member: source.objectId ?? from,
    anchor: box,
    perform(delta) {
      const id = $e();
      const group = source.group ? $e() : source.group;
      const next = toolkitDuplicateGeometry(box, delta);
      const origin = toolkitDuplicatePosition(next);
      const image = node.type.create({...source, objectId: id, group,
        ...(delta && {width: next.width, height: next.height, rotation: next.angle}),
        ...(delta && floating && {imageX: L7(origin.x), imageY: L7(origin.y)})}, node.content, node.marks);
      const captions = [];
      if (source.objectId) state.doc.descendants(item => {
        if (item.attrs.captionFor === source.objectId) {
          captions.push(item.type.create({...item.attrs, objectId: $e(), captionFor: id, group}, item.content, item.marks));
        }
      });
      const $end = state.doc.resolve(to);
      const tr = state.tr.setMeta(R_e, true);
      if (!$end.parent.canReplaceWith($end.index(), $end.index(), image.type)) {
        throw new Error("An dieser Stelle ist kein zweites Bild möglich.");
      }
      tr.insert(to, [image, ...captions]);
      if (tr.doc.nodeAt(to)?.attrs.objectId !== id) throw new Error("An dieser Stelle ist kein zweites Bild möglich.");
      tr.setSelection(Nt.create(tr.doc, to));
      view.dispatch(tr.scrollIntoView());
      uo("Bild dupliziert.");
    },
  };
}

const toolkitDuplicateEditors = {
  slides: [toolkitDuplicateSlideSelection, Yr],
  design: [toolkitDuplicateDesignSelection, qa],
  motion: [toolkitDuplicateMotionSelection, ni],
  pdf: [toolkitDuplicatePdfSelection, Bn],
  data: [toolkitDuplicateDataSelection, $r],
  writer: [toolkitDuplicateWriterSelection, uo],
};

function toolkitPowerDuplicate(area) {
  const adapter = Object.hasOwn(toolkitDuplicateEditors, area) && toolkitDuplicateEditors[area];
  if (!adapter || document.body.dataset.overview) return false;
  const [selection, report] = adapter;
  try {
    const original = selection();
    if (!original) return false;
    const prior = toolkitDuplicateChain;
    const continues = prior?.area === area && prior.context === original.context && prior.member === original.member &&
      prior.ids.length === original.ids.length && original.ids.every(id => prior.ids.includes(id));
    const delta = continues ? toolkitDuplicateDelta(prior.anchor, original.anchor) ?? prior.delta : null;
    original.perform(toolkitDuplicateStep(delta, original.anchor));
    const result = selection();
    toolkitDuplicateChain = result && {
      area, context: result.context, ids: result.ids, member: result.member, anchor: result.anchor, delta,
    };
  } catch (error) {
    report(error.message || "Das Objekt konnte nicht dupliziert werden.");
  }
  return true;
}
