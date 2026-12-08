const toolkitClipboardCopyMime = "application/x-kulinna-copy-id";
const toolkitClipboardCopyKey = "clipboardCopyId";
const toolkitClipboardTextLimit = 1024 * 1024;
const toolkitClipboardCopyLifetime = 20 * 60 * 1000;
const toolkitClipboardPending = new Map();
const toolkitClipboardAdapterPastes = new WeakSet();
const toolkitClipboardPlainPastes = new WeakMap();
const toolkitClipboardPacketIds = new WeakMap();
let toolkitClipboardRecent;
let toolkitClipboardChannel;
let toolkitClipboardPlainKey;

function toolkitClipboardValidId(value) {
  return typeof value === "string" && /^[\da-f-]{36}$/iu.test(value);
}

function toolkitClipboardSlideTarget(field) {
  const slide = yt();
  if (!slide) return null;
  const notes = field.id === "slides-notes";
  const objectId = notes ? null : field.closest("#slides-stage .slide-object[data-id]")?.dataset.id;
  const cell = field.closest("[data-table-cell]");
  if (!notes && !objectId) return null;
  return {kind: "slide-text", slideId: slide.id, objectId, notes,
    row: cell ? Number(cell.dataset.row) : null, column: cell ? Number(cell.dataset.column) : null};
}

function toolkitClipboardTextSnapshot(area, target, allowEditorFocus = false) {
  if (!["writer", "text", "slides"].includes(area)) return null;
  const scope = toolkitCommentScope(area, target);
  if (!scope) return null;
  const codeView = area === "text" && (allowEditorFocus || zn.contentDOM.contains(target));
  const writerView = area === "writer" && target?.id !== "writer-tex-source" && De?.editor?.view;
  let from;
  let to;
  let read;
  let anchor = {kind: "text"};
  if (codeView && zn.state.selection.ranges.length === 1) {
    ({from, to} = zn.state.selection.main);
    read = () => nt?.id === scope.id && zn.state.doc.length <= toolkitClipboardTextLimit ? zn.state.doc.toString() : null;
  } else if (writerView && (allowEditorFocus || writerView.dom.contains(target))) {
    const {state: {selection, doc}} = writerView;
    if (doc.content.size > toolkitClipboardTextLimit || !(selection instanceof jt) || selection.ranges.length !== 1) return null;
    to = toolkitCommentWriterText(doc, selection.to).length;
    from = to - doc.textBetween(selection.from, selection.to, "\n", "\ufffc").length;
    read = () => !writerView.isDestroyed && De?.editor?.view === writerView &&
      writerView.state.doc.content.size <= toolkitClipboardTextLimit ? toolkitCommentWriterText(writerView.state.doc) : null;
  } else if (target instanceof HTMLTextAreaElement) {
    if (area === "writer" && target.id === "writer-tex-source") anchor = {kind: "latex"};
    else if (area === "slides" && target.matches(toolkitPresentTextSelector)) anchor = toolkitClipboardSlideTarget(target);
    else return null;
    if (!anchor) return null;
    const field = target;
    from = field.selectionStart;
    to = field.selectionEnd;
    read = () => field.isConnected && field.value.length <= toolkitClipboardTextLimit ? field.value : null;
  } else return null;
  const text = read();
  if (typeof text !== "string" || from < 0 || from > to || to > text.length) return null;
  return {scope, from, to, text, anchor, current() {
    return toolkitCommentScope(area, target)?.key === scope.key ? read() : null;
  }};
}

function toolkitClipboardSameAnchor(first, second) {
  return first?.kind === second.kind && (second.kind !== "slide-text" ||
    ["slideId", "objectId", "notes", "row", "column"].every(key => first[key] === second[key]));
}

function toolkitClipboardSelectedNotes(snapshot, comments) {
  const {text, from, to, anchor} = snapshot;
  const notes = [];
  for (const comment of Array.isArray(comments) ? comments : []) {
    if (!toolkitClipboardSameAnchor(comment?.anchor, anchor) || typeof comment.anchor.quote !== "string" || typeof comment.text !== "string" ||
      !comment.text.trim() || comment.text.length > 6000) continue;
    const offset = toolkitCommentMatchText(text, comment.anchor);
    const end = offset + comment.anchor.quote.length;
    if (offset >= from && end <= to) {
      notes.push({from: offset - from, to: end - from, text: comment.text, color: comment.color, resolved: !!comment.resolved});
      if (notes.length === 100) break;
    }
  }
  return notes.length ? {text: text.slice(from, to), notes} : null;
}

