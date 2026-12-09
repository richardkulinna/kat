"""Add a compact review dialog while keeping comment editing at its anchor."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Comment review anchor changed: {old[:120]!r}')
        bundle = bundle.replace(old, new, 1)

    source = (ROOT / 'toolkit-v044-comment-review.js').read_text(encoding='utf-8')
    patch('function toolkitInstallComments() {', source + '\nfunction toolkitInstallComments() {\n  toolkitInstallCommentReview();')
    command = '...scope.map(([y,A])=>f(x.querySelector(y),A,k)),'
    patch(command, command + 'toolkitCommentReviewCommand(v,k),')

    menu = '''  if (items.some(item => item?.label === "Kommentieren")) return items;
  return [...items, ...(items.length && items.at(-1) ? [null] : []), current.item];'''
    patch(menu, '''  const extras = [current.item, current.review].filter(item => item && !items.some(candidate => candidate?.label === item.label));
  return extras.length ? [...items, ...(items.length && items.at(-1) ? [null] : []), ...extras] : items;''')
    patch('const current = {used: false, presentSelection, item: {label: "Kommentieren"',
          'const current = {used: false, presentSelection, review:toolkitCommentReviewContextItem(scope,event.target), item: {label: "Kommentieren"')
    patch('items: [copy, current.item].filter(Boolean), presentSelection',
          'items: [copy, current.item, current.review].filter(Boolean), presentSelection')
    patch('action: () => toolkitOpenComments("home", toolkitCommentCapture("home", main))}]});',
          'action: () => toolkitOpenComments("home", toolkitCommentCapture("home", main))},\n'
          '        toolkitCommentReviewContextItem(toolkitCommentScope("home", main), trigger)]});')

    patch('''    if (!same) {
      closeReader();
      const items = matches.map(entry => {''',
          '''    if (!same) {
      const statusFocus = document.activeElement?.closest(".toolkit-comment-status-action");
      const focusId = statusFocus && previews.contains(statusFocus) ? statusFocus.closest("article")?.dataset.commentId : null;
      closeReader();
      const items = matches.map(entry => {''')
    patch('''        panel.append(body, toolkitCommentButton("Kommentar bearbeiten", "pencil", () => startEdit(entry, buttons.get(entry.id))));''',
          '''        const actions = Po("div", "", "toolkit-comment-preview-actions");
        panel.dataset.commentId = entry.comment.id;
        actions.append(toolkitCommentStatusCheckbox(entry.scope, entry.comment),
          toolkitCommentButton("Kommentar bearbeiten", "pencil", () => startEdit(entry, buttons.get(entry.id))));
        panel.append(body, actions);''')
    patch('''      previews.replaceChildren(...items);
    }
    reading = {entries: matches,''',
          '''      previews.replaceChildren(...items);
      if (focusId) {
        previews.hidden = false;
        items.find(item => item.dataset.commentId === focusId)
          ?.querySelector(".toolkit-comment-status-action")?.focus({preventScroll:true});
      }
    }
    reading = {entries: matches,''')
    patch('''    actions.append(...mainActions);
    field.addEventListener("input", remember);''',
          '''    const resolution = toolkitCommentStatusCheckbox(entry.scope, {...entry.comment,resolved:session.resolved}, (_control, resolved) => {
        session.resolved = resolved;
        paintCard();
        remember();
      });
    mainActions.splice(1, 0, resolution);
    actions.append(...mainActions);
    field.addEventListener("input", remember);''')
    patch('action:() => edit({resolved:!selected.comment.resolved})},',
          'action:() => toolkitCommentToggleStatus(selected.scope,selected.comment,button)},\n'
          '            toolkitCommentReviewContextItem(selected.scope,button),')
    patch('  toolkitCommentCreateInline = ({scope, anchor, target}) => {',
          '''  toolkitRevealReviewedComment = (scope, commentId) => {
    let attempts = 0;
    function reveal() {
      if (++attempts > 12 || editor || document.querySelector("dialog:modal")) return;
      const entry = entries.find(item => item.scope.key === scope.key && item.comment.id === commentId);
      if (entry) {
        showReader(near(entry), anchorBox(entry), {pinned:true});
        buttons.get(entry.id)?.focus({preventScroll:true});
      } else {
        schedule();
        requestAnimationFrame(reveal);
      }
    }
    requestAnimationFrame(reveal);
  };

  toolkitCommentCreateInline = ({scope, anchor, target}) => {''')

    styles = (ROOT / 'toolkit-v044-comment-review.css').read_text(encoding='utf-8')
    return header.replace('</head>', '\n<style>\n' + styles + '\n</style>\n</head>', 1), bundle
