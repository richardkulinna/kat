"""Preserve an open rail and its scene across short pointer gaps."""
from pathlib import Path
import sys


def patch(html):
    start = html.index('  // Keep a deliberate first hover.')
    end = html.index('  window.ktSwap = action =>', start)
    rail = html[start:end]

    def edit(old, new):
        nonlocal rail
        if rail.count(old) != 1:
            raise ValueError(f'Unexpected rail event source: {old!r}')
        rail = rail.replace(old, new)

    edit('  function dismiss() {', '''  const hoverGrace = 350;
  let gapTimer, displayed;
  function crossGap() {
    clearTimeout(previewTimer);
    target?.removeAttribute("data-kt-pointed");
    target = null;
    if (!peek.hidden && !gapTimer) gapTimer = setTimeout(dismiss, hoverGrace);
  }
  function dismiss() {
    clearTimeout(gapTimer);
    gapTimer = displayed = undefined;''')
    edit('  function collapse() {', '''  function collapse() {
    window.removeEventListener("pointermove", checkCapture, true);''')
    edit('  function leave() {', '''  function leave() {
    if (closeTimer) return;''')
    edit('''    clearTimeout(closeTimer);
    closeTimer = undefined;
    dismiss();
    closeTimer = setTimeout(collapse, 200);''', '''    crossGap();
    closeTimer = setTimeout(collapse, hoverGrace);''')
    edit('  function expand(keyboard = false) {', '''  function expand(keyboard = false) {
    // No global hit testing while the sidebar is idle.
    window.addEventListener("pointermove", checkCapture, {capture:true, passive:true});''')
    edit('''  function preview(button) {
    dismiss();''', '''  function preview(button) {
    clearTimeout(closeTimer);
    closeTimer = undefined;
    clearTimeout(previewTimer);
    clearTimeout(gapTimer);
    gapTimer = undefined;
    target?.removeAttribute("data-kt-pointed");''')
    edit('    previewTimer = setTimeout(() => {', '''    if (displayed === button && !peek.hidden && button.dataset.at !== "home") return;
    previewTimer = setTimeout(() => {''')
    edit('|| document.hidden) return;', '|| document.hidden) return dismiss();')
    edit('if (available < 100) return;', 'if (available < 100) return dismiss();')
    edit('      peek.replaceChildren(title,', '''      displayed = button;
      peek.replaceChildren(title,''')
    edit('  window.addEventListener("pointermove", event => {', '  function checkCapture(event) {')
    edit('  }, {capture:true, passive:true});', '  }')
    edit('if (target === button) dismiss();', 'if (target === button) crossGap();')
    return html[:start] + rail + html[end:]


if __name__ == '__main__':
    path = Path(sys.argv[1])
    path.write_text(patch(path.read_text(encoding='utf-8')), encoding='utf-8')
