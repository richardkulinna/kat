// Use the native caret during typing, keeping only formatting feedback.
export function installMotion84() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  const enabled = () => !reduced.matches && document.documentElement.dataset.motion !== 'reduce'
  // Preview decorations are provided by the editor. On commit only animate
  // the affected block if it wasn't already previewed, including keyboard use.
  function format(command: string) {
    if (!enabled() || !/^(bold|italic|underline|strike|bullets|numbering|indent|outdent|left|center|right|justify)$/.test(command)) return
    const block = () => getSelection()?.focusNode?.parentElement?.closest<HTMLElement>(
      '.writer-document :is(p,h1,h2,h3,h4,h5,h6),[contenteditable=true] > p')
    const before = block()
    if (!before || before.closest('[data-writer-paragraph-sample]') || before.querySelector('[data-toolkit-writer-inline-preview]')) return
    const start = before.getBoundingClientRect()
    requestAnimationFrame(() => {
      const after = block()
      if (!after || !enabled()) return
      const end = after.getBoundingClientRect()
      const delta = Math.min(42, Math.max(-42, start.left - end.left))
      after.animate(delta ? [{translate:delta+'px 0'},{translate:'0 0'}] :
        [{opacity:.76},{opacity:1}], {duration:125,easing:'ease-out'})
    })
  }
  document.addEventListener('click', event => {
    const target = event.target instanceof Element && event.target.closest<HTMLElement>('[data-cmd],[data-quick-prop]')
    if (target) format(target.dataset.cmd || target.dataset.quickProp || '')
  }, true)
  document.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.isComposing || e.repeat || e.altKey) return
    const cmd: Record<string,string> = e.shiftKey ? {'Digit7':'numbering','Digit8':'bullets'} : {KeyB:'bold',KeyI:'italic',KeyU:'underline'}
    if (cmd[e.code]) format(cmd[e.code])
  }, true)
}
