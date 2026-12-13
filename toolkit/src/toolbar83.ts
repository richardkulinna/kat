// Keep the original controls and event handlers as the single source of state.
const actions = [
  ['writer-home', '#writer-workspace [data-cmd="link"]', 'Link einfügen'],
  ['slides-ribbon-start', '#slides-add-text', 'Textfeld einfügen'],
  ['data-start', '#data-freeze-top', 'Erste Zeile fixieren'],
] as const

function shortcuts() {
  for (const [id, selector, name] of actions) {
    const group = document.querySelector('#' + id + ' .toolkit-start-shortcuts')
    const source = document.querySelector<HTMLButtonElement>(selector)
    if (!group || !source || group.querySelector('[data-direct83]')) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.direct83 = id
    button.title = name
    button.setAttribute('aria-label', name)
    const icon = source.querySelector('svg')
    if (icon) button.append(icon.cloneNode(true))
    else button.textContent = name
    const sync = () => {
      button.disabled = source.disabled || source.getAttribute('aria-disabled') === 'true'
      const pressed = source.getAttribute('aria-pressed')
      if (pressed === null) button.removeAttribute('aria-pressed')
      else button.setAttribute('aria-pressed', pressed)
    }
    sync()
    new MutationObserver(sync).observe(source, {
      attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'aria-pressed']
    })
    button.addEventListener('mousedown', event => event.preventDefault())
    button.addEventListener('click', () => source.click())
    group.append(button)
  }
}

export function installToolbar83() {
  const panel = document.getElementById('text-tools-home')
  if (!panel || panel.hasAttribute('data-toolbar83')) return
  panel.setAttribute('data-toolbar83', '')
  const preview = panel.querySelector('#code-preview-toggle')?.parentElement
  const tools = panel.querySelector('.code-mode-tools')
  if (preview && tools && preview.parentElement === panel && tools.parentElement === panel) {
    const line = document.createElement('div')
    line.className = 'code-insert83'
    preview.before(line)
    line.append(preview, tools)
  }
  shortcuts()
  const panels = '#writer-home,#slides-ribbon-start,#data-start,#text-tools-home'
  let previous: HTMLElement | null = null
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return
    const target = document.activeElement
    if (!(target instanceof HTMLElement)) return
    const enter = event.altKey && event.key === 'F10'
    if (!enter && (event.altKey || !target.matches('button') ||
      !['ArrowLeft','ArrowRight','Escape','Home','End'].includes(event.key))) return
    if ([...document.querySelectorAll<HTMLElement>('dialog[open],[role="menu"]')].some(menu => menu.offsetWidth)) return
    const rail = enter ? [...document.querySelectorAll<HTMLElement>(panels)].find(el => el.offsetWidth) : target.closest(panels)
    if (!rail) return
    if (event.key === 'Escape') {
      if (previous?.isConnected && previous.offsetWidth) {
        event.preventDefault()
        previous.focus({preventScroll: true})
      }
      previous = null
      return
    }
    const items = [...rail.querySelectorAll<HTMLButtonElement>('button:enabled:not([aria-disabled="true"])')]
      .filter(el => el.offsetWidth && !el.closest('[hidden],[inert]') && getComputedStyle(el).visibility === 'visible')
    if (!items.length) return
    const index = items.indexOf(target as HTMLButtonElement)
    if (enter && !rail.contains(target)) previous = target
    const next = enter || event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
      (index + (event.key === 'ArrowLeft' ? -1 : 1) + items.length) % items.length
    event.preventDefault()
    items[next].focus()
  })
}
