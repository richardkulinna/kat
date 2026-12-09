const toolkitCommentHistoryActions = new Map();
const toolkitCommentHistoryFallback = new Map();
const toolkitCommentHistoryPending = new Map();
// The first editor state is built before this module's runtime setup.
var toolkitCommentCodeEffect;
var toolkitCommentWriterStep;

function toolkitCommentSameContents(left, right) {
  return left.text === right.text && toolkitCommentColorChoice(left.color) === toolkitCommentColorChoice(right.color) &&
    Boolean(left.resolved) === Boolean(right.resolved) && JSON.stringify(left.anchor) === JSON.stringify(right.anchor);
}

function toolkitCommentApplySnapshot(comments, index, id, note) {
  const next = comments.filter(item => item.id !== id);
  if (note) next.splice(Math.min(index, next.length), 0, note);
  return next;
}

function toolkitCommentHistoryPerform(step) {
  const action = toolkitCommentHistoryActions.get(step.toolkitCommentHistory);
  if (!action) return;
  const {scope, commentId} = action;
  const previous = toolkitCommentHistoryPending.get(scope.key) ?? Promise.resolve();
  const next = previous.then(async () => {
    if (!await action.committed) return;
    await toolkitCommentUpdate(scope, comments => {
      const current = comments.find(item => item.id === commentId) ?? null;
      const expected = step.forward ? action.before : action.after;
      if (JSON.stringify(toolkitCommentActiveRecord(current)) !== JSON.stringify(toolkitCommentActiveRecord(expected))) return comments;
      return toolkitCommentApplySnapshot(comments, action.index, commentId,
        toolkitCommentActiveRecord(step.forward ? action.after : action.before));
    });
  }).catch(() => document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Kommentaränderung konnte nicht wiederhergestellt werden."})));
  toolkitCommentHistoryPending.set(scope.key, next);
  void next.finally(() => {
    if (toolkitCommentHistoryPending.get(scope.key) === next) toolkitCommentHistoryPending.delete(scope.key);
  });
}

function toolkitCommentReverseStep(step) {
  return {toolkitCommentHistory: step.toolkitCommentHistory, forward: !step.forward};
}

function toolkitCommentTakeHistoryStep(step, destination, refresh) {
  if (!step?.toolkitCommentHistory) return false;
  destination.push(toolkitCommentReverseStep(step));
  toolkitCommentHistoryPerform(step);
  refresh?.();
  return true;
}

function toolkitCommentCodeHistory() {
  const effect = toolkitCommentCodeEffect ??= or.define();
  return [
    Uwe.of(transaction => transaction.effects.filter(item => item.is(effect)).map(item => effect.of(toolkitCommentReverseStep(item.value)))),
    Dt.updateListener.of(update => {
      for (const transaction of update.transactions) for (const item of transaction.effects) {
        if (item.is(effect) && !item.value.initial) toolkitCommentHistoryPerform(item.value);
      }
    }),
  ];
}

function toolkitCommentWriterHistory() {
  toolkitCommentWriterStep ??= class extends Rs {
    constructor(step) {
      super();
      this.commentStep = step;
    }
    apply(doc) { return Vl.ok(doc); }
    invert() { return new toolkitCommentWriterStep(toolkitCommentReverseStep(this.commentStep)); }
    map() { return this; }
  };
  return ir.create({
    name: "toolkitCommentHistory",
    onTransaction({transaction}) {
      for (const step of transaction.steps) {
        if (step instanceof toolkitCommentWriterStep && !step.commentStep.initial) toolkitCommentHistoryPerform(step.commentStep);
      }
    },
  });
}

function toolkitCommentEngineHistory(scope) {
  switch (scope.area) {
    case "slides": return {undo:d0, redo:h0, limit:45, refresh:MV};
    case "data": return ve && {undo:ve.undo, redo:ve.redo, limit:80, refresh:SC};
    case "design": return Re && {undo:Re.undo, redo:Re.redo, limit:32, refresh:() => ynn(Re.document)};
    case "motion": return Ue && {undo:Ue.history, redo:Ue.future, limit:30, refresh:kA};
    case "pdf": return Be && {undo:Be.past, redo:Be.future, limit:50, refresh:Bs};
    default: return null;
  }
}

function toolkitCommentPassiveHistory(scope, create = false) {
  if (create && !toolkitCommentHistoryFallback.has(scope.key)) {
    if (toolkitCommentHistoryFallback.size >= 120) toolkitCommentHistoryFallback.delete(toolkitCommentHistoryFallback.keys().next().value);
    toolkitCommentHistoryFallback.set(scope.key, {undo:[], redo:[], limit:100});
  }
  return toolkitCommentHistoryFallback.get(scope.key);
}

function toolkitCommentBusinessField(target, scope) {
  if (!(target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement && target.type === "text") ||
      target.readOnly || target.disabled || target.closest(".toolkit-comment-inline,dialog,#toolkit-preferences") ||
      !target.closest("#" + scope.area + "-workspace")) return null;
  return target;
}

function toolkitCommentRecordHistory(action) {
  const {scope} = action;
  const id = $e();
  if (toolkitCommentHistoryActions.size >= 1500) toolkitCommentHistoryActions.delete(toolkitCommentHistoryActions.keys().next().value);
  action.fields = new WeakMap();
  const field = toolkitCommentBusinessField(action.focus, scope);
  if (field) action.fields.set(field, field.value);
  delete action.focus;
  toolkitCommentHistoryActions.set(id, action);
  const initial = {toolkitCommentHistory: id, forward: true, initial: true};
  const active = toolkitCommentScope(scope.area)?.key === scope.key;
  if (active && scope.area === "text" && toolkitCommentCodeEffect) {
    zn.dispatch({effects:toolkitCommentCodeEffect.of(initial), annotations:gKt.of("full")});
    return;
  }
  if (active && scope.area === "writer" && action.anchor?.kind === "text" && De?.editor && toolkitCommentWriterStep) {
    const {view, state} = De.editor;
    view.dispatch(jo(state.tr.step(new toolkitCommentWriterStep(initial))).setMeta("preventUpdate", true));
    return;
  }
  const history = active && toolkitCommentEngineHistory(scope) || toolkitCommentPassiveHistory(scope, true);
  history.undo.push(toolkitCommentReverseStep(initial));
  if (history.undo.length > history.limit) history.undo.shift();
  history.redo.length = 0;
  if (active && scope.area === "slides") D3 = null;
  history.refresh?.();
}

function toolkitInstallCommentHistory() {
  function scopeAt(target) {
    if (target?.closest?.(".toolkit-comment-editing,#toolkit-preferences") || document.querySelector("dialog:modal")) return null;
    return toolkitCommentScope(document.body.dataset.activeWorkspace, target instanceof Element ? target : null);
  }

  function run(event, forward) {
    const scope = scopeAt(event.target);
    if (!scope) return false;
    const field = toolkitCommentBusinessField(event.target, scope);
    const engine = toolkitCommentEngineHistory(scope);
    const direction = forward ? "redo" : "undo";
    const opposite = forward ? "undo" : "redo";

    if (!field && event instanceof KeyboardEvent && event.target instanceof Element) {
      const marker = event.target.closest(".toolkit-comment-inline");
      if (scope.area === "text" && !zn.composing && (marker || zn.contentDOM.contains(event.target))) {
        return (forward ? uB : HG)(zn);
      }
      if (scope.area === "writer" && De?.editor && !De.editor.view.composing && (marker || De.editor.view.dom.contains(event.target)) &&
          !toolkitCommentPassiveHistory(scope)?.[direction].length) {
        return forward ? De.editor.commands.redo() : De.editor.commands.undo();
      }
    }

    // Rich-editor keyboard handlers and object commands already use the native stack.
    if (engine && !field && !event.target.closest?.(".toolkit-comment-inline")) return false;
    if (!field && (scope.area === "text" || scope.area === "writer") && !event.target.closest?.(".toolkit-comment-inline")) return false;
    const history = engine ?? toolkitCommentPassiveHistory(scope);
    const step = history?.[direction].at(-1);
    const action = step && toolkitCommentHistoryActions.get(step.toolkitCommentHistory);
    if (!action) return false;
    const before = field && action.fields.get(field);
    if (field && before !== undefined && before !== field.value) return false;
    history[direction].pop();
    return toolkitCommentTakeHistoryStep(step, history[opposite], history.refresh);
  }

  document.addEventListener("keydown", event => {
    if (!toolkitCommentHistoryActions.size || event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && (key !== "y" || event.shiftKey)) return;
    if (run(event, key === "y" || event.shiftKey)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener("beforeinput", event => {
    if (!toolkitCommentHistoryActions.size || event.defaultPrevented || event.isComposing) return;
    if (event.inputType === "historyUndo" || event.inputType === "historyRedo") {
      if (event.cancelable && run(event, event.inputType === "historyRedo")) event.preventDefault();
      return;
    }
    if (!(event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement && event.target.type === "text")) return;
    const scope = scopeAt(event.target);
    if (!scope) return;
    const field = toolkitCommentBusinessField(event.target, scope);
    if (!field) return;
    for (const history of [toolkitCommentEngineHistory(scope), toolkitCommentPassiveHistory(scope)].filter(Boolean)) {
      const step = history.undo.at(-1);
      const action = step && toolkitCommentHistoryActions.get(step.toolkitCommentHistory);
      if (action && !action.fields.has(field)) action.fields.set(field, field.value);
      if (history.redo.at(-1)?.toolkitCommentHistory) {
        history.redo.length = 0;
        history.refresh?.();
      }
    }
  }, true);
}