function toolkitClipboardRecordCopy(snapshot) {
  toolkitClipboardRecent = undefined;
  if (!snapshot || snapshot.from === snapshot.to || !snapshot.text.slice(snapshot.from, snapshot.to).trim()) return null;
  const id = globalThis.crypto?.randomUUID?.();
  if (!id) return null;
  const expires = Date.now() + toolkitClipboardCopyLifetime;
  const contents = Br("decks", snapshot.scope.key).then(comments => toolkitClipboardSelectedNotes(snapshot, comments)).catch(() => null);
  toolkitClipboardRecent = {id, expires, contents};
  return id;
}

function toolkitClipboardLiveCopy(id) {
  return toolkitClipboardRecent?.id === id && Date.now() < toolkitClipboardRecent.expires ? toolkitClipboardRecent.contents : null;
}

function toolkitClipboardReceive(event) {
  const {kind, id, request, contents} = event.data ?? {};
  if (!toolkitClipboardValidId(id) || !toolkitClipboardValidId(request)) return;
  if (kind === "request") {
    const local = toolkitClipboardLiveCopy(id);
    if (local) void local.then(data => {
      if (data && toolkitClipboardLiveCopy(id) === local) toolkitClipboardChannel.postMessage({kind: "reply", id, request, contents: data});
    });
  } else if (kind === "reply") {
    const pending = toolkitClipboardPending.get(request);
    if (pending?.id === id) pending.finish(contents);
  }
}

function toolkitClipboardRead(id) {
  if (!toolkitClipboardValidId(id)) return null;
  const local = toolkitClipboardLiveCopy(id);
  if (local || !toolkitClipboardChannel) return local;
  return new Promise(resolve => {
    const request = crypto.randomUUID();
    const timer = setTimeout(() => finish(null), 420);
    function finish(notes) {
      clearTimeout(timer);
      toolkitClipboardPending.delete(request);
      resolve(notes);
    }
    toolkitClipboardPending.set(request, {id, finish});
    toolkitClipboardChannel.postMessage({kind: "request", id, request});
  });
}

function toolkitClipboardPasteMap(before, from, to, after, pasted) {
  const suffix = before.slice(to);
  if (after.length < from + suffix.length || !after.startsWith(before.slice(0, from)) || !after.endsWith(suffix)) return null;
  const insertion = after.slice(from, after.length - suffix.length);
  const position = insertion.indexOf(pasted);
  if (position < 0 || insertion.lastIndexOf(pasted) !== position ||
    (insertion.slice(0, position) + insertion.slice(position + pasted.length)).trim()) return null;
  return from + position;
}

async function toolkitClipboardRestoreNotes(snapshot, id) {
  if (!snapshot || !toolkitClipboardValidId(id)) return;
  const after = snapshot.current();
  if (after === null || after === snapshot.text) return;
  const payload = await toolkitClipboardRead(id);
  if (!payload || typeof payload.text !== "string" || !payload.text.trim() || payload.text.length > toolkitClipboardTextLimit ||
      !Array.isArray(payload.notes) || snapshot.current() !== after) return;
  const start = toolkitClipboardPasteMap(snapshot.text, snapshot.from, snapshot.to, after, payload.text);
  if (start === null) return;
  const now = new Date().toISOString();
  const copies = [];
  for (const note of payload.notes.slice(0, 100)) {
    if (!Number.isInteger(note?.from) || !Number.isInteger(note.to) || note.from < 0 || note.to > payload.text.length ||
      typeof note.text !== "string" || !note.text.trim() || note.text.length > 6000) continue;
    const bounds = toolkitCommentTextTarget(after, start + note.from, start + note.to, snapshot.anchor.kind);
    if (!bounds) continue;
    const anchor = {...bounds, ...snapshot.anchor};
    if (anchor.kind === "slide-text") anchor.label = `Folie ${Jr + 1} · ${anchor.label}`;
    copies.push({id: $e(), text: note.text, color: toolkitCommentColorChoice(note.color), anchor, created: now,
      modified: now, resolved: note.resolved === true, fromClipboard: true});
  }
  if (!copies.length) return;
  await toolkitCommentUpdate(snapshot.scope, comments => snapshot.current() === after ? [...comments, ...copies] : comments);
}

function toolkitClipboardReportNotes(snapshot, id) {
  void toolkitClipboardRestoreNotes(snapshot, id).catch(() => ME("Der Text wurde eingefügt. Die Kommentare konnten nicht übernommen werden."));
}

function toolkitClipboardUntagPacket(packet) {
  if (!Object.hasOwn(packet, toolkitClipboardCopyKey)) return packet;
  const copy = {...packet};
  delete copy[toolkitClipboardCopyKey];
  return copy;
}

