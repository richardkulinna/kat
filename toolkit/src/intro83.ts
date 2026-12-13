function action(id: string, label: string) {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.intro83 = id
  button.dataset.toolkitNoIcon = ''
  button.textContent = label
  return button
}

function notes(panel: HTMLElement) {
  const create = panel.querySelector<HTMLButtonElement>('[data-nt=new]')!
  const body = panel.querySelector<HTMLTextAreaElement>('.nt-body textarea')!
  const checklist = action('checklist', '☑ Checkliste starten')
  create.after(checklist)
  checklist.onclick = () => {
    create.click()
    body.value = '- [ ] Erste Aufgabe\n- [ ] Zweite Aufgabe'
    body.dispatchEvent(new Event('input', { bubbles: true }))
    body.blur() // Subsequent typing gets its own undo step.
    body.focus()
    body.setSelectionRange(6, body.value.indexOf('\n'))
  }
}

function flow(panel: HTMLElement) {
  const steps = panel.querySelector('ol')!
  const recipe = panel.querySelector<HTMLSelectElement>('[name=recipe]')!
  const raw = panel.querySelector<HTMLTextAreaElement>('[name=script]')!
  const name = panel.querySelector<HTMLInputElement>('[name=name]')!
  const check = panel.querySelector<HTMLButtonElement>('[data-flow=check]')!
  const remove = panel.querySelector<HTMLButtonElement>('[data-flow=remove]')!
  const connect = action('connect', '＋ Sortieren verbinden')
  const undo = action('undo', '↶ Rückgängig')
  steps.after(connect, undo)
  steps.setAttribute('aria-live', 'polite')
  let previous: {script:string, index:number, hidden:boolean} | undefined
  function sync() {
    if (!steps.childElementCount) {
      previous = undefined
      connect.hidden = undo.hidden = true
      return
    }
    const last = JSON.parse(raw.value).steps.at(-1).op
    connect.hidden = !!previous || last === 'smart' || last === 'sort' || steps.childElementCount >= 12
    undo.hidden = !previous
  }
  function apply(script: string) {
    // Use the existing validator, result invalidation and permission reset.
    const title = name.value
    raw.value = script
    check.click()
    name.value = title
    sync()
  }
  connect.onclick = () => {
    previous = {script:raw.value, index:recipe.selectedIndex, hidden:remove.hidden}
    const manifest = JSON.parse(raw.value)
    manifest.steps.push({op:'sort'})
    apply(JSON.stringify(manifest))
    undo.focus()
  }
  undo.onclick = () => {
    if (!previous) return
    const saved = previous
    previous = undefined
    apply(saved.script)
    recipe.selectedIndex = saved.index
    remove.hidden = saved.hidden
    connect.focus()
  }
  panel.addEventListener('keydown', e => {
    if (e.target !== undo && e.target !== connect) return
    if (!(e.ctrlKey || e.metaKey)) return
    const key = e.key.toLowerCase()
    const target = key === 'y' || (key === 'z' && e.shiftKey) ? connect : key === 'z' ? undo : null
    if (!target || target.hidden) return
    e.preventDefault()
    e.stopPropagation()
    target.click()
  })
  // Native template, parameter and plugin changes rebuild the list.
  new MutationObserver(() => {
    if (recipe.selectedIndex !== -1) previous = undefined
    sync()
  }).observe(steps, {childList:true})
  panel.addEventListener('input', e => {
    if (e.target instanceof Element && e.target.matches('[name=script],[name=find],[name=value],[name=plugin]')) {
      previous = undefined
      sync()
    }
  })
  sync()
}

function mount(hub: HTMLElement) {
  if (hub.dataset.introMounted) return
  hub.dataset.introMounted = 'true'
  const note = hub.querySelector<HTMLElement>('.kt-notes70')
  if (note) notes(note)
  const editor = hub.querySelector<HTMLElement>('.kt-flow73')
  if (editor) flow(editor)
  if (hub.dataset.area !== 'boards') return
  // Only bridge undo while the first card still has an untouched title.
  let first = false
  hub.addEventListener('pointerdown', () => { first = false }, true)
  hub.addEventListener('input', () => { first = false }, true)
  hub.addEventListener('click', e => {
    if (e.target instanceof Element && e.target.closest('.b70-empty button')) first = true
  }, true)
  hub.addEventListener('keydown', e => {
    if (!first || !(e.target instanceof Element && e.target.matches('[data-b=title]'))) return
    if (e.key === 'Control' || e.key === 'Meta') return
    first = false
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return
    e.preventDefault()
    e.stopPropagation()
    hub.querySelector<HTMLButtonElement>('[data-b=undo]')?.click()
    hub.querySelector<HTMLButtonElement>('.b70-empty button')?.focus()
  }, true)
}

export function installIntro83() {
  const current = document.getElementById('kt-hub70')
  if (current) mount(current)
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node instanceof HTMLElement && node.id === 'kt-hub70') mount(node)
    }
  }).observe(document.body, {childList:true})
}
