const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const cursorLinks = [...document.querySelectorAll('[data-cursor-link]')];
const origins = new WeakMap();
const reset = link => {
  origins.delete(link);
  link.removeAttribute('data-cursor-tracking');
  link.style.removeProperty('--cursor-x');
  link.style.removeProperty('--cursor-y');
};
for (const link of cursorLinks) {
  link.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || !motion.matches) return;
    origins.set(link, link.getBoundingClientRect());
    link.dataset.cursorTracking = '';
  });
  link.addEventListener('pointermove', event => {
    const origin = origins.get(link);
    if (!origin || !motion.matches) return;
    const x = (event.clientX - origin.left) / origin.width * 2 - 1;
    const y = (event.clientY - origin.top) / origin.height * 2 - 1;
    const factor = 2 / Math.max(1, Math.hypot(x, y));
    link.style.setProperty('--cursor-x', x * factor + 'px');
    link.style.setProperty('--cursor-y', y * factor + 'px');
  });
  link.addEventListener('pointerleave', () => reset(link));
}
motion.addEventListener('change', () => cursorLinks.forEach(reset));

const portalEntrances = new IntersectionObserver((entries, observer) => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    target.dataset.portalArrived = '';
    observer.unobserve(target);
  }
}, {threshold: .10});
document.querySelectorAll('.portal-product').forEach(section => portalEntrances.observe(section));

const screen = document.querySelector('.portal-preview-screen:has(iframe)');
if (screen) {
  const frame = screen.querySelector('iframe');
  const examples = document.querySelector('.portal-examples');
  if (examples) {
    examples.hidden = false;
    let pending;
    const show = () => {
      if (pending) frame.contentWindow.postMessage({type:'kulinna:show-sample', area:pending}, '*');
    };
    frame.addEventListener('load', show);
    examples.addEventListener('click', event => {
      const button = event.target.closest('[data-example]');
      if (!button) return;
      pending = button.dataset.example;
      frame.loading = 'eager';
      show();
    });
    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || event.origin !== 'null' ||
          event.data?.type !== 'kulinna:sample-active') return;
      if (pending === event.data.area) pending = null;
      for (const button of examples.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(event.data.area === button.dataset.example));
      }
    });
  }
  const fit = () => {
    frame.style.setProperty('--portal-preview-scale', String(Math.min(screen.getBoundingClientRect().width / 1920, 1)));
  };
  new ResizeObserver(fit).observe(screen);
  fit();

  const continuation = document.querySelector('[data-portal-continue]');
  const feedback = document.querySelector('[data-preview-feedback]');
  const layout = screen.closest('.portal-preview-layout');
  const fullscreen = layout.querySelector('.portal-preview-fullscreen');
  if (document.fullscreenEnabled && fullscreen && layout.requestFullscreen) {
    let active = false;
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement === layout) await document.exitFullscreen();
        else await layout.requestFullscreen();
      } catch {
        feedback.textContent = 'Das Vollbild konnte nicht geöffnet werden.';
        feedback.hidden = false;
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const previous = active;
      active = document.fullscreenElement === layout;
      const name = active ? 'Vollbild schließen' : 'Vorschau im Vollbild öffnen';
      fullscreen.setAttribute('aria-label', name);
      fullscreen.title = name;
      fullscreen.querySelector('[data-expand]').hidden = active;
      fullscreen.querySelector('[data-shrink]').hidden = !active;
      if (previous && !active) fullscreen.focus({preventScroll: true});
      fit();
    });
  }
  let waiting = false;
  continuation?.addEventListener('click', event => {
    event.preventDefault();
    if (waiting) return;
    waiting = true;
    feedback.hidden = true;
    continuation.setAttribute('aria-busy', 'true');
    const nonce = crypto.randomUUID();
    const bridge = new MessageChannel();
    const finished = message => {
      clearTimeout(timer);
      bridge.port1.close();
      continuation.removeAttribute('aria-busy');
      waiting = false;
      if (message) {
        feedback.textContent = message;
        feedback.hidden = false;
      }
    };
    const timer = setTimeout(() => finished('Die Vorschau lädt noch. Bitte versuche es erneut.'), 7000);
    bridge.port1.onmessage = event => {
      const transfer = event.data;
      if (transfer?.nonce !== nonce || typeof transfer.content !== 'string' || typeof transfer.filename !== 'string') {
        finished('Der aktuelle Arbeitsstand konnte nicht übernommen werden.');
        return;
      }
      try {
        const payload = JSON.stringify({...transfer, createdAt: Date.now()});
        if (payload.length > 1_650_000) throw new RangeError();
        sessionStorage.setItem('kulinna.toolkit.preview-continuation', payload);
        const destination = new URL(continuation.href);
        destination.hash = 'vorschau-weiter=' + nonce;
        location.assign(destination);
        finished();
      } catch {
        finished('Der Arbeitsstand konnte nicht an die Web-App übergeben werden.');
      }
    };
    frame.contentWindow.postMessage({type: 'kulinna:preview-continue', nonce}, '*', [bridge.port2]);
  });
}