function toolkitClipboardRichPayload(data, packet, event, forced = false) {
  const copy = toolkitClipboardUntagPacket(packet);
  toolkitClipboardPacketIds.delete(packet);
  if (!event?.isTrusted) return copy;
  const id = toolkitClipboardRecordCopy(toolkitClipboardTextSnapshot(packet.area, event.target, forced));
  if (!id) return copy;
  toolkitClipboardPacketIds.set(packet, id);
  data.setData(toolkitClipboardCopyMime, id);
  return {...copy, [toolkitClipboardCopyKey]: id};
}

function toolkitClipboardStoredPacket(packet) {
  const id = toolkitClipboardPacketIds.get(packet);
  const copy = toolkitClipboardUntagPacket(packet);
  return id ? {...copy, [toolkitClipboardCopyKey]: id} : copy;
}

function toolkitClipboardPasteKey(event) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "v") return;
  toolkitClipboardPlainKey = event.shiftKey && !event.defaultPrevented && !event.isComposing ? {target: event.target, time: performance.now()} : undefined;
}

function toolkitClipboardUsePlain(event) {
  if (toolkitClipboardPlainPastes.has(event)) return true;
  const pressed = toolkitClipboardPlainKey;
  toolkitClipboardPlainKey = undefined;
  if (!pressed || performance.now() - pressed.time >= 1000) return false;
  const {target} = pressed;
  if (target !== event.target && target !== document.activeElement &&
      !(target instanceof Element && event.target instanceof Node && target.contains(event.target))) return false;
  toolkitClipboardPlainPastes.set(event, target);
  return true;
}

function toolkitClipboardCopyNative(event) {
  if (!event.isTrusted || !event.clipboardData || event.defaultPrevented || !(event.target instanceof HTMLTextAreaElement)) return;
  const area = bre();
  if (area !== "slides" && event.target.id !== "writer-tex-source") return;
  const capture = toolkitClipboardTextSnapshot(area, event.target);
  const id = toolkitClipboardRecordCopy(capture);
  if (!id) return;
  event.clipboardData.setData("text/plain", capture.text.slice(capture.from, capture.to));
  event.clipboardData.setData(toolkitClipboardCopyMime, id);
  event.preventDefault();
}

function toolkitClipboardHandlePaste(event) {
  const data = event.clipboardData;
  const area = bre();
  if (!data || event.defaultPrevented) return;
  const plain = toolkitClipboardUsePlain(event);
  const id = data.getData(toolkitClipboardCopyMime);
  const adapter = EE.get(area);
  if (!plain && data.types.includes(A7e) && adapter && (!T7e(event) || adapter.editable?.(event)) &&
      !document.querySelector("dialog:modal")) return;
  const target = toolkitClipboardPlainPastes.get(event) ?? event.target;
  const snapshot = event.isTrusted && toolkitClipboardValidId(id) ? toolkitClipboardTextSnapshot(area, target) : null;
  const writer = plain && area === "writer" && De?.editor?.view;
  if (writer?.editable && writer.dom.contains(target)) {
    const text = data.getData("text/plain");
    event.preventDefault();
    event.stopImmediatePropagation();
    if (text) toolkitClipboardWriterPlain(writer, text);
    toolkitClipboardReportNotes(snapshot, id);
  } else if (snapshot) setTimeout(() => {
    if (!toolkitClipboardAdapterPastes.has(event)) toolkitClipboardReportNotes(snapshot, id);
  }, 0);
}

function toolkitClipboardWriterPlain(view, text) {
  const {schema, selection, storedMarks} = view.state;
  const tr = jo(view.state.tr);
  const clean = text.replace(/\r\n?/gu, "\n");
  if (selection.$from.parent.type.spec.code) tr.insertText(clean);
  else {
    const marks = storedMarks ?? selection.$from.marks();
    const paragraphs = clean.split("\n").map(line => schema.nodes.paragraph.create(null, line ? schema.text(line, marks) : null));
    tr.replaceSelection(kt.maxOpen(We.fromArray(paragraphs)));
  }
  view.dispatch(tr.scrollIntoView());
}

function toolkitClipboardInstall() {
  if (typeof BroadcastChannel === "function") try {
    toolkitClipboardChannel = new BroadcastChannel("kulinna.clipboard-notes.v1" + toolkitDocumentUiScope());
    toolkitClipboardChannel.addEventListener("message", toolkitClipboardReceive);
  } catch {}
  window.addEventListener("keydown", toolkitClipboardPasteKey, true);
  window.addEventListener("copy", toolkitClipboardCopyNative, true);
  window.addEventListener("paste", toolkitClipboardHandlePaste, true);
}

queueMicrotask(toolkitClipboardInstall);
