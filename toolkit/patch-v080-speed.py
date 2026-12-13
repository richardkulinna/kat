"""Measure warm ribbons after layout, without forcing a reflow on every switch."""
def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Unexpected ribbon anchor {old[:60]}')
        bundle = bundle.replace(old, new, 1)

    edit('owners.set(group.stack, group);', '''owners.set(group.workspace, group);
    owners.set(group.stack, group);''')
    edit('''if (target === group.stack) {
        if (previous?.width !== target.clientWidth) schedule();''',
         '''if (target === group.workspace) {
        const limit = Math.max(70, Math.floor(target.clientHeight * .35));
        if (!previous || previous.limit !== limit || previous.scale !== scale ||
            previous.viewportWidth !== window.innerWidth || group.needsMeasurement) schedule();
      } else if (target === group.stack) {
        if (previous?.width !== target.clientWidth) schedule();''')
    edit('''for (const {stack, panels} of groups) {
    resize.observe(stack);''', '''for (const {workspace, stack, panels} of groups) {
    resize.observe(workspace);
    resize.observe(stack);''')
    edit('''document.addEventListener("kulinna:workspace-changed", schedule);
  document.addEventListener("kulinna:theme", invalidateAll);''',
         '''document.addEventListener("kulinna:workspace-changed", () => {
    // When a hidden editor returns, ResizeObserver catches dimension changes.
    // A cold ribbon or an actual content edit still measures before first paint.
    if (groups.some(group => !group.workspace.hidden && (!group.size || group.needsMeasurement))) schedule();
  });
  document.addEventListener("kulinna:theme", invalidateAll);''')
    return header, bundle
