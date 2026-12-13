let toolkitPresentIsolation;
const toolkitPresentGeometryProperties = new Set(["x", "y", "w", "h", "rotation"]);

function toolkitPresentLinkedObjects(selected, includeGroups = true) {
  const objects = yt().objects;
  const byId = new Map(objects.map(object => [object.id, object]));
  const captions = new Map();
  const groups = new Map();
  for (const object of objects) {
    if (object.captionFor) {
      if (!captions.has(object.captionFor)) captions.set(object.captionFor, []);
      captions.get(object.captionFor).push(object);
    }
    if (includeGroups && object.group) {
      if (!groups.has(object.group)) groups.set(object.group, []);
      groups.get(object.group).push(object);
    }
  }
  const pending = [...selected];
  const members = new Set(pending);
  const seenGroups = new Set();
  const add = item => {
    if (item && !members.has(item)) { members.add(item); pending.push(item); }
  };
  for (const item of pending) {
    add(byId.get(item.captionFor));
    captions.get(item.id)?.forEach(add);
    if (includeGroups && item.group && !seenGroups.has(item.group)) {
      seenGroups.add(item.group);
      groups.get(item.group)?.forEach(add);
    }
  }
  return objects.filter(item => members.has(item));
}

function toolkitPresentIsolatedMember() {
  const selected = $a();
  if (!toolkitPresentIsolation || !selected || toolkitPresentIsolation.documentId !== zi ||
    toolkitPresentIsolation.slideId !== yt().id || toolkitPresentIsolation.objectId !== selected.id) {
    toolkitPresentIsolation = undefined;
    return null;
  }
  return selected;
}

function toolkitPresentSelectObjects() {
  const objects = yt().objects;
  const selected = objects.filter(item => item.id === La || na.has(item.id));
  if (!selected.length) return selected;
  const isolated = toolkitPresentIsolatedMember();
  if (isolated) return [isolated];
  return toolkitPresentLinkedObjects(selected);
}

function toolkitPresentTransformableObjects() {
  const selected = Ho();
  return selected.some(item => item.locked) ? [] : selected;
}

function toolkitPresentIsolateMember(item) {
  if (toolkitPresentIsolatedMember() === item || !item || toolkitPresentLinkedObjects([item]).length < 2) return false;
  toolkitPresentIsolation = {documentId:zi, slideId:yt().id, objectId:item.id};
  na.clear();
  La = item.id;
  $O(item.id);
  return true;
}

function toolkitPresentExitIsolation() {
  const selected = toolkitPresentIsolatedMember();
  if (!selected) return false;
  toolkitPresentIsolation = undefined;
  $O(selected.id);
  return true;
}

function toolkitPresentGroupFrame(selection) {
  return ToolkitRender83.present().paint(selection,Xt,toolkitPresentIsolatedMember,toolkitPresentLinkedObjects,Po,Gg,MO,Efe,mr);
}

function toolkitPresentGroupAngle(angle) {
  return fw(((angle + 180) % 360 + 360) % 360 - 180);
}

function toolkitPresentRotateMember(item, box, angle) {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const x = item.x + item.w / 2 - cx;
  const y = item.y + item.h / 2 - cy;
  const radians = angle * Math.PI / 180;
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  return {x:fw(cx + x * cos - y * sin - item.w / 2), y:fw(cy + x * sin + y * cos - item.h / 2),
    rotation:toolkitPresentGroupAngle(item.rotation + angle)};
}

function toolkitPresentTransformInspector(item, update, property) {
  if (!toolkitPresentGeometryProperties.has(property)) { Object.assign(item, update); return; }
  const selection = toolkitPresentTransformableObjects();
  if (!selection.length) return;
  if (selection.length === 1) { Object.assign(item, update); return; }
  const box = MO(selection.map(Efe));
  const delta = update[property] - item[property];
  if (property === "rotation") {
    const active = Efe(item);
    // The inspector displays the active object's coordinates and angle. Keep its center fixed.
    for (const member of selection) Object.assign(member, toolkitPresentRotateMember(member, active, delta));
  } else if (property === "x" || property === "y") {
    for (const member of selection) member[property] = fw(member[property] + delta);
  } else {
    const bounds = {...box};
    if (property === "w") bounds.width *= update.w / item.w;
    else bounds.height *= update.h / item.h;
    for (const member of selection) {
      const shape = EO(Efe(member), box, bounds);
      Object.assign(member, {x:shape.x, y:shape.y, w:Math.max(12, shape.width), h:Math.max(12, shape.height)});
    }
  }
}