const finder = document.querySelector('.portal-finder');
if (finder) {
  const input = finder.querySelector('input');
  const clear = finder.querySelector('[role=search] button');
  const status = finder.querySelector('[role=status]');
  const normalize = value => value.toLocaleLowerCase('de-DE').normalize('NFD')
    .replace(/\p{M}/gu, '').replaceAll('ß', 'ss').replace(/([aou])e/g, '$1');
  const items = [...finder.querySelectorAll('li')].map(item => ({
    item, link: item.querySelector('a'), search: normalize(item.textContent + ' ' + item.dataset.keywords),
  }));
  const project = finder.querySelector('.portal-project-preview');
  const shot = finder.querySelector('figure');
  const picture = shot.querySelector('img');
  const dialog = finder.querySelector('dialog');
  function select(item) {
    if (item.hidden) return;
    for (const row of items) row.item.toggleAttribute('data-current', row.item === item);
    const {image, alt, title, description} = item.dataset;
    shot.hidden = !!item.dataset.project;
    if (project) {
      project.hidden = !item.dataset.project;
      for (const sample of project.children) sample.hidden = sample.dataset.previewProject !== item.dataset.project;
    }
    if (item.dataset.project) return;
    shot.querySelector('a').href = image;
    if (picture.getAttribute('src') !== image && !compact.matches) picture.src = image;
    picture.alt = alt;
    shot.querySelector('strong').textContent = title;
    shot.querySelector('span').textContent = description;
  }
  function enlarge() {
    const image = dialog.querySelector('img');
    image.src = shot.querySelector('a').href;
    image.alt = picture.alt;
    dialog.querySelector('strong').textContent = shot.querySelector('strong').textContent;
    dialog.showModal();
  }
  shot.querySelector('a').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    enlarge();
  });
  for (const {item} of items) {
    item.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch' && !event.buttons) select(item);
    });
    item.addEventListener('focusin', () => select(item));
    const enlargeButton = item.querySelector('button');
    if (!enlargeButton) continue;
    enlargeButton.hidden = false;
    enlargeButton.addEventListener('click', () => { select(item); enlarge(); });
  }
  const compact = matchMedia('(max-width:60rem)');
  compact.addEventListener('change', () => {
    if (!compact.matches) picture.src = shot.querySelector('a').href;
  });
  let matches = items;
  function filter() {
    const words = normalize(input.value).trim().split(/\s+/)
      .map(word => word === 'schrieben' ? 'schreiben' : word);
    matches = items.filter(({item, search}) => {
      item.hidden = !words.every(word => search.includes(word));
      return !item.hidden;
    });
    clear.hidden = !input.value;
    if (matches.length) select(matches[0].item);
    else { shot.hidden = true; if (project) project.hidden = true; }
    status.textContent = !input.value.trim() ? '' : matches.length === 0 ?
      'Kein Treffer. Versuche „Brief“, „Tabelle“ oder „PDF“.' :
      matches.length === 1 ? '1 Treffer' : matches.length + ' Treffer';
  }
  function restore() {
    input.value = '';
    filter();
    input.focus();
  }
  input.addEventListener('input', filter);
  clear.addEventListener('click', restore);
  finder.addEventListener('keydown', event => {
    if (dialog.open || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      restore();
    } else if (event.key === 'Enter' && event.target === input && matches.length) {
      event.preventDefault();
      matches[0].link.click();
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && matches.length) {
      event.preventDefault();
      const index = matches.findIndex(({link}) => link === event.target);
      const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? matches.length - 1 : index - 1;
      (matches[next]?.link ?? input).focus();
    }
  });
  finder.querySelector('[role=search]').hidden = false;
  filter();
}

