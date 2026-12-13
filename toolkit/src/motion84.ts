// The real selection never moves backwards. Animate a visual caret for one
// keystroke only. Do not insert temporary nodes inside editable documents.
export function installMotion84() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  const enabled = () => !reduced.matches && document.documentElement.dataset.motion !== 'reduce'
  const ghost = document.createElement('span')
  ghost.id = 'kt-caret84'
  ghost.setAttribute('aria-hidden', 'true')
  let editor: HTMLElement | null = null
  let tween: Animation | undefined
  let frame = 0

  function clear() {
    if (!editor) return
    cancelAnimationFrame(frame)
    tween?.cancel()
    tween = undefined
    ghost.remove()
    editor.removeAttribute('data-glide84')
    editor = null
  }
  function position(host: HTMLElement) {
    const selection = getSelection()
    if (!selection?.rangeCount || !selection.isCollapsed || !host.contains(selection.focusNode)) return
    const box = selection.getRangeAt(0).getClientRects()[0]
    if (box?.height && box.height < 160 && box.top >= 0 && box.bottom <= innerHeight) return box
  }
  document.addEventListener('beforeinput', event => {
    const host = event.target
    const last = editor === host && ghost.isConnected ? ghost.getBoundingClientRect() : null
    clear()
    if (!enabled() || event.isComposing || event.inputType !== 'insertText' || !event.data ||
        event.data.length > 2 || !(host instanceof HTMLElement) || !host.isContentEditable ||
        host.closest('dialog, [popover], .cm-editor:has(.cm-cursorLayer)')) return
    const from = last ?? position(host)
    if (!from) return
    const style = getComputedStyle(host)
    const ink = style.caretColor
    if (ink === 'rgba(0, 0, 0, 0)' || ink === 'transparent') return
    editor = host
    host.setAttribute('data-glide84', '')
    frame = requestAnimationFrame(() => {
      const to = position(host)
      if (!to || !enabled() || !host.matches(':focus-within') || Math.abs(from.top - to.top) > 2 ||
          Math.abs(from.left - to.left) > 2 * to.height || from.left === to.left) return clear()
      // The final coordinates are already painted underneath when the overlay exits.
      Object.assign(ghost.style, {left: to.left + 'px', top: to.top + 'px', height: to.height + 'px', background: ink})
      document.body.append(ghost)
      tween = ghost.animate([{transform:'translateX(' + (from.left - to.left) + 'px)'}, {transform:'none'}],
        {duration:55, easing:'cubic-bezier(.15,.55,.3,1)'})
      const current = tween
      tween.onfinish = () => { if (current === tween) clear() }
    })
  }, true)
  for (const name of ['scroll','pointerdown','focusout','compositionstart','visibilitychange']) {
    document.addEventListener(name, clear, {capture:true, passive:true})
  }
  reduced.addEventListener('change', clear)
  document.addEventListener('keydown', e => {
    if (editor && (e.key.length !== 1 || e.ctrlKey || e.metaKey)) clear()
  }, true)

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
