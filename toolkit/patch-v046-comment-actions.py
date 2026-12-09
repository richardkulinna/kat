"""Expose undoable removal where the user is reviewing the annotation."""


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Comment action anchor changed: {old[:120]!r}')
        bundle = bundle.replace(old, new, 1)

    patch('function toolkitCommentMenuItems(items) {', '''let toolkitCommentRemovalAt;

function toolkitCommentRemovalItem(entry, focus, label = "Kommentar löschen") {
  return {label, icon:"trash-2", action:async () => {
    try {
      await toolkitCommentChange(entry.scope, entry.comment, null, {focus});
      toolkitCommentDrafts.delete(entry.id);
      document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Kommentar gelöscht. Strg+Z macht das rückgängig."}));
    } catch {
      document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Kommentar konnte nicht gelöscht werden."}));
    }
  }};
}

function toolkitCommentMenuItems(items) {''')
    patch('const extras = [current.item, current.review].filter',
          'const extras = [current.item, current.review, ...current.removals].filter')
    patch('''    if (area === "pdf") return;
    const selection = toolkitCommentCapture(area, event.target, event);
    if (!selection) return;
    const {scope, anchor} = selection;''', '''    if (area === "pdf" || event.target.closest(".toolkit-comment-inline")) return;
    const selection = toolkitCommentCapture(area, event.target, event);
    const scope = selection?.scope ?? toolkitCommentScope(area, event.target);
    if (!scope) return;
    const removals = toolkitCommentRemovalAt?.(scope, event, selection?.anchor) ?? [];
    if (!selection && !removals.length) return;
    const anchor = selection?.anchor;''')
    patch('''    const current = {used: false, presentSelection, review:toolkitCommentReviewContextItem(scope,event.target), item: {label: "Kommentieren", icon: "message-square-plus", action: open}};''',
          '''    const current = {used:false, presentSelection, removals, review:toolkitCommentReviewContextItem(scope,event.target),
      item:selection && {label:"Kommentieren", icon:"message-square-plus", action:open}};''')
    patch('const presentSelection = selection.nativeSelection ??',
          'const presentSelection = selection?.nativeSelection ??')
    patch('toolkitSpeechSelection(event.target)?.text || anchor.quote;',
          'toolkitSpeechSelection(event.target)?.text || anchor?.quote;')
    patch('items: [copy, current.item, current.review].filter(Boolean), presentSelection',
          'items: [copy, current.item, current.review, ...current.removals].filter(Boolean), presentSelection')
    patch('''        panel.dataset.commentId = entry.comment.id;
        actions.append''', '''        panel.dataset.commentId = entry.comment.id;
        panel.addEventListener("contextmenu", event => {
          if (event.shiftKey || editor || document.querySelector("dialog:modal")) return;
          event.preventDefault();
          event.stopPropagation();
          const trigger = buttons.get(entry.id);
          const rect = panel.getBoundingClientRect();
          sd({x:event.clientX || rect.left,y:event.clientY || rect.bottom,anchor:trigger ?? panel,
            items:[toolkitCommentRemovalItem(entry, commentFocus(entry))]});
        });
        actions.append''')
    patch('''  toolkitRevealReviewedComment = (scope, commentId) => {''', '''  function commentFocus(entry) {
    const workspace = document.getElementById(entry.scope.area + "-workspace");
    if (entry.scope.area === "text") return workspace?.querySelector(".cm-content");
    if (entry.scope.area === "writer") return workspace?.querySelector(".tiptap");
    return workspace?.querySelector('[aria-selected="true"]') ??
      document.querySelector('#global-document-tabs [aria-selected="true"]');
  }

  toolkitCommentRemovalAt = (scope, event, anchor) => {
    const keyboard = !event.clientX && !event.clientY;
    const matches = entries.filter(entry => entry.scope.key === scope.key && (keyboard ?
      anchor && entry.comment.anchor.kind === anchor.kind && entry.comment.anchor.label === anchor.label &&
        (!anchor.quote || entry.comment.anchor.quote === anchor.quote) :
      entry.rects.some(box => event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom)));
    return matches.map((entry, index) => toolkitCommentRemovalItem(entry, commentFocus(entry), matches.length > 1 ?
      "Kommentar " + (index + 1) + " löschen · " + entry.comment.text.replace(/\\s+/gu, " ").slice(0, 60) : undefined));
  };

  toolkitRevealReviewedComment = (scope, commentId) => {''')
    patch('''            toolkitCommentReviewContextItem(selected.scope,button),
            {label:"Auswahl als neue Verankerung verwenden"''',
          '''            toolkitCommentReviewContextItem(selected.scope,button),
            toolkitCommentRemovalItem(selected, commentFocus(selected)),
            {label:"Auswahl als neue Verankerung verwenden"''')
    return header, bundle