const brand = document.querySelector('.portal-brand-lab');
if (brand) {
  const form = brand.querySelector('form');
  const {template, category} = form.elements;
  const templates = [...template.options];
  const prints = brand.querySelectorAll('.portal-print');
  const editor = brand.querySelector('[data-brand-editor]');
  const names = ['accent', 'ink', 'paper', 'second', 'font'];
  function luminance(hex) {
    return hex.slice(1).match(/../g).reduce((sum, pair, index) => {
      const c = parseInt(pair,16) / 255;
      return sum + [.2126,.7152,.0722][index] * (c <= .04045 ? c / 12.92 : ((c+.055)/1.055)**2.4);
    }, 0);
  }
  function updateBrand() {
    const {title, subtitle} = template.selectedOptions[0].dataset;
    const values = Object.fromEntries(names.map(name => [name,form.elements[name].value]));
    for (const print of prints) {
      print.dataset.layout = template.value;
      print.querySelector('strong').textContent = title;
      print.querySelector('span').textContent = subtitle;
    }
    for (const name of names) prints[1].style.setProperty('--brand-'+name,values[name]);
    prints[1].style.setProperty('--brand-font', values.font === 'Georgia' ? 'Georgia,serif' :
      values.font === 'Courier New' ? '"Courier New",monospace' : values.font);
    const ratio = color => {
      const a = luminance(color), b = luminance(values.paper);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    };
    const text = ratio(values.ink), heading = ratio(values.accent);
    brand.querySelector('[data-contrast]').textContent = 'Textkontrast ' + text.toFixed(2).replace('.',',') +
      ' ∶ 1 · Titel ' + heading.toFixed(2).replace('.',',') + ' ∶ 1' +
      (text<4.5 || heading<3 ? ' · Für bessere Lesbarkeit den Kontrast erhöhen.' : '');
    editor.href = '/toolkit/studio/#' + new URLSearchParams({app:'design',editor:'1',brand:JSON.stringify(values)});
  }
  function filterTemplates() {
    template.replaceChildren(...templates.filter(option => !category.value || option.dataset.category === category.value));
    template.selectedIndex = 0;
    updateBrand();
  }
  form.addEventListener('input', event => event.target === category ? filterTemplates() : updateBrand());
  form.addEventListener('reset', () => setTimeout(filterTemplates, 0));
  form.addEventListener('submit', event => event.preventDefault());
  filterTemplates();
  brand.hidden = false;
  document.querySelector('[data-brand-nav]').hidden = false;
  if (location.hash === '#marke') brand.scrollIntoView();
}

const chart = document.querySelector('.portal-chart');
if (chart) {
  const sources = [...chart.querySelectorAll('.portal-counts input')];
  const rows = [...chart.querySelectorAll('li')];
  const copies = rows.map(row => row.querySelector('input'));
  const mode = chart.querySelector('select');
  const status = chart.querySelector('[role=status]');
  const total = chart.querySelector('[data-chart-total]');
  const apply = chart.querySelector('[data-accept]');
  // Store the last displayed snapshot separately from the editable source.
  let shown = sources.map(input => Number(input.defaultValue));
  function draw(commit = false) {
    const independent = mode.value === 'independent';
    const confirm = mode.value === 'confirm';
    const source = sources.map(input => input.valueAsNumber);
    const valid = inputs => inputs.every(input => input.validity.valid);
    const pending = source.some((value, i) => value !== shown[i]);
    if ((mode.value === 'live' || (confirm && commit)) && valid(sources)) shown = source;
    if (independent && valid(copies)) shown = copies.map(input => input.valueAsNumber);
    apply.hidden = !confirm;
    apply.disabled = !pending || !valid(sources) || commit;
    rows.forEach((row,i) => {
      const label = row.querySelector('strong');
      label.hidden = independent;
      label.textContent = shown[i];
      copies[i].hidden = !independent;
      row.querySelector('i').style.width = (shown[i] / 2) + '%';
    });
    const sum = shown.reduce((a,b) => a+b, 0);
    total.textContent = sum;
    const invalid = [...sources,...(independent ? copies : [])].find(input => !input.validity.valid);
    if (invalid) {
      const name = invalid.getAttribute('aria-label') || invalid.labels[0].textContent;
      status.textContent = 'Gib für ' + name + ' eine ganze Zahl von 0 bis 200 ein.';
      return;
    }
    const note = chart.querySelector('[data-mode="'+mode.value+'"]').textContent;
    status.textContent = confirm && !apply.disabled
      ? 'Neue Zahlen liegen vor. Das Diagramm zeigt noch ' + sum + ' verkaufte Karten.'
      : (confirm && commit ? 'Werte übernommen. ' : note + ' ') + 'Im Diagramm sind ' + sum + ' Karten verkauft.';
  }
  for (const input of [...sources,...copies]) input.addEventListener('input', () => draw());
  mode.addEventListener('change', () => {
    if (mode.value === 'independent') copies.forEach((input,i) => { input.value = shown[i]; });
    draw();
  });
  apply.addEventListener('click', () => draw(true));
  chart.querySelector('[data-chart-reset]').addEventListener('click', () => {
    mode.value = 'live';
    for (const input of sources) input.value = input.defaultValue;
    draw();
  });
  draw();
  chart.querySelector('[data-chart-demo]').hidden = false;
  document.querySelector('[data-chart-jump]').hidden = false;
  if (location.hash === '#diagramm') chart.scrollIntoView();
}

const plan = document.querySelector('.portal-plan');
if (plan) {
  const lanes = [...plan.querySelectorAll('[data-stage]')];
  const names = lanes.map(lane=>lane.querySelector('h3').textContent);
  const initial = lanes.map(lane=>lane.querySelector('li span').textContent);
  const form = plan.querySelector('form');
  const note = plan.querySelector('textarea');
  const copy = plan.querySelector('[data-plan-copy]');
  const status = plan.querySelector('[role=status]');
  let dragged = null;

  function move(card, target) {
    lanes[target].querySelector('ul').append(card);
    const select = card.querySelector('select');
    select.value = String(target);
    select.focus({preventScroll:true});
    card.scrollIntoView({block:'nearest'});
    status.textContent = '„' + card.firstChild.textContent + '“ ist jetzt in „' + names[target] + '“.';
  }
  function add(text, stage=0) {
    const card = document.createElement('li');
    const title = document.createElement('span');
    title.textContent = text;
    const select = document.createElement('select');
    select.setAttribute('aria-label','Status von „'+text+'“');
    names.forEach((name,index)=>select.add(new Option(name,String(index))));
    select.value = String(stage);
    select.addEventListener('change',()=>move(card,select.selectedIndex));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label','Karte „'+text+'“ entfernen');
    remove.addEventListener('click',()=>{
      const next = card.nextElementSibling || card.previousElementSibling;
      card.remove();
      (next?.querySelector('select') || form.elements.task).focus();
      status.textContent = 'Karte entfernt.';
    });
    card.append(title,select,remove);
    title.draggable = true;
    title.addEventListener('dragstart',event=>{
      dragged=card;
      event.dataTransfer.effectAllowed='move';
      event.dataTransfer.setData('text/plain',text);
    });
    title.addEventListener('dragend',()=>{
      dragged=null;
      lanes.forEach(lane=>lane.removeAttribute('data-target'));
    });
    lanes[stage].querySelector('ul').append(card);
  }
  for (const [index,lane] of lanes.entries()) {
    lane.addEventListener('dragover',event=>{
      if (!dragged) return;
      event.preventDefault();
      lane.dataset.target='';
    });
    lane.addEventListener('dragleave',event=>{
      if (!lane.contains(event.relatedTarget)) lane.removeAttribute('data-target');
    });
    lane.addEventListener('drop',event=>{
      if (!dragged) return;
      event.preventDefault();
      move(dragged,index);
      dragged=null;
      lane.removeAttribute('data-target');
    });
  }
  function reset() {
    lanes.forEach(lane=>lane.querySelector('ul').replaceChildren());
    initial.forEach(add);
    form.reset();
    note.value=note.defaultValue;
  }
  function create(input) {
    const value = input.value.trim();
    if (!value) {
      input.focus();
      status.textContent = 'Gib zuerst einen Text ein.';
      return false;
    }
    add(value);
    status.textContent = 'Neue Karte unter „Offen“ angelegt.';
    return true;
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (create(form.elements.task)) form.reset();
    form.elements.task.focus();
  });
  copy.addEventListener('click',()=>create(note));
  plan.querySelector('[data-plan-reset]').addEventListener('click',()=>{
    reset();
    status.textContent='Beispiel zurückgesetzt.';
  });
  reset();
  note.readOnly=false;
  copy.hidden=false;
  plan.querySelector('.portal-plan-tools').hidden=false;
}

const study = document.querySelector('.portal-study');
if (study) {
  const navigation = study.querySelector('nav');
  const choices = [...navigation.querySelectorAll('button')];
  const steps = choices.map(button=>document.getElementById(button.getAttribute('aria-controls')));
  const controls = study.querySelector('.portal-study-actions');
  const previous = controls.querySelector('[data-study-back]');
  const next = controls.querySelector('[data-study-next]');
  const picker = study.querySelector('[data-paper-picker]');
  const articles = [...study.querySelectorAll('.portal-paraphrase')];
  let step = 0;
  function showStep(index, focus) {
    step = index;
    choices.forEach((choice,i)=>{
      if (step === i) choice.setAttribute('aria-current','step');
      else choice.removeAttribute('aria-current');
      steps[i].hidden = i !== index;
    });
    previous.disabled = !index;
    next.disabled = index === steps.length - 1;
    if (focus) {
      const title = steps[index].querySelector('h3');
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'nearest'});
    }
  }
  choices.forEach((choice,index)=>choice.addEventListener('click',()=>showStep(index,true)));
  previous.addEventListener('click',()=>showStep(step-1,true));
  next.addEventListener('click',()=>showStep(step+1,true));
  function displayArticle() {
    articles.forEach((article,index)=>{article.hidden = index !== picker.querySelector('select').selectedIndex;});
  }
  picker.addEventListener('change',displayArticle);
  displayArticle();
  picker.hidden = false;
  navigation.hidden = false;
  controls.hidden = false;
  showStep(0,false);
}
