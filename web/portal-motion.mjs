const menu = document.querySelector('.showcase-menu');
if (menu) {
  const header = menu.closest('header');
  const compact = matchMedia('(max-width:700px)');
  const toggleMenu = open => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  };
  menu.hidden = false;
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) toggleMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });
  compact.addEventListener('change', () => toggleMenu(false));
}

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
    const unit = .016 * innerWidth * innerHeight / (innerWidth + innerHeight);
    const factor = Math.max(0, Math.min(.5 * unit, origin.left-origin.width*.01,
      innerWidth-origin.right-origin.width*.01,origin.top-origin.height*.01,
      innerHeight-origin.bottom-origin.height*.01)) / Math.max(1, Math.hypot(x, y));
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

// Use the browser's own srcset selection for both the warm-up and the displayed
// image. A brief sweep across the shelf must not fetch fourteen screenshots.
function setShot(image, {dataset}) {
  if (dataset.srcset) image.srcset = dataset.srcset;
  else image.removeAttribute('srcset');
  image.src = dataset.coverSrc || dataset.image;
  image.alt = dataset.alt;
}
// Keep the most recent responsive images and share in-flight decode work.
const recentShots = new Map();
const shotLimit = navigator.connection?.saveData || navigator.deviceMemory <= 2 ? 1 : 4;
const decoding = new WeakMap();
function decodeShot(image) {
  const running=decoding.get(image);
  if(running) return running;
  const next=image.decode().finally(()=>decoding.delete(image));
  decoding.set(image,next);
  return next;
}
function prepareShot(choice, target) {
  const src = choice.dataset.coverSrc || choice.dataset.image;
  const key = src+'|'+target.sizes;
  const cached=recentShots.get(key);
  if (cached) {
    recentShots.delete(key);
    recentShots.set(key,cached);
    return cached;
  }
  const image = new Image();
  image.sizes = target.sizes;
  image.decoding = 'async';
  image.fetchPriority = 'low';
  setShot(image, choice);
  recentShots.set(key,image);
  if(recentShots.size>shotLimit) recentShots.delete(recentShots.keys().next().value);
  image.onerror = () => { if (recentShots.get(key)===image) recentShots.delete(key) };
  return image;
}
function anticipateShot(control, choice, target) {
  if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType)) return;
  let timer;
  const cancel = () => clearTimeout(timer);
  const warm = () => {
    cancel();
    if (choice.getAttribute('aria-pressed') === 'true') return;
    decodeShot(prepareShot(choice, target)).catch(() => {});
  };
  control.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') timer = setTimeout(warm, 50);
  });
  control.addEventListener('pointerleave', cancel);
  control.addEventListener('pointerdown', warm);
  control.addEventListener('focus', () => { if (control.matches(':focus-visible')) warm(); });
}

const screen = document.querySelector('.portal-preview-screen:has(iframe)');
if (screen) {
  const frame = screen.querySelector('iframe');
  // The actual editor is large. Scrolling past this section must cost no request.
  const start=screen.querySelector('[data-start-demo]');
  let pending, chosenCover, loadingShot, loadingStatus, slow;
  const clearLoading = () => {
    clearTimeout(slow);
    loadingShot?.remove();
    loadingStatus?.remove();
    loadingShot = loadingStatus = null;
    frame.removeAttribute('aria-busy');
  };
  const loading = () => {
    const choice = document.querySelector('[data-cover="' + (pending || 'writer') + '"]');
    if (!choice) return;
    clearLoading();
    frame.setAttribute('aria-busy', 'true');
    loadingShot = new Image();
    loadingShot.dataset.loadingCover = '';
    loadingShot.sizes = document.querySelector('.stage-demo img').sizes;
    setShot(loadingShot, choice);
    loadingShot.onerror = event => event.target.remove();
    loadingStatus = document.createElement('span');
    loadingStatus.dataset.loadingStatus = '';
    loadingStatus.setAttribute('role', 'status');
    screen.append(loadingShot, loadingStatus);
    loadingStatus.textContent = 'Interaktive Demo wird geladen …';
    // Keep an error response or slow connection visible, never cover it forever.
    slow = setTimeout(clearLoading, 30000);
  };
  const startPreview = event => {
    if (!frame.dataset.src) return;
    // Match the cover on first launch. Returning keeps the visitor’s latest edit.
    if (event?.currentTarget?.matches?.('.stage-demo')) pending = chosenCover || 'slides';
    if(start) start.hidden=true;
    frame.loading='eager';
    // Open the requested document directly, without first building a Write file.
    // Older releases still receive the sample request via the bridge on load.
    loading();
    frame.src = frame.dataset.src + (pending ? '#demo=' + encodeURIComponent(pending) : '');
    delete frame.dataset.src;
  };
  start?.addEventListener('click', startPreview);
  if(location.hash==='#vorschau')startPreview();
  document.querySelectorAll('a[href="#vorschau"]').forEach(link => link.addEventListener('click', startPreview));
  window.addEventListener('hashchange', () => { if (location.hash === '#vorschau') startPreview(); });
  frame.addEventListener('focus', startPreview);
  const examples = document.querySelector('.portal-examples');
  if (examples) {
    examples.hidden = false;
    const show = () => {
      if (pending) frame.contentWindow.postMessage({type:'kulinna:show-sample', area:pending}, '*');
    };
    frame.addEventListener('load', show);
    const picker = document.querySelector('.stage-picker');
    if (picker) {
      const cover = document.querySelector('.stage-demo');
      const image = cover.querySelector('img');
      const feedback = document.querySelector('.cover-feedback');
      const controls = [...picker.querySelectorAll('[data-cover]')];
      const stage = picker.closest('.product-stage');
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const connection = navigator.connection;
      const limited = () => motion.matches || connection?.saveData || /2g/.test(connection?.effectiveType);
      let visible = false, keyboardFocus = false;
      let hovering = matchMedia('(hover: hover)').matches && stage.matches(':hover');
      let timer, pendingShot, index = controls.findIndex(el=>el.getAttribute('aria-pressed')==='true');
      for (const control of controls) anticipateShot(control, control, image);
      const describe = chosen => {
        for (const control of controls) control.setAttribute('aria-pressed',String(control === chosen));
        cover.setAttribute('aria-label', chosen.getAttribute('aria-label')+' – Demo starten');
      };
      describe(controls[index]);
      picker.hidden = false;
      // Only cycle stills. The editor always opens on explicit activation.
      const canCycle = () => visible && !hovering && !keyboardFocus && !document.hidden && !limited();
      function stopShot() {
        pendingShot = null;
        picker.removeAttribute('aria-busy');
      }
      function schedule() {
        clearTimeout(timer);
        if (!canCycle()) {
          // A decode begun before a pause must not replace the image after it.
          if (pendingShot?.automatic) stopShot();
          return;
        }
        if (!pendingShot) timer = setTimeout(() => {
          if (canCycle()) selectCover(controls[(index + 1) % controls.length], true);
        }, 5000);
      }
      async function selectCover(chosen, automatic = false) {
        clearTimeout(timer);
        const shot = pendingShot = {automatic};
        const next = prepareShot(chosen, image);
        if (!automatic) next.fetchPriority = 'high';
        feedback.textContent = '';
        picker.setAttribute('aria-busy','true');
        try {
          await decodeShot(next);
          if (pendingShot !== shot || (automatic && !canCycle())) return;
          const changed = image.src !== next.src;
          setShot(image, chosen);
          describe(chosen);
          index = controls.indexOf(chosen);
          chosenCover = chosen.dataset.cover;
          if (changed) image.getAnimations().forEach(animation=>animation.cancel());
          if (changed && !motion.matches) {
            image.animate([{opacity:.7,transform:'translateY(3px)'},{opacity:1,transform:'translateY(-.5px)',offset:.75},
              {opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
          }
        } catch {
          if (pendingShot !== shot) return;
          // Keep the last working image and its matching demo on a failed transfer.
          if (automatic) index = controls.indexOf(chosen);
          else feedback.textContent = 'Vorschau konnte nicht geladen werden. Versuche es erneut.';
        } finally {
          if (pendingShot === shot) {
            stopShot();
            schedule();
          }
        }
      }
      picker.addEventListener('click', event => {
        const chosen = event.target.closest('[data-cover]');
        if (chosen) selectCover(chosen);
      });
      picker.addEventListener('keydown', event => {
        const from = controls.indexOf(event.target);
        if (from < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
        const n = controls.length;
        const key = matchMedia('(width > 850px)').matches
          ? ({ArrowUp:'ArrowLeft',ArrowDown:'ArrowRight'}[event.key] || event.key)
          : event.key;
        const to = {ArrowRight:(from+1)%n, ArrowLeft:(from+n-1)%n, Home:0, End:n-1}[key];
        if (!Number.isInteger(to)) return;
        event.preventDefault();
        controls[to].focus();
        selectCover(controls[to]);
      });
      // The stage includes the space between the preview and the picker. A
      // button focused by a click can stay focused after the pointer leaves.
      stage.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse') return;
        hovering = true;
        schedule();
      });
      stage.addEventListener('pointerleave', event => {
        if (event.pointerType !== 'mouse') return;
        hovering = false;
        schedule();
      });
      stage.addEventListener('pointerdown', event => {
        keyboardFocus = false;
        hovering = event.pointerType === 'mouse';
        schedule();
      });
      stage.addEventListener('focusin', event => {
        keyboardFocus = event.target.matches(':focus-visible');
        schedule();
      });
      stage.addEventListener('keydown', () => {
        keyboardFocus = true;
        schedule();
      }, true);
      stage.addEventListener('focusout', event => {
        if (!stage.contains(event.relatedTarget)) {
          keyboardFocus = false;
          schedule();
        }
      });
      motion.addEventListener('change', () => {
        if (motion.matches) image.getAnimations().forEach(animation=>animation.cancel());
        schedule();
      });
      connection?.addEventListener?.('change', schedule);
      document.addEventListener('visibilitychange', schedule);
      new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .4;
        schedule();
      }, {threshold:.4}).observe(cover);
      cover.addEventListener('click',()=>{
        stopShot();
        schedule();
        if (chosenCover) {
          pending = chosenCover;
          chosenCover = null;
          show();
        }
      });
    }
    examples.addEventListener('click', event => {
      const button = event.target.closest('[data-example]');
      if (!button) return;
      pending = button.dataset.example;
      if (loadingStatus) loading();
      startPreview();
      frame.loading = 'eager';
      show();
    });
    // On the tour, reuse the same editor between chapters. Without JavaScript
    // or when opening in a new tab, the link still points to the actual app.
    for (const link of document.querySelectorAll('.section-tour a[data-tour-app]')) {
      const sample = examples.querySelector('[data-example="'+link.dataset.tourApp+'"]');
      const back = screen.closest('.spotlight-page').querySelector('.spotlight-back');
      if (!sample) continue;
      link.addEventListener('click',event=>{
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        back.href = '#' + link.closest('.product-story').id;
        back.lastChild.textContent = 'Zum Rundgang';
        sample.click();
        location.hash = 'vorschau';
      });
    }
    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || event.origin !== 'null') return;
      if (event.data?.type === 'kulinna:demo' && event.data.state === 'failed') clearLoading();
      if (event.data?.type !== 'kulinna:sample-active') return;
      if (!pending || pending === event.data.area) clearLoading();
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
  const tasks = {
    writer:'Vermerk Aktenvermerk Schreiben Anschreiben Bescheid Einladung Lernzettel Seminararbeit Facharbeit Lebenslauf Textdokument erstellen bearbeiten speichern',
    slides:'Schulreferat Schaubilder Vortrag erstellen',
    data:'Haushaltsplan Kostenübersicht Ausgabenliste Notenspiegel Teilnehmerliste',
    references:'Quellenangabe Quellen prüfen Zitat Literaturrecherche',
    home:'Datei laden vorhandene Datei öffnen',
  };
  const items = [...finder.querySelectorAll('li')].map(item => ({
    item, link: item.querySelector('a'), search: normalize(item.textContent + ' ' + item.dataset.keywords +
      ' ' + (tasks[new URLSearchParams(item.querySelector('a').hash.slice(1)).get('app')] ?? '')),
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
    picture.alt = alt;
    shot.querySelector('strong').textContent = title;
    shot.querySelector('span').textContent = description;
  }
  const stage = dialog.querySelector('.demo-screen');
  const demoImage = stage.querySelector('img');
  const message = dialog.querySelector('.shot-footer span');
  let demo, timer;
  function fitDemo(){
    if(!demo || !stage.clientWidth || !stage.clientHeight)return;
    const scale=Math.min(1,stage.clientWidth/960,stage.clientHeight/600);
    Object.assign(demo.style,{width:Math.floor(stage.clientWidth/scale)+'px',
      height:Math.floor(stage.clientHeight/scale)+'px',transform:'scale('+scale+')'});
  }
  new ResizeObserver(fitDemo).observe(stage);
  function cleanDemo(){
    clearTimeout(timer);
    demo?.remove();
    demo=null;
    demoImage.hidden=false;
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)cleanDemo()});
  function unavailable(){
    cleanDemo();
    message.textContent='Demo gerade nicht verfügbar. Öffne die App direkt.';
  }
  window.addEventListener('message', event=>{
    if(!demo || event.source!==demo.contentWindow || event.origin!=='null' ||
        event.data?.type!=='kulinna:demo' || event.data.area!==demo.dataset.area)return;
    if(event.data.state!=='ready')return unavailable();
    clearTimeout(timer);
    demoImage.hidden=true;
    demo.style.visibility='';
    demo.removeAttribute('aria-busy');
    message.textContent=demo.dataset.description;
    fitDemo();
  });
  const demoSrc=screen?.querySelector('iframe')?.getAttribute('data-src') || screen?.querySelector('iframe')?.getAttribute('src');
  function enlarge(current = finder.querySelector('li[data-current]')) {
    if (!current) return;
    cleanDemo();
    // A previous app must never flash through under the new title.
    const changed = demoImage.getAttribute('src') !== current.dataset.image;
    if (changed) {
      demoImage.style.visibility='hidden';
      demoImage.onload=()=>{ demoImage.style.visibility='' };
      demoImage.onerror=()=>{ demoImage.removeAttribute('src') };
      setShot(demoImage, current);
    }
    dialog.querySelector('strong').textContent = current.dataset.title;
    dialog.querySelector('.shot-footer a').href=current.querySelector('a').href;
    dialog.querySelector('.shot-footer span').textContent=current.dataset.description;
    dialog.showModal();
    if(!demoSrc)return;
    const area=new URLSearchParams(current.querySelector('a').hash.slice(1)).get('app');
    message.textContent='Interaktive Demo wird geladen …';
    demo=document.createElement('iframe');
    demo.setAttribute('sandbox','allow-scripts allow-forms');
    demo.setAttribute('aria-busy','true');
    demo.title=current.dataset.title+' ausprobieren';
    demo.referrerPolicy='no-referrer';
    demo.dataset.area=area;
    demo.dataset.description=current.dataset.description+' Änderungen bleiben in dieser Demo.';
    demo.style.visibility='hidden';
    demo.src=demoSrc+'#demo='+encodeURIComponent(area);
    stage.append(demo);
    fitDemo();
    timer=setTimeout(unavailable,30000);
  }
  shot.querySelector('a').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    enlarge();
  });
  for (const {item} of items) {
    if (!item.dataset.image) continue;
    const link=item.querySelector('a');
    anticipateShot(link, item, demoImage);
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      select(item);
      enlarge();
    });
    const button=item.querySelector('[data-enlarge]');
    button.addEventListener('click',()=>link.click());
  }
  // The tour is independent of the current search. Do not lose a visitor's filter.
  for (const link of document.querySelectorAll('a[data-tour-app]')) {
    const row = items.find(row=>row.link.href === link.href);
    if (!row || !demoSrc) continue;
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event=>{
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      link.focus({preventScroll:true});
      enlarge(row.item);
    });
  }
  for(const card of document.querySelectorAll('[data-shot]')){
    card.addEventListener('click',event=>{
      const row=items.find(r=>r.item.dataset.title===card.dataset.shot);
      if(!row||event.ctrlKey||event.metaKey||event.shiftKey)return;
      event.preventDefault();
      if(row.item.hidden)restore();
      select(row.item);
      enlarge();
    });
  }
  dialog.addEventListener('click',event=>{
    if(event.target===dialog)dialog.close();
  });
  const shelf=finder.querySelector('.store-shelf');
  const prev=finder.querySelector('.shelf-left'), next=finder.querySelector('.shelf-right');
  function edges(){
    prev.hidden=shelf.scrollLeft<=1;
    next.hidden=shelf.scrollLeft+shelf.clientWidth>=shelf.scrollWidth-1;
  }
  for(const [button,direction] of [[prev,-1],[next,1]]){
    button.addEventListener('click',()=>shelf.scrollBy({
      left:direction*shelf.clientWidth*.8,
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    }));
  }
  shelf.addEventListener('scroll',edges,{passive:true});
  new ResizeObserver(edges).observe(shelf);
  let matches = items;
  function filter() {
    const words = normalize(input.value).trim().split(/\s+/)
      .map(word => word === 'schrieben' ? 'schreiben' : word);
    matches = items.filter(({item, search}) => {
      item.hidden = !words.every(word => search.includes(word));
      return !item.hidden;
    });
    requestAnimationFrame(edges);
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
      location.assign(matches[0].link.href);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && matches.length) {
      event.preventDefault();
      const index = matches.findIndex(({link}) => link === event.target);
      const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? matches.length - 1 : index - 1;
      (matches[next]?.link ?? input).focus();
    }
  });
  finder.querySelector('[role=search]').hidden = false;
  finder.querySelector('#finder-help').hidden = false;
  filter();
}

// Keep text and deep links in the document. Defer canvas, examples and listeners
// until the corresponding disclosure opens, then preserve edits across reopens.
const pendingLessons = new WeakMap();
function onLessonOpen(root, initialize) {
  if (!root) return;
  const row = root.closest('.portal-lesson');
  if (!row || row.open) return initialize();
  const summary = row.querySelector('summary');
  function mount() {
    summary.removeEventListener('click', mount);
    row.removeEventListener('toggle', onToggle);
    pendingLessons.delete(row);
    initialize();
  }
  function onToggle() { if (row.open) mount(); }
  pendingLessons.set(row, mount);
  summary.addEventListener('click', mount);
  row.addEventListener('toggle', onToggle);
}

const brand = document.querySelector('.portal-brand-lab');
if (brand) {
  brand.hidden = false;
  document.querySelector('[data-brand-nav]')?.removeAttribute('hidden');
}
onLessonOpen(brand, () => {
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
});

let drawAttendance = () => {};
const chart = document.querySelector('.portal-chart');
onLessonOpen(chart, () => {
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
    if (valid(sources)) drawAttendance(source);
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
});

const plan = document.querySelector('.portal-plan');
onLessonOpen(plan, () => {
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
    remove.append(plan.querySelector('[data-remove104]').content.cloneNode(true));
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
});

const study = document.querySelector('.portal-study');
onLessonOpen(study, () => {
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
});

const gallery = document.querySelector('.portal-gallery');
onLessonOpen(gallery, () => {
  const find = selector => gallery.querySelector(selector);
  const links = [...gallery.querySelectorAll('[data-scene]')];
  const poster = find('img');
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d');
  const play = find('[data-play]');
  const stills = find('[data-stills]');
  const clock = find('[data-clock]');
  const slider = find('[type=range]');
  const speed = find('select');
  const status = find('[role=status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = Number(slider.max);
  const media = new Map();
  let active = links[0], layers = null, position = 0, running = false, frame, lastTime;

  // A single, lazily decoded sprite contains four full-resolution image planes.
  // Compute transforms from the playhead, so seeking and playback agree exactly.
  function layer(index, x=0, y=0, scale=1, angle=0, cx=600, cy=337.5) {
    ctx.save();
    ctx.translate(cx+x,cy+y);
    ctx.scale(scale,scale);
    ctx.rotate(angle);
    ctx.translate(-cx,-cy);
    ctx.drawImage(layers,0,index*675,1200,675,0,0,1200,675);
    ctx.restore();
  }
  function render() {
    slider.value = Math.round(position/50)*50;
    const time = (position/1000).toFixed(1).replace('.',',');
    clock.textContent = time+' / 6,0 s';
    slider.setAttribute('aria-valuetext',time+' Sekunden von 6');
    if (!layers) return;
    const t = position/duration;
    const ease = (1-Math.cos(t*Math.PI))/2;
    ctx.clearRect(0,0,1200,675);
    if (active.dataset.scene === 'abendfahrt') {
      layer(0);
      layer(1,-20*ease,0,1+.04*ease);
      layer(2,340*t,-4*Math.sin(t*8*Math.PI),1,.018*Math.sin(t*6*Math.PI),417,475);
      layer(3,-105*ease,0,1+.2*ease,0,600,675);
    } else if (active.dataset.scene === 'takt') {
      layer(0);
      layer(1,0,0,1,t*2*Math.PI);
      layer(2,0,0,1,-t*2*Math.PI);
      layer(3,0,0,1+.15*Math.pow(Math.sin(12*Math.PI*t),8));
    } else {
      const zoom = 1+1.4*ease;
      // All map planes share the same camera. The caption stays in screen space.
      layer(0,-130*ease,64*ease,zoom,0,730,273);
      layer(1,-130*ease,64*ease,zoom,0,730,273);
      layer(2,-130*ease,64*ease,1+.45*ease,0,730,273);
      layer(3);
    }
    canvas.hidden = false;
    poster.hidden = true;
  }
  function updateControls() {
    play.setAttribute('data-playing',String(running));
    play.querySelector('span').textContent = running ? 'Pause' : stills.checked ?
      'Nächstes Bild' : position === duration ? 'Wiederholen' : 'Abspielen';
    speed.disabled = stills.checked;
  }
  function pause() {
    running = false;
    cancelAnimationFrame(frame);
    updateControls();
  }
  function tick(now) {
    if (!running) return;
    position = Math.min(duration,position + (now-lastTime)*Number(speed.value));
    lastTime = now;
    render();
    if (position === duration) pause();
    else frame = requestAnimationFrame(tick);
  }
  function requestScene() {
    if (layers) {
      render();
      if (running) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
      return;
    }
    const selected = active;
    if (media.has(selected)) return;
    status.textContent = 'Animation wird geladen …';
    const image = new Image();
    media.set(selected,image);
    image.onload = () => {
      if (selected !== active) return;
      layers = image;
      status.textContent = '';
      requestScene();
    };
    image.onerror = () => {
      media.delete(selected);
      if (selected !== active) return;
      pause();
      position=0;
      render();
      status.textContent = 'Die Animation konnte nicht geladen werden. Versuche es erneut.';
    };
    image.src = selected.dataset.media;
  }
  function seek(value) {
    position = value;
    pause();
    render();
    if (!layers && position) requestScene();
  }
  function setStills() {
    pause();
    slider.step = stills.checked ? '1000' : '50';
    if (stills.checked) seek(Math.round(position/1000)*1000);
  }
  for (const link of links) link.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (active === link) return;
    active.removeAttribute('aria-current');
    active = link;
    active.setAttribute('aria-current','true');
    status.textContent = '';
    const cached = media.get(link);
    layers = cached?.naturalWidth ? cached : null;
    poster.src = link.href;
    poster.alt = link.dataset.description;
    canvas.setAttribute('aria-label',poster.alt);
    canvas.hidden = true;
    poster.hidden = false;
    find('[data-scene-text]').textContent = poster.alt;
    const editor = find('[data-scene-editor]');
    editor.href = '/toolkit/studio/#app='+link.dataset.area+'&editor=1';
    editor.querySelector('span').textContent = link.dataset.app+' öffnen';
    seek(0);
  });
  play.addEventListener('click', () => {
    if (running) return pause();
    if (stills.checked) return seek(position === duration ? 0 : position + 1000);
    if (position === duration) position = 0;
    running = true;
    updateControls();
    requestScene();
  });
  slider.addEventListener('input',()=>seek(Number(slider.value)));
  find('[data-rewind]').addEventListener('click',()=>seek(0));
  stills.addEventListener('change',setStills);
  reduced.addEventListener('change',()=>{
    stills.checked = reduced.matches;
    setStills();
  });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause(); });
  new IntersectionObserver(entries=>{
    if (!entries.at(-1).isIntersecting) pause();
  }).observe(find('.portal-player'));
  canvas.setAttribute('aria-label',poster.alt);
  stills.checked = reduced.matches;
  setStills();
  render();
  find('.portal-player').hidden = false;
});

const flowLab = document.querySelector('[data-flow-lab]');
onLessonOpen(flowLab, () => {
  const find = selector => flowLab.querySelector(selector);
  const input = find('textarea');
  const output = find('pre');
  const status = find('[role=status]');
  const run = find('[data-flow-run]');
  const download = find('a[download]');
  const recipes = {
    list: {
      example: 'Mira\n  Tom\n\nMira\nLea',
      help: 'Ein Name pro Zeile. Flow entfernt Leerzeichen an den Zeilenrändern, Leerzeilen und doppelte Einträge.',
      file: 'Helferliste.txt', type: 'text/plain',
      transform(value) {
        const rows = [...new Set(value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
        if (!rows.length) throw Error('Gib mindestens einen Namen ein.');
        return rows.join('\n');
      },
    },
    json: {
      example: 'Name,Schicht\nMira,Aufbau\nTom,Abbau\nLea,Aufbau',
      help: 'Einfache CSV mit Kopfzeile. Trenne die Spalten mit Kommas. Für Felder mit Anführungszeichen öffne Flow.',
      file: 'Schichten.json', type: 'application/json',
      transform(value) {
        if (value.includes('"')) throw Error('Entferne die Anführungszeichen oder öffne Flow.');
        const [keys,...rows] = value.trim().split(/\r?\n/).map(line=>line.split(',').map(cell=>cell.trim()));
        if (keys.length<2 || !keys.every(Boolean) || new Set(keys).size!==keys.length)
          throw Error('Gib mindestens zwei unterschiedliche Spaltennamen an und trenne sie mit Kommas.');
        if (!rows.length) throw Error('Füge unter den Spaltennamen mindestens eine Datenzeile ein.');
        if (keys.length * rows.length > 20000 || rows.length * keys.join('').length > 500000)
          throw Error('Für diese Tabelle ist das Beispiel zu klein. Öffne dafür Flow.');
        return JSON.stringify(rows.map((cells,index)=>{
          if (cells.length!==keys.length) throw Error('Zeile '+(index+2)+' braucht '+keys.length+' Spalten.');
          return Object.fromEntries(keys.map((key,i)=>[key,cells[i]]));
        }),null,2);
      },
    },
  };
  let recipe;
  function clearResult() {
    if (download.href) URL.revokeObjectURL(download.href);
    download.removeAttribute('href');
    download.hidden = run.hidden = output.hidden = true;
    output.textContent = '';
    find('h3').textContent = 'Vorschau';
    status.textContent = 'Prüfe deine Eingabe und gib sie für die Vorschau frei.';
  }
  function selectRecipe(name) {
    recipe = recipes[name];
    for (const button of flowLab.querySelectorAll('[data-recipe]'))
      button.setAttribute('aria-pressed',String(button.dataset.recipe===name));
    input.value = recipe.draft ?? recipe.example;
    find('#flow-help').textContent = recipe.help;
    clearResult();
  }
  for (const button of flowLab.querySelectorAll('[data-recipe]'))
    button.addEventListener('click',()=>selectRecipe(button.dataset.recipe));
  input.addEventListener('input',()=>{
    recipe.draft = input.value;
    clearResult();
  });
  find('[data-flow-reset]').addEventListener('click',()=>{
    input.value = recipe.draft = recipe.example;
    clearResult();
  });
  find('[data-flow-preview]').addEventListener('click',()=>{
    clearResult();
    try {
      output.textContent = recipe.transform(input.value);
      status.textContent = recipe.file+' · '+new Blob([output.textContent]).size+' Byte';
      output.hidden = run.hidden = false;
    } catch (error) {
      status.textContent = error.message;
    }
  });
  run.addEventListener('click',()=>{
    download.href = URL.createObjectURL(new Blob([output.textContent],{type:recipe.type+';charset=utf-8'}));
    download.download = recipe.file;
    download.querySelector('span').textContent = recipe.file+' herunterladen';
    find('h3').textContent = 'Ergebnis';
    status.textContent = 'Die Datei ist bereit zum Download.';
    download.hidden = false;
    run.hidden = true;
    download.focus();
  });
  selectRecipe('list');
  flowLab.hidden = false;
});

const team = document.querySelector('.portal-team');
if (team) {
  const read = team.querySelector('[data-team-read]');
  const hide = team.querySelector('[data-team-hide]');
  const status = team.querySelector('[role=status]');
  const panel = team.querySelector('#team-status');
  const device = panel.querySelector('code');
  const list = panel.querySelector('ul');
  const key = 'kt-team74-status';
  const hex = /^[a-f0-9]{64}$/i;
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  const matches = (pattern,value)=>typeof value==='string' && pattern.test(value);
  const fingerprint = value=>value.match(/.{8}/g).join(' ');
  function valid(data) {
    return matches(hex,data?.device) && Number.isSafeInteger(data.updated) && data.updated>0 &&
      Number.isFinite(new Date(data.updated).getTime()) &&
      Number.isSafeInteger(data.projects) && data.projects>=0 &&
      Array.isArray(data.grants) && data.grants.every(grant=>
        matches(uuid,grant?.id) && matches(hex,grant.device) && matches(uuid,grant.project) &&
        ['read','edit'].includes(grant.role));
  }
  function clearStatus() {
    panel.hidden = hide.hidden = true;
    list.replaceChildren();
    device.textContent = status.textContent = '';
    read.querySelector('span').textContent = 'Lokal prüfen';
  }
  function addGrant(grant) {
    const row = document.createElement('li');
    const role = document.createElement('strong');
    role.textContent = grant.role==='edit' ? 'Bearbeiten' : 'Lesen';
    const target = document.createElement('code');
    target.textContent = fingerprint(grant.device);
    const id = document.createElement('small');
    id.textContent = 'Freigabe '+grant.id;
    const project = document.createElement('small');
    project.textContent = 'Projekt '+grant.project;
    const link = document.createElement('a');
    link.textContent = 'Widerruf in Team';
    link.setAttribute('aria-label','Widerruf in Team für Freigabe '+grant.id);
    // Keep the project identifier in the fragment. No device or grant ID leaves the page.
    link.href = '/toolkit/studio/#app=team&id='+grant.project;
    row.append(role,target,id,project,link);
    list.append(row);
  }
  read.hidden = false;
  read.addEventListener('click',event=>{
    if (!event.isTrusted) return;
    clearStatus();
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch {
      status.textContent = 'Der Browser blockiert den lokalen Speicher. Prüfe die Website-Einstellungen.';
      return;
    }
    if (raw===null) {
      status.textContent = 'Noch kein Team-Status in diesem Browserprofil. Öffne Team hier und prüfe dann erneut.';
      return;
    }
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    if (!valid(data)) {
      status.textContent = 'Der lokale Stand ist unvollständig. Öffne Team und prüfe danach erneut.';
      return;
    }
    const updated = new Date(data.updated).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'medium'});
    status.textContent = 'Lokaler Stand vom '+updated+' · '+data.projects+(data.projects===1?' Projekt':' Projekte')+
      ' · '+data.grants.length+(data.grants.length===1?' aktive Freigabe':' aktive Freigaben');
    device.textContent = fingerprint(data.device);
    data.grants.forEach(addGrant);
    panel.hidden = hide.hidden = false;
    read.querySelector('span').textContent = 'Erneut prüfen';
  });
  hide.addEventListener('click',()=>{ clearStatus(); read.focus(); });
  window.addEventListener('pagehide',clearStatus);
  window.addEventListener('storage',event=>{
    if (!panel.hidden && (event.key===key || event.key===null)) {
      clearStatus();
      status.textContent = 'Der lokale Stand hat sich geändert. Prüfe ihn erneut.';
    }
  });
}

// Preserve existing chapter bookmarks after moving the long tour off the homepage.
if (location.pathname==='/') {
  const followChapter = () => {
    if (/^#tour-(write|present|data|references)$/.test(location.hash))
      location.replace('/toolkit/rundgang/'+location.hash);
  };
  followChapter();
  window.addEventListener('hashchange',followChapter);
}

// A direct link may target a lesson that only becomes available after setup.
function revealLesson() {
  const section = document.getElementById(location.hash.slice(1));
  const detail = section?.closest('.spotlight-page');
  if (detail && section.parentElement === detail) {
    // Keep the return link visible, including on direct links to short examples.
    detail.tabIndex = -1;
    detail.focus({preventScroll:true});
    detail.scrollIntoView({block:'start',behavior:'instant'});
  }
  const lesson = section?.closest('.portal-lesson');
  if (lesson) {
    lesson.open = true;
    pendingLessons.get(lesson)?.();
    section.scrollIntoView();
  }
}
if (document.querySelector('.portal-lessons')) {
  revealLesson();
  window.addEventListener('hashchange', revealLesson);
}

const helpQuery = document.getElementById('help-query89');
if (helpQuery) {
  const output = document.getElementById('help-results89');
  const topics = [...document.querySelectorAll('.portal-help[id],.portal-lesson[id]')].map(section => ({
    section, title: section.querySelector('summary').textContent.trim(),
    text: section.textContent.toLocaleLowerCase('de')
  }));
  helpQuery.hidden = false;
  helpQuery.addEventListener('input', () => {
    output.replaceChildren();
    const term = helpQuery.value.toLocaleLowerCase('de').trim();
    if (!term) return;
    const words = term.split(/\s+/);
    for (const {section,title,text} of topics) {
      if (!words.every(word => text.includes(word))) continue;
      const link = document.createElement('a');
      link.href = '#' + section.id;
      link.textContent = title;
      link.onclick = () => { section.open = true; section.querySelector('summary').focus(); };
      output.append(link);
    }
    if (!output.childElementCount) output.textContent = 'Kein Treffer. Probiere „ZIP“ oder „Tabelle“.';
  });
  const reveal = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('details.portal-help')) target.open = true;
  };
  reveal();
  window.addEventListener('hashchange', reveal);
}

for (const demo of document.querySelectorAll('.timing-demo')) {
  const slide = demo.querySelector('.timing-slide');
  const bars = [...slide.querySelectorAll('[hidden]')];
  const status = demo.querySelector('[role=status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = demo.querySelector('[data-still104]');
  const auto = demo.querySelector('[data-auto104]');
  const labels = [...auto.querySelectorAll('span')];
  const tempo = demo.querySelector('.tempo112');
  let gap = Number(tempo.querySelector('[aria-pressed=true]').dataset.gap112);
  let announce;
  const report = count => {status.textContent = count + ' von 2 · ' + bars[count-1].textContent};
  let step = 0;
  let paused = false;
  const active = new Set();
  function controls() {
    clearTimeout(announce);
    if (!active.size) paused = false;
    // The second animation is scheduled immediately. Announce it only when its bar appears.
    if (step === bars.length) {
      const second = [...active].find(effect=>effect.effect.target===bars[1]);
      const remaining = second ? second.effect.getTiming().delay - second.currentTime : 0;
      if (remaining <= 0) report(2);
      else if (!paused) announce=setTimeout(()=>report(2),remaining);
    }
    const index = !active.size ? 0 : paused ? 2 : 1;
    labels.forEach((label,i)=>label.hidden = i!==index);
    const action = paused ? 'fortsetzen' : step < bars.length ? (step ? 'Juni' : 'Mai') + ' einblenden'
      : active.size ? 'anhalten' : 'von vorn beginnen';
    slide.setAttribute('aria-label','Umsatz im Frühjahr, '+action);
  }
  function stop() {
    for (const effect of active) effect.cancel();
    active.clear();
    paused = false;
    controls();
  }
  function resetSlide() {
    step = 0;
    stop();
    for (const bar of bars) bar.hidden = true;
    status.textContent = '0 von 2';
  }
  function advance(delay=0) {
    const bar = bars[step++];
    bar.hidden = false;
    if (step===1) report(1);
    if (!still.checked && bar.animate) {
      // Reveal from the chart origin. Moving the entire bar used to clip its label.
      const effect = bar.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],
        {duration:1250,delay,easing:'cubic-bezier(.22,.62,.34,1)',fill:'backwards'});
      active.add(effect);
      effect.onfinish = () => {active.delete(effect);controls()};
    }
    controls();
  }
  function playing(value) {
    paused = !value;
    for (const effect of active) value ? effect.play() : effect.pause();
    controls();
  }
  demo.querySelector('[data-replay]').addEventListener('click', resetSlide);
  slide.addEventListener('click', () => {
    if (paused) return playing(true);
    if (step === bars.length && active.size) return playing(false);
    if (step === bars.length) resetSlide();
    advance();
  });
  auto.addEventListener('click',()=>{
    if (active.size) return playing(paused);
    resetSlide();
    advance();
    advance(gap);
  });
  tempo.hidden=false;
  for (const choice of tempo.querySelectorAll('button')) choice.addEventListener('click',()=>{
    if (gap===Number(choice.dataset.gap112)) return;
    resetSlide();
    gap=Number(choice.dataset.gap112);
    for (const option of tempo.querySelectorAll('button')) option.setAttribute('aria-pressed',String(option===choice));
  });
  still.checked = reduced.matches;
  still.addEventListener('change',stop);
  reduced.addEventListener('change',()=>{ still.checked = reduced.matches; stop(); });
  // Hash navigation keeps the same document. Never carry a paused or completed
  // presentation into a fresh visit, or play the overlap in a background tab.
  window.addEventListener('hashchange',()=>{
    if (step && !demo.contains(document.querySelector(':target'))) resetSlide();
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && active.size && !paused) playing(false);
  });
  demo.querySelector('.cue-actions104').hidden = still.parentElement.hidden = false;
  controls();
}

for (const sheet of document.querySelectorAll('.calc93-sheet')) {
  const count = sheet.querySelector('#count93');
  const price = sheet.querySelector('#price93');
  const rate = sheet.querySelector('#rate93');
  const totals = sheet.querySelector('#totals93');
  const error = sheet.querySelector('#error93');
  const euro = new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
  const money = cents => euro.format(cents / 100);
  const sale = sheet.querySelector('#sale102');
  const comparison = sheet.querySelector('#compare102');
  const cents = field => {
    const match = /^(\d{1,5})(?:[,.](\d{1,2}))?$/.exec(field.value.trim());
    field.setAttribute('aria-invalid', String(!match));
    return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2,'0')) : null;
  };
  const decimal = value => (value / 100).toFixed(2).replace('.',',');
  // Price and tax stay in integer cents. The wrong per-card value is only
  // used in the example, never in the totals or downloaded data.
  function calculate() {
    const quantity = count.value.trim();
    const invalid = !/^\d{1,6}$/.test(quantity) || Number(quantity) === 0;
    const unit = cents(price), sold = cents(sale);
    count.setAttribute('aria-invalid', String(invalid));
    comparison.hidden = totals.hidden = invalid || unit===null || sold===null;
    error.hidden = !totals.hidden;
    if (totals.hidden) {
      error.textContent = invalid ? 'Gib eine Stückzahl von 1 bis 999.999 ein.' :
        'Gib für den '+(unit===null?'Druck':'Verkauf')+' einen Preis von 0 bis 99.999,99 € mit höchstens zwei Nachkommastellen ein.';
      return;
    }
    const n = Number(quantity), net = n * unit, income = n * sold;
    const vatOn = value => Math.floor((value * Number(rate.value) + 50) / 100);
    const tax = vatOn(net), roundedEarly = n * vatOn(unit);
    const [formula,vat] = totals.querySelectorAll('dt');
    const [subtotal,amount,total] = totals.querySelectorAll('dd');
    formula.textContent = n.toLocaleString('de-DE') + ' × ' + money(unit);
    vat.textContent = rate.value + ' % auf ' + money(net);
    subtotal.textContent = money(net);
    amount.textContent = money(tax);
    total.textContent = money(net + tax);
    sheet.querySelector('#sales102').textContent = money(income);
    sheet.querySelector('#cost102').textContent = money(net);
    sheet.querySelector('#delta102').textContent = money(income - net);
    sheet.querySelector('#round102').textContent = roundedEarly===tax
      ? 'Hier ergibt sich kein Rundungsunterschied. Probiere 120 Karten zu 1,35 € Druckkosten und 19 % Umsatzsteuer.'
      : 'Wer die Steuer für jede Karte vorab rundet, kommt auf '+money(roundedEarly)+'. Auf die gesamte Druckposition fallen '+money(tax)+' an. Das sind '+money(Math.abs(roundedEarly-tax))+(roundedEarly>tax?' weniger.':' mehr.');
    const row = (label,value) => [label,n,decimal(value),decimal(n*value),rate.value,decimal(vatOn(n*value)),decimal(n*value+vatOn(n*value))];
    return [['Position','Stückzahl','Einzelpreis netto EUR','Netto EUR','Steuer %','Steuer EUR','Brutto EUR'],
      row('Druckkosten',unit), row('Einnahmen',sold),['Differenz','','',decimal(income-net),'',decimal(vatOn(income)-tax),decimal(income-net+vatOn(income)-tax)]];
  }
  sheet.querySelector('#save102').addEventListener('click',()=>{
    const rows = calculate();
    if (!rows) return;
    const csv = '\ufeff' + rows.map(row=>row.join(';')).join('\r\n')+'\r\n';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    link.download='Sternwarte-Druckvergleich.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  sheet.addEventListener('input',calculate);
  calculate();
}

for (const demo of document.querySelectorAll('#sternwarte94')) {
  const note = demo.querySelector('#text94');
  const linked = demo.querySelector('#linked94');
  const targets = demo.querySelectorAll('[data-card94],[data-step94]');
  const status = demo.querySelector('[role=status]');
  const copy = demo.querySelector('[data-copy105]');
  const current = demo.querySelector('[data-linked105]');
  const label = demo.querySelector('[data-mode105]');
  const freeze = demo.querySelector('[data-freeze105]');
  const trial = 'Für den barrierefreien Zugang den Seiteneingang markieren';
  copy.textContent = note.defaultValue;
  demo.querySelector('.compare105').hidden = false;
  function sync() {
    const source = note.value.trim() || 'Noch keine Aufgabe';
    if (linked.checked) for (const target of targets) target.textContent = source;
    current.textContent = targets[0].textContent;
    label.textContent = linked.checked ? 'Verknüpfte Karte' : 'Getrennte Karte';
    current.toggleAttribute('data-changed', current.textContent !== copy.textContent);
    freeze.disabled = source === copy.textContent;
  }
  demo.querySelector('[data-edit105]').addEventListener('click', () => {
    note.value = note.value === trial ? note.defaultValue : trial;
    sync();
    status.textContent = linked.checked ? 'Karte und Flow zeigen den geänderten Text. Die Kopie bleibt erhalten.' : 'Nur die Notiz wurde geändert.';
  });
  freeze.addEventListener('click', () => {
    copy.textContent = note.value.trim() || 'Noch keine Aufgabe';
    sync();
    status.textContent = 'Kopie durch den aktuellen Stand der Notiz ersetzt.';
  });
  function changeMode() {
    sync();
    status.textContent = linked.checked
      ? 'Karte und Schritt folgen der Notiz. Die App-Links öffnen deine eigene Arbeitsfläche.'
      : 'Karte und Schritt behalten ihre Kopie. Du kannst die Notiz jetzt unabhängig ändern.';
  }
  note.readOnly = false;
  demo.querySelector('.project-controls94').hidden = false;
  note.addEventListener('input', sync);
  linked.addEventListener('change', changeMode);
  demo.querySelector('[data-reset94]').addEventListener('click', () => {
    note.value = note.defaultValue;
    copy.textContent = note.defaultValue;
    linked.checked = true;
    changeMode();
    note.focus({preventScroll:true});
  });
  changeMode();
}

// Keep both ends of this PDF annotation on screen when possible. The links
// also work without scripts and allow direct navigation to either endpoint.
for (const demo of document.querySelectorAll('#kommentare92')) {
  const page = demo.querySelector('img');
  const mark = demo.querySelector('#treffpunkt100');
  const note = demo.querySelector('#frage100');
  if (!mark || !note || !page) continue;
  function fallback() {
    page.hidden = true;
    demo.classList.add('review-text100');
  }
  page.addEventListener('error', fallback, {once:true});
  if (page.complete && !page.naturalWidth) fallback();
  function visit(target) {
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest', behavior:'instant'});
  }
  for (const [source, target] of [[mark, note], [note, mark]]) {
    source.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return;
      event.preventDefault();
      visit(target);
    });
  }
}

for (const example of document.querySelectorAll('#vorlage95')) {
  const stage = example.querySelector('.stage95');
  const controls = example.querySelector('[role=group]');
  const choices = controls.querySelectorAll('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function stop() {
    stage.getAnimations({subtree:true}).forEach(animation => animation.cancel());
  }
  reduced.addEventListener('change',stop);
  controls.hidden = false;
  const surfaces = example.querySelector('[data-surfaces]');
  surfaces.hidden = false;
  for (const choice of surfaces.querySelectorAll('button')) choice.addEventListener('click', () => {
    stage.dataset.surface = choice.dataset.surface;
    for (const item of surfaces.querySelectorAll('button')) item.setAttribute('aria-pressed',String(item===choice));
    play();
  });
  for (const choice of choices) choice.addEventListener('click', () => {
    for (const item of choices) item.setAttribute('aria-pressed',String(item===choice));
    stage.dataset.current = choice.getAttribute('aria-controls');
    play();
  });
  function play() {
    stop();
    if (reduced.matches || stage.dataset.surface === 'print' || stage.dataset.current !== 'film95') return;
    const film = stage.querySelector('#film95');
    film.querySelector('[data-drift95]').animate([{transform:'translateX(42px)'},{transform:'translateX(0)'}],{duration:2800,easing:'ease-out'});
    film.querySelector('[data-rise95]').animate(
      [{transform:'translateY(180px)'},{transform:'translateY(186px)',offset:.08},{transform:'translateY(-5px)',offset:.84},{transform:'translateY(0)'}],
      {duration:1850,easing:'ease-in-out'});
    film.querySelector('[data-title95]').animate([{opacity:0},{opacity:1}],{delay:250,duration:650,fill:'backwards'});
  }
}

for (const guide of document.querySelectorAll('#formate96')) {
  const input = guide.querySelector('input');
  const status = guide.querySelector('[role=status]');
  const terms = value => value.toLocaleLowerCase('de').replace(/\./g,'').trim();
  const formats = Array.from(guide.querySelectorAll('details,#pptx104'), row => ({
    row, keywords:terms(row.textContent), expanded:row.open
  }));
  function filter() {
    const words = terms(input.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const {row,keywords} of formats) {
      row.hidden = !words.every(word=>keywords.includes(word));
      if (!row.hidden) count++;
    }
    for (const item of formats) {
      if (item.row.tagName==='DETAILS') item.row.open = words.length ? count===1 && !item.row.hidden : item.expanded;
    }
    status.textContent = count ? count===1?'1 Format':count+' Formate' : 'Kein Treffer. Probiere „PDF“ oder „Tabelle“.';
  }
  for(const item of formats) item.row.addEventListener('toggle',()=>{
    if(!terms(input.value)) item.expanded = item.row.open;
  });
  document.querySelector('.timing-demo a[href="#pptx104"]')?.addEventListener('click',()=>{
    if (guide.querySelector('#pptx104').hidden) { input.value = ''; filter(); }
  });
  input.addEventListener('input',filter);
  guide.querySelector('.filter96').hidden = false;
  filter();
}

for (const projects of document.querySelectorAll('#projekte97')) {
  const chooser = projects.querySelector('.choose97');
  const choices = [...chooser.querySelectorAll('button')];
  const panels = [...projects.querySelectorAll('.case97')];
  const money = cents => (cents / 100).toFixed(2).replace('.',',');
  const trial = projects.querySelector('.trial107');
  const consent = trial.querySelector('[data-consent107]');
  const report = trial.querySelector('[data-report107]');
  const progress = trial.querySelector('[data-progress107]');
  const records = new Map();
  let active = false;
  function refreshTrial() {
    report.hidden = !records.size;
    progress.textContent = !active ? '' : records.size
      ? Array.from(records.values(), row => row[0]+' · '+row[1]+' s · '+row[2]+(row[2]===1?' Hinweis':' Hinweise')+' · '+row[3]+(row[3]===1?' Fehlklick':' Fehlklicks')).join('\n')
      : 'Test aktiv. Öffne eine Aufgabe und exportiere dein Ergebnis.';
  }
  consent.addEventListener('click', () => {
    active = !active;
    records.clear();
    consent.textContent = active ? 'Test beenden und Messwerte löschen' : 'Ich stimme zu und starte den Test';
    paths.forEach(select => select(!select.panel.hidden, true));
    refreshTrial();
  });
  report.addEventListener('click', () => {
    const rows = ['Aufgabe;Sekunden;Hinweise;Fehlklicks', ...Array.from(records.values(), row => row.join(';'))];
    const a = document.createElement('a');
    a.download = 'Bedienungstest.csv';
    a.href = URL.createObjectURL(new Blob(['\uFEFF'+rows.join('\r\n')], {type:'text/csv;charset=utf-8'}));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  });
  trial.hidden = false;
  // Each project owns its inputs and timing. Taking another path pauses its timer.
  function createPath(button, index) {
    const panel = panels[index];
    const [one,two] = panel.querySelectorAll('input,textarea');
    const metrics = panel.querySelector('.metrics97 p');
    const paper = panel.querySelector('.paper97 div');
    const warning = panel.querySelector('[role=alert]');
    const status = panel.querySelector('[role=status]');
    const save = panel.querySelector('[data-export97]');
    let start = null, elapsed = 0, misses = 0, hints = 0;
    const measuring = () => active && !records.has(index);
    const syncClock = () => {
      const now = performance.now();
      if (start !== null) elapsed += now-start;
      start = measuring() && !panel.hidden && !document.hidden && panel.getClientRects().length ? now : null;
    };
    // A return to the exercise plan hides the whole section, not the inner panel.
    window.addEventListener('hashchange', syncClock);
    document.addEventListener('visibilitychange', syncClock);
    function preview() {
      const a = one.value.trim(), b = two.value.trim();
      const price = /^(\d{1,5})(?:[,.](\d{1,2}))?$/.exec(b);
      const invalidA = index === 2 ? !/^[1-9]\d{0,5}$/.test(a) : !a;
      const invalidB = index === 2 ? !price : !b;
      one.setAttribute('aria-invalid', String(invalidA));
      two.setAttribute('aria-invalid', String(invalidB));
      warning.hidden = !(invalidA || invalidB);
      save.disabled = !warning.hidden;
      paper.parentNode.hidden = !warning.hidden;
      if (!warning.hidden) {
        warning.textContent = index !== 2 ? 'Fülle beide Felder aus.' : invalidA
          ? 'Gib eine Anzahl von 1 bis 999.999 ein.' : 'Gib einen Preis bis 99.999,99 € mit höchstens zwei Nachkommastellen ein.';
        return;
      }
      if (index === 0) {
        paper.textContent = `Liebe Klasse ${a},\n\nam 12. September besuchen wir die Sternwarte. Wir treffen uns um 19.45 Uhr am folgenden Ort.\n\n${b}\n\nUm 20 Uhr beginnt die Führung unter der Kuppel.`;
        return ['Klassenbesuch.txt','text/plain',paper.textContent+'\n'];
      }
      if (index === 1) {
        paper.textContent = `Platon, Politeia · Buch VII, 514a–516b\n\n${a}\n\nFrage fürs Seminar\n${b}`;
        // Keep typed markup literal if opened in a Markdown renderer.
        const literal = s => s.replace(/\s+/g," ").replace(/[&]/g,'&amp;').replace(/</g,'&lt;').replace(/[\\`*{}[\]()#+.!_~|>\-]/g,'\\$&');
        return ['Lesekarte.md','text/markdown',`# Platons Höhlengleichnis\n\nPlaton, Politeia · Buch VII, 514a–516b\n\n${literal(a)}\n\n## Frage fürs Seminar\n\n${literal(b)}\n`];
      }
      const unit = Number(price[1])*100 + Number((price[2]||'').padEnd(2,'0'));
      const print = Number(a)*unit;
      const rest = 30000-print-2500;
      paper.textContent = `Budget · 300,00 €\n\n${a} × ${money(unit)} € Druck\nVersand · 25,00 €\nGesamt · ${money(print+2500)} €\n\n${rest<0?'Überschreitung':'Übrig'} · ${money(Math.abs(rest))} €`;
      paper.classList.toggle('over97',rest<0);
      return ['Kostenplan.csv','text/csv',`\uFEFFPosten;Anzahl;Einzelpreis EUR;Betrag EUR\r\nBudget;;;300,00\r\nDruck;${a};${money(unit)};${money(print)}\r\nVersand;1;25,00;25,00\r\nGesamt;;;${money(print+2500)}\r\nRest;;;${money(rest)}\r\n`];
    }
    const counts = () => `${misses} Fehlklick${misses===1?'':'s'} · ${hints} Hinweis${hints===1?'':'e'}`;
    const count = () => {metrics.textContent = counts()};
    panel.addEventListener('input', () => {preview(); status.textContent=''; if (measuring()) count()});
    panel.querySelector('details').addEventListener('toggle', e => {if (measuring() && e.target.open) {hints++; count()}});
    panel.querySelector('[data-miss97]').addEventListener('click', () => {if (measuring()) {misses++; count()}});
    save.addEventListener('click', () => {
      const result = preview();
      if (!result) return;
      const [name,type,data] = result;
      const anchor = document.createElement('a');
      anchor.download = name;
      anchor.href = URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));
      anchor.click();
      setTimeout(()=>URL.revokeObjectURL(anchor.href),60000);
      status.textContent = `${name} an den Browser übergeben.`;
      if (!measuring()) return;
      syncClock();
      start = null;
      const seconds = (elapsed/1000).toFixed(1).replace('.',',');
      records.set(index, [['Schule','Studium','Verwaltung'][index], seconds, hints, misses]);
      metrics.textContent = seconds+' s · '+counts();
      panel.querySelector('[data-miss97]').hidden = true;
      status.textContent += ' Messung abgeschlossen. Deine Werte stehen unter „Freiwilliger Bedienungstest“.';
      refreshTrial();
    });
    const select = (selected, reset = false) => {
      if (reset) {
        start = null;
        elapsed = misses = hints = 0;
        metrics.textContent = 'Zeit und Hilfen siehst du nach dem Export.';
        panel.querySelector('[data-miss97]').hidden = false;
        status.textContent = '';
      }
      panel.querySelector('.metrics97').hidden = !active;
      if (panel.hidden && selected) preview();
      panel.hidden = !selected;
      syncClock();
      button.setAttribute('aria-expanded', String(selected));
    };
    return Object.assign(select,{panel});
  }
  const paths = [];
  choices.forEach((button,i) => button.addEventListener('click', () => {
    const opening = panels[i].hidden;
    paths[i] ??= createPath(button, i);
    paths.forEach((select,j) => select(opening && j===i));
  }));
  chooser.hidden = false;
}

for (const guide of document.querySelectorAll('#umzug106')) {
  const picker = guide.querySelector('.picker106');
  const buttons = [...picker.querySelectorAll('button')];
  const status = guide.querySelector('[role=status]');
  const select = current => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed',String(current===button));
      document.getElementById(button.getAttribute('aria-controls')).hidden = current!==button;
    }
    status.textContent = current === buttons[0]
      ? 'Ein Projektpaket ergänzt deine Ablage als Kopie. Bewahre die unverschlüsselte Datei geschützt auf.'
      : 'Das Profil ist unverschlüsselt. Sichere den Zielstand vor dem Ersetzen und schließe dort weitere Toolkit-Fenster.';
  };
  picker.hidden = false;
  buttons.forEach(button => button.addEventListener('click',()=>select(button)));
  select(buttons[0]);
}
const styleTour = document.querySelector('.look-tour');
if (styleTour && document.querySelector('#marke:not([hidden])')) {
  styleTour.querySelector('a[href="#marke"]').hidden = false;
}

// The tour shows the source even when the exercise freezes its own snapshot.
// Keep partially typed numbers local until they are valid.
const attendanceEditor = document.getElementById('night-guests');
if (attendanceEditor && chart) {
  const editor = attendanceEditor;
  const panel = editor.closest('.night-input');
  const sources = [...chart.querySelectorAll('.portal-counts input')];
  const cells = [...panel.querySelectorAll('[data-guests]')];
  const note = panel.querySelector('#night-note');
  const hint = note.textContent;
  const slide = panel.closest('.night-example').querySelector('.night-poster');
  const plot = slide.querySelector('.night-chart');
  const slider = panel.querySelector('#night-slider');
  const meter = panel.querySelector('.night-meter');
  const [low,,high] = panel.querySelector('.night-range').children;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let valueTransition;
  const capacity = Number(editor.max);
  const metrics = [
    {max:capacity, step:1, unit:'Gäste', read:n=>n, guests:n=>n},
    {max:capacity, step:1, unit:'freie Plätze', read:n=>capacity-n, guests:n=>capacity-n},
    {max:100, step:100/capacity, unit:'%', read:n=>n*100/capacity, guests:n=>n*capacity/100}
  ];
  const format = n => String(n).replace('.',',');
  const rows = cells.map((cell,i)=>{
    const row = cell.closest('tr');
    const bar = plot.children[i];
    bar.querySelector('button').addEventListener('click',()=>{
      cell.focus();
      cell.select();
    });
    return {row,fields:[cell,row.querySelector('[data-free]'),row.querySelector('[data-occupancy]')],ink:bar.querySelector('i'),count:bar.querySelector('span')};
  });
  const snapshot = sources.map(source=>Number(source.defaultValue));
  let active = 0, column = 0, editing;
  cells[0].setAttribute('data-current','');

  // Change the scale on the same native range. It never loses focus or moves.
  function showSelection(count) {
    const metric = metrics[column];
    const value = metric.read(count);
    const text = format(value);
    if (editor !== editing && editor.value !== text) editor.value = text;
    if (slider.valueAsNumber !== value) slider.value = value;
    const unit=value===1 ? ['Gast','freier Platz','%'][column] : metric.unit;
    slider.setAttribute('aria-valuetext',text+' '+unit);
    meter.style.setProperty('--filled',100*value/metric.max+'%');
  }

  drawAttendance = values => {
    rows.forEach(({fields,ink,count},i)=>{
      const value = snapshot[i] = values[i];
      fields.forEach((field,j)=>{
        const text=format(metrics[j].read(value));
        if (field!==editing && field.value!==text) field.value=text;
      });
      if (i===active) showSelection(value);
      if (count.textContent!==String(value)) {
        ink.style.setProperty('--fraction',value/capacity);
        const before = count.textContent;
        count.textContent = value;
        window.KulinnaFall129?.(count,before,value);
      }
    });
  };
  const refresh = () => drawAttendance(sources.map((el,i)=>el.validity.valid ? el.valueAsNumber : snapshot[i]));

  function selectCell(i,j) {
    if (active===i && column===j) return;
    rows[active].fields[column].removeAttribute('data-current');
    rows[active].row.removeAttribute('data-active');
    active=i;
    column=j;
    const field=rows[i].fields[j];
    rows[i].row.setAttribute('data-active','');
    field.setAttribute('data-current','');
    const metric=metrics[j], percent=j===2;
    editor.labels[0].textContent=field.getAttribute('aria-label').replace(/ in Prozent$/,'');
    editor.nextElementSibling.hidden=!percent;
    editor.type=field.type;
    editor.inputMode=field.inputMode;
    editor.step=slider.step=metric.step;
    editor.max=slider.max=metric.max;
    low.textContent=percent?'0 %':'0';
    high.textContent=percent?'100 %':String(capacity);
    slider.setAttribute('aria-controls',field.id);
    meter.toggleAttribute('data-switch',true);
    showSelection(snapshot[i]);
    // Guests and occupancy have equal proportions. The change of unit should
    // still be visible even when the thumb is already in its final position.
    valueTransition?.cancel();
    if (!reduced.matches) valueTransition=editor.parentElement.animate(
      [{opacity:.72},{opacity:1}],{duration:200,easing:'ease-out'});
  }
  function changeGuests(i,value,field) {
    meter.removeAttribute('data-switch');
    valueTransition?.cancel();
    editing=field;
    sources[i].value = value;
    sources[i].dispatchEvent(new Event('input'));
    if (chart.querySelector('[data-chart-demo]').hidden || sources.some(el=>!el.validity.valid)) refresh();
    editing=undefined;
  }
  slider.disabled = false;
  slider.addEventListener('pointerdown',()=>meter.removeAttribute('data-switch'));
  slider.addEventListener('input', () => {
    // A touch on the rail may precede blur on the edited cell.
    for (const field of [editor,rows[active].fields[column]]) {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    }
    if (note.textContent !== hint) note.textContent = hint;
    changeGuests(active,metrics[column].guests(slider.valueAsNumber));
  });
  panel.addEventListener('focusin',()=>plot.classList.remove('chart-waiting','chart-arrived'));

  // The large editor and the slider both edit the selected column. Only guest
  // counts are persisted in the linked example, including when a slide is frozen.
  function bindField(field,index,j) {
    const select=()=>{if(field!==editor)selectCell(index,j)};
    field.disabled=false;
    field.addEventListener('focus',select);
    field.addEventListener('keydown',event=>{
      if(event.key!=='Enter'||event.isComposing||field===editor)return;
      event.preventDefault();
      if(!field.validity.valid)return;
      const next=rows[(index+(event.shiftKey?-1:1)+rows.length)%rows.length].fields[j];
      next.focus();
      next.select();
    });
    field.addEventListener('input',()=>{
      select();
      const metric=metrics[column];
      let value=field.valueAsNumber;
      if(column===2){
        const text=field.value.trim().replace(/\s*%$/,'').replace(',','.');
        value=Number(text);
        const valid=/^\d+(?:\.\d+)?$/.test(text) && Number.isInteger(metric.guests(value)) && value>=0 && value<=metric.max;
        field.setCustomValidity(valid?'':'Gib 0 bis 100 % in Schritten von 0,5 Prozentpunkten ein.');
      }
      if(!field.validity.valid){
        field.setAttribute('aria-invalid','true');
        note.textContent=column===2?field.validationMessage:'Gib eine ganze Zahl von 0 bis 200 ein.';
        return;
      }
      field.removeAttribute('aria-invalid');
      if(note.textContent!==hint)note.textContent=hint;
      changeGuests(active,metric.guests(value),field);
    });
    field.addEventListener('blur',()=>{
      field.value=format(metrics[j??column].read(snapshot[index??active]));
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
      if(note.textContent!==hint)note.textContent=hint;
    });
  }
  bindField(editor);
  rows.forEach(({row,fields},i)=>{
    fields.forEach((field,j)=>bindField(field,i,j));
    row.addEventListener('click',event=>{if(!event.target.closest('input'))selectCell(i,0)});
  });
  refresh();
}

if (matchMedia('(prefers-reduced-motion:no-preference)').matches) {
  const showOnce = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('tour-arrived');
      showOnce.unobserve(target);
    }
  },{threshold:.18});
  document.querySelectorAll('.tour-visual').forEach(element=>showOnce.observe(element));
  // Start the bars when the chart itself enters the viewport.
  const bars = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      const target = entry.target;
      if (entry.intersectionRatio >= .45) {
        target.classList.remove('chart-waiting');
        if (!target.closest('.night-example')?.matches(':focus-within')) target.classList.add('chart-arrived');
        if (target.classList.contains('night-chart')) bars.unobserve(target);
      } else if (!entry.isIntersecting) {
        target.classList.remove('chart-arrived');
        target.classList.add('chart-waiting');
      }
    }
  },{threshold:[0,.45]});
  document.querySelectorAll('.tour-bars, .night-chart').forEach(element=>{
    element.classList.add('chart-waiting');
    bars.observe(element);
  });
}

// Keep each real textarea mounted to preserve its cursor, selection and undo stack.
const pairDemo = document.getElementById('dokumentenpaar');
if (pairDemo) {
  const toolbar = pairDemo.querySelector('.pair-switch');
  const buttons = [...toolbar.querySelectorAll('button')];
  const fields = buttons.map(button=>document.getElementById(button.getAttribute('aria-controls')));
  const back = pairDemo.querySelector('.back118');
  const jump = back.querySelector('button');
  const status = back.querySelector('output');
  const scroll = fields.map(()=>0);
  const changes = [];
  let active = 0,revision = 0,waiting = false;
  const updateJump = ()=>{
    const last=changes.at(-1);
    jump.disabled=!last;
    jump.querySelector('span').textContent=last ? 'Zur Änderung in '+buttons[last.i].textContent : 'Zur letzten Änderung';
  };
  function showDocument(index) {
    scroll[active] = fields[active].scrollTop;
    active = index;
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===index));
      fields[i].hidden = i!==index;
    });
    fields[index].focus({preventScroll:true});
    fields[index].scrollTop = scroll[index];
    revision++;
    waiting=true;
    status.textContent='Tippe ein Zeichen in '+buttons[index].textContent+' ein.';
  }
  jump.addEventListener('click',()=>{
    const last=changes.pop();
    if (!last) return;
    showDocument(last.i);
    fields[last.i].setSelectionRange(last.start,last.end);
    fields[last.i].scrollTop=last.top;
    updateJump();
  });
  fields.forEach((field,i)=>{
    field.hidden=i!==0;
    field.addEventListener('input',e=>{
      const id=revision;
      // Keep at most one cursor per document. New edits invalidate old offsets.
      const prior=changes.findIndex(point=>point.i===i);
      if(prior>=0) changes.splice(prior,1);
      const point={i,start:field.selectionStart,end:field.selectionEnd,top:field.scrollTop};
      changes.push(point);
      if(prior<0 || prior!==changes.length-1) updateJump();
      const measure=waiting;
      waiting=false;
      requestAnimationFrame(()=>{
        if(id!==revision)return;
        point.top=field.scrollTop;
        if(measure)requestAnimationFrame(()=>{
          if(id===revision) status.textContent='Erste Eingabe in '+buttons[i].textContent+' · ca. '+Math.round(performance.now()-e.timeStamp)+' ms';
        });
      });
    });
  });
  buttons.forEach((button,i)=>button.addEventListener('click',()=>showDocument(i)));
  pairDemo.closest('.spotlight-page').addEventListener('keydown',event=>{
    if (event.key!=='F8' || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    if (!event.repeat) showDocument((active+(event.shiftKey?fields.length-1:1))%fields.length);
  });
  back.hidden = toolbar.hidden = false;
}

for(const form of document.querySelectorAll('.proof109')){
  const answers=['Roediger und Karpicke (2006)','einer Woche','Karpicke und Blunt (2011)'];
  const parts=[...form.querySelectorAll('[data-proof]')];
  const blanks=parts.map(node=>node.textContent);
  const fields=[...form.querySelectorAll('input')];
  function updateProof(){
    fields.forEach(({checked},i)=>{
      const value=checked?answers[i]:blanks[i];
      if(parts[i].textContent!==value)parts[i].textContent=value;
      parts[i].toggleAttribute('data-resolved',checked);
    });
    form.querySelector('output').textContent=fields.filter(input=>input.checked).length+' von 3 erledigt';
  }
  form.addEventListener('change',updateProof);
  form.addEventListener('reset',event=>{event.preventDefault();fields.forEach(field=>field.checked=false);updateProof()});
  updateProof();
  form.hidden=false;
}

// The invoice retains a snapshot. Only an explicit confirmation can replace it.
for (const example of document.querySelectorAll('#abschlag111')) {
  const form = example.querySelector('form');
  const fields = [...form.querySelectorAll('input')];
  const quantities = fields.map(field=>Number(field.closest('tr').cells[1].textContent));
  const card = example.querySelector('article');
  const status = example.querySelector('[role=status]');
  const review = example.querySelector('[data-review]');
  const create = form.querySelector('[type=submit]');
  const format = new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
  const euros = cents=>format.format(cents/100);
  let snapshot;
  function amounts(prices) {
    const net = prices.reduce((sum,cents,i)=>sum+cents*quantities[i],0);
    const advance = Math.round(net/2);
    const tax = Math.round(advance*19/100);
    return [net,advance,tax,advance+tax];
  }
  function update(commit=false) {
    const prices=fields.map(field=>{
      const match=/^(\d{1,4})(?:[,.](\d{1,2}))?$/.exec(field.value.trim());
      field.setAttribute('aria-invalid',String(!match));
      return match ? 100*Number(match[1])+Number((match[2]||'').padEnd(2,'0')) : null;
    });
    const invalid=prices.indexOf(null);
    const empty=prices.every(value=>value===0);
    create.disabled=invalid!==-1 || empty;
    review.hidden=true;
    card.hidden=!snapshot;
    create.hidden=!!snapshot;
    if (invalid!==-1 || empty) {
      status.textContent=empty ? 'Mindestens eine Position braucht einen Preis über 0 €.'
        : 'Gib für '+fields[invalid].labels[0].textContent+' einen Preis von 0 bis 9.999,99 € ein.';
      return;
    }
    const totals=amounts(prices);
    if (commit) {
      snapshot=prices;
      card.hidden=false;
      create.hidden=true;
      card.querySelectorAll('dd').forEach((amount,i)=>amount.textContent=euros(totals[i]));
    }
    if (!snapshot) {
      status.textContent='Der Druckauftrag kostet netto '+euros(totals[0])+'. Erstelle daraus eine Abschlagsrechnung.';
      return;
    }
    const changes=fields.flatMap((field,i)=>snapshot[i]===prices[i] ? [] :
      [field.labels[0].textContent+' je Stück von '+euros(snapshot[i])+' auf '+euros(prices[i])+'.']);
    if (!changes.length) {
      status.textContent='Der Entwurf stimmt mit Data überein. Ändere zum Beispiel den Preis der Einladungen auf '+euros(prices[1]===150 ? 135 : 150)+'.';
      return;
    }
    status.textContent=changes.join(' ')+' Nach der Übernahme sind '+euros(totals[3])+' statt '+euros(amounts(snapshot)[3])+' fällig.';
    review.hidden=false;
  }
  form.addEventListener('input',()=>update());
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!snapshot) {update(true);fields[1].focus();fields[1].select()}
  });
  form.addEventListener('reset',event=>{
    event.preventDefault();
    snapshot=null;
    fields.forEach(field=>field.value=field.defaultValue);
    update();
    fields[0].focus();
  });
  review.querySelector('[data-approve111]').addEventListener('click',()=>{update(true);fields[0].focus()});
  review.querySelector('[data-revert]').addEventListener('click',()=>{
    fields.forEach((field,i)=>field.value=(snapshot[i]/100).toFixed(2).replace('.',','));
    update();
    fields[0].focus();
  });
  form.hidden=false;
  update();
}

// Draw small previews only after the visitor opens the example. Exports use
// exactly the same source coordinates and allocate a full canvas on demand.
for (const demo of document.querySelectorAll('#ausschnitt113')) {
  const img=demo.querySelector('img');
  const marker=demo.querySelector('i');
  const controls=demo.querySelector('.focal113-controls');
  const fields=[...controls.querySelectorAll('input')];
  const formats=demo.querySelector('.focal113-formats');
  const previews=[...formats.querySelectorAll('canvas')];
  const status=demo.querySelector('[role=status]');
  const clamp=(n,max)=>Math.max(0,Math.min(n,max));
  let frame=0;
  const values=fields.map(field=>field.valueAsNumber);
  function draw(canvas) {
    const [x,y,zoom]=values.map(value=>value/100);
    const w=img.naturalWidth,h=img.naturalHeight;
    const scale=Math.min(w/canvas.width,h/canvas.height)/zoom;
    const sw=canvas.width*scale,sh=canvas.height*scale;
    canvas.getContext('2d').drawImage(img,clamp(x*w-sw/2,w-sw),clamp(y*h-sh/2,h-sh),
      sw,sh,0,0,canvas.width,canvas.height);
  }
  function preview() {
    frame=0;
    fields.forEach((field,i)=>field.setAttribute('aria-valuetext',values[i]+' %'));
    marker.style.left=values[0]+'%';
    marker.style.top=values[1]+'%';
    previews.forEach(draw);
  }
  function schedule() {
    fields.forEach((field,i)=>{if(field.validity.valid)values[i]=field.valueAsNumber});
    if(!frame) frame=requestAnimationFrame(preview);
  }
  fields.forEach((field,i)=>field.addEventListener('blur',()=>{
    if(!field.validity.valid)field.value=values[i];
  }));
  function choose(event) {
    const box=img.getBoundingClientRect();
    fields[0].value=Math.round(clamp(100*(event.clientX-box.left)/box.width,100));
    fields[1].value=Math.round(clamp(100*(event.clientY-box.top)/box.height,100));
    schedule();
  }
  img.addEventListener('pointerdown',event=>{
    if(event.button!==0 || !event.isPrimary) return;
    img.setPointerCapture(event.pointerId);
    choose(event);
  });
  img.addEventListener('pointermove',event=>{
    if(img.hasPointerCapture(event.pointerId)) choose(event);
  });
  controls.addEventListener('input',schedule);
  controls.querySelector('button').addEventListener('click',()=>{
    for(const field of fields) field.value=field.defaultValue;
    schedule();
  });
  for (const button of formats.querySelectorAll('button')) button.addEventListener('click',async()=>{
    const preview=button.closest('figure').querySelector('canvas');
    const full=document.createElement('canvas');
    full.width=preview.width*3;
    full.height=preview.height*3;
    button.disabled=true;
    status.textContent='';
    try {
      draw(full);
      const blob=await new Promise(resolve=>full.toBlob(resolve,'image/png'));
      if (!blob) throw new Error('PNG');
      const link=document.createElement('a');
      link.download='Sternwarte-'+button.dataset.focal113+'.png';
      link.href=URL.createObjectURL(blob);
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    } catch {
      status.textContent='Das Bild ließ sich nicht als PNG speichern. Versuche es bitte erneut.';
    } finally {button.disabled=false}
  });
  function ready() {
    if(!img.naturalWidth) {
      status.textContent='Die Sternwarte konnte nicht geladen werden. Lade die Seite bitte neu.';
      return;
    }
    marker.hidden=controls.hidden=formats.hidden=false;
    preview();
  }
  if(img.complete) ready();
  else {
    img.addEventListener('load',ready,{once:true});
    img.addEventListener('error',ready,{once:true});
  }
}

for(const demo of document.querySelectorAll('#protokoll114')) {
  const notes=[...demo.querySelectorAll('[data-source114]')];
  const create=demo.querySelector('[data-create114]');
  const reset=demo.querySelector('[data-reset114]');
  const board=demo.querySelector('[data-board114]');
  const list=board.querySelector('ol');
  const status=demo.querySelector('[role=status]');
  const result=demo.querySelector('[data-result114]');
  const output=result.querySelector('ol');
  const run=demo.querySelector('[data-run114]');
  const origin=card=>card.querySelector('[data-origin114]');
  const cardTemplate=board.querySelector('template');
  const cards=notes.map(note=>{
    const card=cardTemplate.content.firstElementChild.cloneNode(true);
    const task=note.querySelector('strong').textContent;
    const label=task.charAt(0).toUpperCase()+task.slice(1)+' · '+note.querySelector('b').textContent;
    origin(card).textContent=label;
    origin(card).title='Textstelle in Notes zeigen';
    origin(card).addEventListener('click',()=>note.focus());
    for(const button of card.querySelectorAll('[data-move114]')){
      const delta=Number(button.dataset.move114);
      button.setAttribute('aria-label',label+(delta<0?' nach oben':' nach unten'));
      button.addEventListener('click',()=>move(card,delta,button));
    }
    card.addEventListener('keydown',event=>{
      if(event.key!=='ArrowUp' && event.key!=='ArrowDown') return;
      event.preventDefault();
      move(card,event.key==='ArrowUp'?-1:1,event.target);
    });
    return card;
  });
  let baseline=cards;
  function refresh() {
    // The ordered list is the single source for the board and Flow.
    [...list.children].forEach((card,i)=>{
      card.toggleAttribute('data-moved114',card!==baseline[i]);
      card.querySelector('[data-move114="-1"]').disabled=i===0;
      card.querySelector('[data-move114="1"]').disabled=i===cards.length-1;
    });
  }
  function move(card,delta,button) {
    const next=delta===1?card.nextElementSibling:card.previousElementSibling;
    if(!next) return;
    if(delta===1) next.after(card);
    else next.before(card);
    result.hidden=true;
    refresh();
    (button.disabled?origin(card):button).focus();
    status.textContent=origin(card).textContent+' steht jetzt auf Platz '+([...list.children].indexOf(card)+1)+'.';
  }
  create.hidden=false;
  create.addEventListener('click',()=>{
    baseline=cards;
    list.replaceChildren(...cards);
    refresh();
    create.hidden=true;
    board.hidden=reset.hidden=false;
    origin(cards[0]).focus();
  });
  run.addEventListener('click',()=>{
    baseline=[...list.children];
    output.replaceChildren(...baseline.map(card=>{
      const li=document.createElement('li');
      li.textContent=origin(card).textContent;
      return li;
    }));
    refresh();
    status.textContent='';
    result.hidden=false;
    result.querySelector('h3').focus();
  });
  demo.querySelector('[data-save114]').addEventListener('click',()=>{
    const lines=[...output.children].map((item,i)=>(i+1)+'. '+item.textContent);
    const link=document.createElement('a');
    link.download='Sternwarte-Aufgaben.txt';
    link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  reset.addEventListener('click',()=>{
    result.hidden=board.hidden=reset.hidden=true;
    create.hidden=false;
    status.textContent='';
    create.focus();
  });
}

// File names, byte counts and live examples must remain readable while they
// change. Opt out of per-character display effects in these regions.
for(const view of document.querySelectorAll('#einzeldatei120,#sicherung115,#recovery119,#zusammenspiel')) view.dataset.private='';

// Read only the text records from the bundled KTF1 exercise. There is no
// local profile access, file picker or write-back to the archive.
async function readSample115(signal) {
  const response=await fetch('/muster/sternwarte.ktransfer',{signal,credentials:'omit'});
  if(!response.ok) throw Error();
  const data=new Uint8Array(await response.arrayBuffer());
  const text=new TextDecoder('utf-8',{fatal:true});
  async function verify(bytes,hash) {
    signal.throwIfAborted();
    const sum=await crypto.subtle.digest('SHA-256',bytes);
    if(Array.from(new Uint8Array(sum),n=>n.toString(16).padStart(2,'0')).join('')!==hash) throw Error();
  }
  const header=text.decode(data.subarray(0,80));
  if(!/^KTF1\d{12}[a-f0-9]{64}$/.test(header)) throw Error();
  let at=80+Number(header.slice(4,16));
  const manifest=data.subarray(80,at);
  await verify(manifest,header.slice(16));
  const meta=JSON.parse(text.decode(manifest));
  if(meta.format!=='kulinna-transfer-1') throw Error();
  const files=new Map();
  for(const [path,[size,hash]] of Object.entries(meta.sizes)){
    const bytes=data.subarray(at,at+size);
    await verify(bytes,hash);
    files.set(path,{size,text:text.decode(bytes)});
    at+=size;
  }
  if(at!==data.length) throw Error();
  const folders=new Map();
  const store=Object.fromEntries(meta.stores['kulinna-toolkit'][1]);
  for(const [,entry] of store.documents[1]){
    const doc=Object.fromEntries(entry[1][1]);
    if(doc.kind==='folder') folders.set(doc.id,{name:doc.name,files:[]});
    else {
      if(!files.has(doc.blob[1])) throw Error();
      folders.get(doc.folder).files.push({name:doc.filename,modified:doc.modified,...files.get(doc.blob[1])});
    }
  }
  return folders;
}

for(const demo of document.querySelectorAll('#sicherung115')) {
  const find=name=>demo.querySelector('[data-'+name+'115]');
  const open=find('open'),cancel=find('cancel'),copy=find('copy'),again=find('again');
  const panel=find('restore'),folders=find('folder'),rule=find('rule');
  const status=find('status');
  const baseline=[
    {name:'Einladungen',files:[{name:'Treffpunkt.txt',text:'Südtor um 19 Uhr.'},{name:'Anfahrt.txt',text:'Buslinie 8 bis zum Südtor.'}]},
    {name:'Programm',files:[{name:'Führung.txt',text:'Führung ab 21.30 Uhr.'}]}
  ];
  let request,archive,profile;
  function showFolders(list,items){
    list.replaceChildren(...items.map(folder=>{
      const li=document.createElement('li');
      const title=document.createElement('b');
      title.textContent=folder.name;
      if(folder.copy) li.dataset.new115='';
      li.append(title);
      for(const file of folder.files) {
        const row=document.createElement('span');
        row.textContent=file.name+' · '+file.text;
        li.append(row);
      }
      return li;
    }));
  }
  function preview(commit=false){
    const selected=[...folders.querySelectorAll('input:checked')].map(f=>archive.get(f.value));
    const additions=[];
    let conflicts=0;
    for(const folder of selected) {
      let name=folder.name;
      if(profile.some(existing=>existing.name===name)){
        conflicts++;
        if(rule.value==='skip') continue;
        name+=' (Kopie)';
      }
      additions.push({name,files:folder.files.map(file=>({...file})),copy:true});
    }
    const files=additions.flatMap(folder=>folder.files);
    const bytes=files.reduce((sum,file)=>sum+file.size,0);
    const after=[...profile,...additions];
    showFolders(find('before'),profile);
    showFolders(find('after'),after);
    find('unchanged').textContent='Deine bisherigen Ordner und Einstellungen bleiben unverändert.';
    const count=files.length===1?'1 Datei':files.length+' Dateien';
    if(commit){
      profile=after;
      panel.querySelector('h3 span').hidden=true;
      folders.disabled=rule.disabled=copy.hidden=cancel.hidden=true;
      again.hidden=false;
      status.textContent=count+' als Kopie wiederhergestellt. Das Testarchiv bleibt unverändert.';
      again.focus();
      return;
    }
    rule.disabled=!conflicts;
    copy.disabled=!files.length;
    status.textContent=!selected.length?'Wähle mindestens einen Ordner.':!files.length?'Die gesamte Auswahl würde übersprungen.':
      (conflicts===1?'1 Namenskonflikt':conflicts+' Namenskonflikte')+' · '+count+' · '+bytes+' Byte zusätzlich';
  }
  function close(cancelled){
    request?.abort();
    request=archive=profile=null;
    status.textContent=cancelled?'Abgebrochen. Alle Beispieldateien sind unverändert.':'';
    panel.hidden=copy.hidden=cancel.hidden=again.hidden=true;
    open.hidden=false;
    open.focus();
  }
  open.hidden=false;
  open.addEventListener('click',async()=>{
    request=new AbortController();
    const {signal}=request;
    open.hidden=true;
    cancel.hidden=false;
    status.textContent='Testarchiv wird geprüft …';
    try {
      const loaded=await readSample115(signal);
      if(signal.aborted) return;
      archive=loaded;
      profile=baseline;
      folders.querySelectorAll('label').forEach(label=>label.remove());
      for(const [id,folder] of archive) {
        const label=document.createElement('label');
        const input=document.createElement('input');
        input.type='checkbox';
        input.value=id;
        input.checked=folder.name==='Einladungen';
        label.append(input,folder.name);
        folders.append(label);
      }
      rule.value='rename';
      folders.disabled=panel.hidden=copy.hidden=panel.querySelector('h3 span').hidden=false;
      preview();
      folders.querySelector('input').focus();
    } catch {
      if(signal.aborted) return;
      close(false);
      status.textContent='Das Testarchiv ließ sich nicht prüfen. Öffne es erneut.';
    }
  });
  for(const field of [folders,rule]) field.addEventListener('change',()=>preview());
  copy.addEventListener('click',()=>preview(true));
  cancel.addEventListener('click',()=>close(true));
  again.addEventListener('click',()=>close(false));
}

// Use the same validated, server-rendered release data as the no-script table.
for(const controls of document.querySelectorAll('#updatewege116 .paths116-controls')) {
  const source=controls.querySelector('[data-from116]');
  const host=controls.querySelector('[data-host116]');
  const result=controls.nextElementSibling;
  const {target,bridge}=result.dataset;
  function showPath() {
    const from=source.value;
    const current=from==='current';
    const older=host.value==='older';
    const size=source.selectedOptions[0].dataset.bytes;
    if(current) {
      result.textContent='Die Oberfläche '+target+' ist aktuell.'+(older?' Für die ältere Windows-App brauchst du das aktuelle Setup.':'');
    } else if(from==='earlier') {
      result.textContent='Für diese Ausgangsversion ist kein direkter Patch freigegeben. Verwende das Windows-Setup '+target+'.';
    } else if(older) {
      result.textContent='Für deine ältere Bridge ist das Oberflächenupdate von '+from+' auf '+target+' nicht freigegeben. Installiere das Windows-Setup '+target+'.';
    } else {
      result.textContent=(host.value==='unknown'?'Falls deine Windows-App Bridge '+bridge+' verwendet, gilt dieser Weg. ':'')+
        'Von '+from+' auf '+target+' · '+size+'. Wähle „Speichern & Updaten“, um die Oberfläche zu aktualisieren.';
    }
  }
  controls.addEventListener('change',showPath);
  controls.hidden=false;
  showPath();
}

// Practice answers live only in these controls, never in storage or reports.
for(const practice of document.querySelectorAll('#praxis117')) {
  const box=practice.querySelector('.practice117-progress');
  const consent=box.querySelector('input');
  const summary=box.querySelector('output');
  const fields=[...practice.querySelectorAll('select')];
  function feedback() {
    const count=value=>fields.filter(field=>field.value===value).length;
    summary.textContent=consent.checked
      ? [count('alone')+' ohne Hilfe',count('help')+' mit Hilfe',count('stuck')+' nicht geschafft',count('open')+' offen'].join(' · ')
      : '';
  }
  function toggle() {
    for(const field of fields) {
      field.parentElement.hidden=!consent.checked;
      if(!consent.checked) field.value='open';
    }
    feedback();
  }
  consent.checked=false;
  consent.addEventListener('change',toggle);
  for(const field of fields) field.addEventListener('change',feedback);
  toggle();
  box.hidden=false;

  // Persist only the location of the last exercise. The self-assessment
  // above and the examples' editable contents never enter this record.
  const key='kulinna.practice127';
  const tasks=[...practice.querySelectorAll('[data-task117]')];
  const steps=link=>[...link.nextElementSibling.children];
  const mode=practice.querySelector('[data-mode127]');
  const resume=practice.querySelector('[data-resume127]');
  const forget=practice.querySelector('[data-forget127]');
  const guide=practice.querySelector('template').content.firstElementChild.cloneNode(true);
  const previous=guide.querySelector('[data-prev127]');
  const next=guide.querySelector('[data-next127]');
  const view=guide.querySelector('[data-view127]');
  const notice=practice.querySelector('.continue127 p');
  let back,original,source,position=0,guided=false;
  try {
    const saved=JSON.parse(sessionStorage.getItem(key));
    if(Number.isInteger(saved?.task)&&tasks[saved.task]&&Number.isInteger(saved.step)
      &&saved.step>=0&&saved.step<steps(tasks[saved.task]).length){
      source=tasks[saved.task];
      position=saved.step;
      guided=saved.guided===true;
      source.closest('details').open=true;
    }
  } catch { /* Continue without storage in private sessions. */ }
  function remember(){
    try {
      if(!source)sessionStorage.removeItem(key);
      else sessionStorage.setItem(key,JSON.stringify({task:tasks.indexOf(source),step:position,guided}));
    } catch {notice.textContent='Der Browser blockiert die Speicherung. Du kannst bis zum Neuladen fortsetzen.';}
  }
  function present(){
    mode.setAttribute('aria-pressed',String(guided));
    resume.hidden=forget.hidden=!source;
    for(const link of tasks){
      steps(link).forEach((part,i)=>part.hidden=guided&&i!==(link===source?position:0));
    }
    if(!source)return;
    const all=steps(source);
    const name=source.textContent.trim();
    const progress='Schritt '+(position+1)+' von '+all.length;
    resume.querySelector('span').textContent='Fortsetzen · '+name+(guided?' · '+(position+1)+'/'+all.length:'');
    guide.querySelector('strong').textContent=name+(guided?' · '+progress:'');
    guide.querySelector('p').textContent=guided?all[position].textContent:all.map(step=>step.textContent).join(' ');
    previous.hidden=next.hidden=!guided;
    previous.disabled=!position;
    next.querySelector('span').textContent=position===all.length-1?'Zum Übungsplan':'Nächster Schritt';
    view.querySelector('span').textContent=guided?'Alle Schritte':'Schritt für Schritt';
  }
  function mount(){
    if(back||!source)return;
    const target=document.getElementById(source.hash.slice(1));
    original=target.closest('.spotlight-page').querySelector('.spotlight-back');
    back=original.cloneNode(true);
    back.href='#praxis117';
    back.lastChild.textContent='Zum Übungsplan';
    original.replaceWith(back,guide);
  }
  function navigate(){
    if(!source)return;
    if(location.hash===source.hash){mount();return;}
    if(!back)return;
    guide.remove();
    back.replaceWith(original);
    back=original=null;
    if(location.hash==='#praxis117'){
      source.closest('details').open=true;
      source.focus();
    }
  }
  function change(){present();remember();}
  function toggleMode(){guided=!guided;change();}
  mode.addEventListener('click',toggleMode);
  view.addEventListener('click',toggleMode);
  previous.addEventListener('click',()=>{
    if(position>0)position--;
    change();
    if(previous.disabled)next.focus();
  });
  next.addEventListener('click',()=>{
    if(position===steps(source).length-1){location.hash='praxis117';return;}
    position++;
    change();
  });
  resume.addEventListener('click',()=>{if(source)source.click();});
  forget.addEventListener('click',()=>{source=null;position=0;change();mode.focus();});
  window.addEventListener('hashchange',navigate);
  practice.addEventListener('click',event=>{
    const link=event.target.closest('a[data-task117]');
    if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0) return;
    if(link!==source)position=0;
    source=link;
    change();
    mount();
  });
  practice.querySelector('.continue127').hidden=false;
  present();
  navigate();
}

// Purely local exercise. Read the actual set of verified paths, never user files.
for (const demo of document.querySelectorAll('#recovery119')) {
  const find=name=>demo.querySelector('[data-'+name+'119]');
  const state=find('state'),file=find('file').querySelector('span'),initial=file.textContent;
  const again=find('again'),locate=find('locate'),pick=find('pick');
  const box=find('package');
  function transfer(action='interrupted') {
    if(!box)return;
    const source=document.querySelector('[data-from116]');
    const host=document.querySelector('[data-host116]').value;
    const patch=source.selectedOptions[0].dataset.bytes;
    const result=find('step'),progress=box.querySelector('progress');
    const resume=host==='resume';
    const available=!!patch && (resume||host==='supported');
    progress.hidden=box.querySelector('.actions119').hidden=!available;
    if(!available){
      result.textContent=source.value==='current' ? 'Die Oberfläche ist aktuell. Wähle zum Üben eine frühere Version.' :
        !patch||host==='older' ? 'Für diese Kombination brauchst du das Windows-Setup. Der direkte Patch ist nicht verfügbar.' :
        'Suche die Bridge im Updatebericht und wähle sie oben aus.';
      return;
    }
    const label='Ab '+source.value+' · ';
    progress.value=action==='interrupted'?60:100;
    result.textContent=label+(action==='broken'
      ? 'Die Prüfung schlägt fehl. Toolkit verwirft den Patch und lädt die vollständige Oberfläche ('+box.dataset.full+'). Die Windows-Dateien bleiben unverändert.'
      : action==='interrupted'
        ? '60 % von '+patch+' geladen. Die Verbindung ist abgebrochen.'
        : resume
          ? '100 % · Der Host hat den gespeicherten Teil geprüft und die restlichen 40 % ergänzt. Ohne passenden Teil beginnt der Download neu.'
          : '100 % · Das Beispiel lädt den Patch erneut. Erst ein installierter Host ab 0.116 kann einen passenden Teil fortsetzen.');
  }
  if(box){
    document.querySelector('#updatewege116 .paths116-controls').addEventListener('change',()=>transfer());
    find('retry').addEventListener('click',()=>transfer('complete'));
    find('broken').addEventListener('click',()=>transfer('broken'));
  }
  const drive = demo.querySelector('[data-drive129]');
  const driveStatus = demo.querySelector('[data-drive-status129]');
  function connect(online) {
    drive.setAttribute('aria-pressed',String(online));
    drive.lastChild.data=online?'Laufwerk trennen':'Laufwerk verbinden';
    driveStatus.textContent=online?'Original auf „Projekt“ wieder erreichbar. Du kannst direkt weiterarbeiten.':
      'Original nicht erreichbar. Die Sicherung bleibt erhalten.';
  }
  drive.addEventListener('click',()=>connect(drive.getAttribute('aria-pressed')!=='true'));
  connect(false);
  again.addEventListener('click',()=>{state.textContent='Die Datei fehlt weiterhin. Suche sie unter „Speicherort suchen“.'});
  locate.addEventListener('click',()=>{
    pick.hidden=false;
    state.textContent='Wähle im Archiv die Datei mit dem passenden Namen.';
    find('match').focus();
  });
  find('other').addEventListener('click',()=>{state.textContent='Das ist Plan.pdf. Die Verknüpfung bleibt unverändert.'});
  find('match').addEventListener('click',()=>{
    file.textContent='Programm.pdf aus „Archiv“ ist geöffnet.';
    state.textContent='Alle drei Dokumente sind wieder geöffnet. Einladung und Budget blieben unverändert.';
    pick.hidden=again.hidden=locate.hidden=true;
    find('reset').focus();
  });
  find('reset').addEventListener('click',()=>{
    connect(false);
    file.textContent=initial;
    state.textContent='Die Beispiele beginnen von vorn.';
    again.hidden=locate.hidden=false;
    pick.hidden=true;
    transfer();
  });
  transfer();
  demo.hidden=false;
}

// Compare the same verified KTF1 fixture as the folder exercise. Only read it
// when this page is opened. All changes below affect the in-memory sample.
for (const demo of document.querySelectorAll('#einzeldatei120')) {
  const panel=demo.querySelector('fieldset');
  const status=demo.querySelector('[role=status]');
  const create=demo.querySelector('[data-create120]');
  const reset=demo.querySelector('[data-reset120]');
  const originals=[
    {name:'Anfahrt.txt',text:'Die Haltestelle liegt vor dem Nordtor.',modified:'2026-09-09'},
    {name:'Treffpunkt.txt',text:'Wir treffen uns um 19 Uhr am Südtor.',modified:'2026-09-11'},
    {name:'Kontakt.txt',text:'Bitte im Sekretariat der Sternwarte melden.',modified:'2026-09-10'}
  ];
  const date=new Intl.DateTimeFormat('de-DE',{day:'numeric', month:'short',year:'numeric',timeZone:'UTC'});
  const el=(name,value)=>{
    const node=document.createElement(name);
    node.textContent=value;
    return node;
  };
  function version(title,file){
    const block=el('span','');
    block.append(el('small',title+' · '+date.format(new Date(file.modified))),file.text);
    return block;
  }
  let controller,rows;
  function show(commit=false){
    const choices=rows.filter(row=>row.input.checked);
    create.disabled=!choices.length;
    const copies=choices.map(({source})=>source.name.replace(/\.txt$/,' (Sicherung).txt'));
    status.textContent=choices.length===0?'Wähle die Datei, die du zurückholen möchtest.':
      (commit?'Wiederhergestellt in':'Kopie in')+' Documents / Einladungen · '+copies.join(', ');
    if(!commit) return;
    for(const {node,input,source,current} of rows){
      input.disabled=true;
      if(input.checked){
        node.dataset.saved120='';
        node.querySelector('strong').textContent='Kopie erstellt';
        const copy=version('Kopie',source);
        copy.prepend(el('b',source.name.replace(/\.txt$/,' (Sicherung).txt')));
        current.append(copy);
      }
    }
    create.hidden=true;
    reset.focus({preventScroll:true});
  }
  function display(files){
    panel.querySelectorAll('label').forEach(label=>label.remove());
    rows=originals.map(file=>{
      const source=files.find(item=>item.name===file.name);
      const same=source.text===file.text;
      const recent=new Date(file.modified).getTime()>source.modified;
      const node=el('label','');
      const input=document.createElement('input');
      input.type='checkbox';
      input.disabled=same;
      input.autocomplete='off';
      input.setAttribute('aria-label',file.name);
      const title=el('span','');
      title.append(input,el('b',file.name),el('strong',same?'Unverändert':recent?'Im Ziel neuer':'Geändert'));
      const current=version('Im Ziel',file);
      node.append(title,version('Sicherung',source),current);
      panel.append(node);
      return {node,input,source,current};
    });
    reset.hidden=panel.hidden=create.hidden=false;
    show();
  }
  async function load(){
    if(location.hash!=='#einzeldatei120'){
      controller?.abort();
      controller=null;
      return;
    }
    if(rows||controller) return;
    controller=new AbortController();
    const {signal}=controller;
    status.textContent='Testarchiv wird geprüft …';
    try {
      const archive=await readSample115(signal);
      if(!signal.aborted) display(archive.get('Einladungen').files);
    } catch {
      if(signal.aborted) return;
      status.textContent='Das Testarchiv ließ sich nicht prüfen. Setze die Übung zurück und versuche es erneut.';
      reset.hidden=false;
    } finally {
      if(!signal.aborted) controller=null;
    }
  }
  panel.addEventListener('change',()=>show());
  create.addEventListener('click',()=>show(true));
  reset.addEventListener('click',()=>{
    if(!rows) return load();
    display(rows.map(row=>row.source));
    rows[0].input.focus();
  });
  window.addEventListener('hashchange',load);
  load();
}

for(const demo of document.querySelectorAll('#auszug121')){
  const choices=Array.from(demo.querySelectorAll('input'));
  const sources=Array.from(demo.querySelectorAll('.source121'));
  const cite=demo.querySelector('[data-cite121]');
  const status=demo.querySelector('[role=status]');
  const save=demo.querySelector('[data-save121]');
  const reset=demo.querySelector('[data-reset121]');
  function render(){
    const index=choices.findIndex(input=>input.checked);
    sources.forEach((source,i)=>source.hidden=i!==index);
    cite.textContent='('+sources[index].querySelector('b').textContent+')';
    save.disabled=index!==0;
    status.textContent=save.disabled?'Der Beleg nennt noch das Jahr 2011.':'Beleg korrigiert. Der Auszug enthält einen Absatz, eine Fußnote und eine Quelle.';
  }
  demo.querySelector('fieldset').addEventListener('change',render);
  reset.addEventListener('click',()=>{
    choices[1].checked=true;
    render();
    choices[1].focus();
  });
  // Build an independent, script-free document from the visible selection.
  // Never clone controls or hidden bibliography records into the download.
  save.addEventListener('click',()=>{
    const index=choices.findIndex(input=>input.checked);
    if(index!==0) return;
    const doc=document.implementation.createHTMLDocument(demo.querySelector('article h4').textContent);
    doc.documentElement.lang='de';
    doc.head.insertAdjacentHTML('afterbegin','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">');
    const style='body{margin:8% auto;padding:0 6%;max-width:60ch;color:#0f1728;font:1.13rem/1.6 Georgia,serif;overflow-wrap:anywhere}h1,h2{font:700 1.5rem/1.25 system-ui}h2{font-size:1.1rem;margin-top:2rem}aside{font-size:.875em;border-top:1px solid;padding-block:1em}a{color:#004f9d}';
    const el=(name,value)=>{
      const node=doc.createElement(name);
      node.textContent=value;
      return node;
    };
    const paragraph=demo.querySelector('article p').cloneNode(true);
    paragraph.querySelector('sup').innerHTML='<a href="#note" id="ref">1</a>';
    const footnote=el('aside','');
    footnote.id='note';
    footnote.innerHTML='<a href="#ref" aria-label="Zum Absatz">1</a>';
    footnote.append(demo.querySelector('article .note121').lastChild.textContent);
    const source=sources[index].cloneNode(true);
    source.querySelector('svg').remove();
    source.querySelector('a').before(el('br',''));
    source.querySelector('b').after('. '+choices[index].closest('label').querySelector('small').textContent);
    doc.body.append(el('h1',doc.title),paragraph,footnote,el('h2','Quelle'),source);
    const link=document.createElement('a');
    link.download='Lernforschung-Auszug.html';
    // Keep print CSS in the file only. The site disallows inline styles.
    const html=doc.documentElement.outerHTML.replace('</head>','<style>'+style+'</style></head>');
    link.href=URL.createObjectURL(new Blob(['<!doctype html>',html],{type:'text/html;charset=utf-8'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    status.textContent='Auszug vorbereitet. Öffne „Lernforschung-Auszug.html“ in deinen Downloads.';
  });
  demo.querySelector('.proof121').hidden=save.hidden=reset.hidden=false;
  render();
}

// The exercise has two possible destinations. Emit standard PDF review
// annotations, not screenshots. No document text or paths come from the user.
function reviewPDF122(evening) {
  // Octal escapes keep the WinAnsi text and the byte offsets ASCII-safe.
  const literal=text=>'('+text.replace(/[()\\\u0080-\u00ff]/g,c=>'\\'+c.charCodeAt(0).toString(8).padStart(3,'0'))+')';
  const ink='0.059 0.090 0.157',pink='0.984 0.047 0.498',quiet='0.28 0.33 0.40';
  const ops=[];
  function line(y,size,text,bold=false,color=ink){
    ops.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 52 '+y+' Td '+literal(text)+' Tj ET');
  }
  line(776,13,'STERNWARTE    /    PROGRAMM',true,quiet);
  line(718,36,'Sternennacht',true);
  line(687,15,'Samstag, 11. September 2027');
  ops.push(pink+' rg 52 655 491 3 re f');
  const stops=['18 Uhr   /   Schulgruppe','19 Uhr   /   Rundgang','21 Uhr   /   Abendgruppe'];
  for(const [i,title] of stops.entries()) {
    line(600-i*131,19,title,true);
    line(568-i*131,15,i===1?'Der Rundgang beginnt in der Kuppel.':'Bitte am Südtor warten.');
  }
  ops.push('0.78 0.80 0.83 rg 52 219 491 1 re f');
  line(187,13,'Zur Durchsicht',true);
  line(162,12,'Die beiden Markierungen enthalten Kommentare zum Ablauf.',false,quiet);
  line(140,12,'Öffne die Kommentarliste, um auch die Antwort zu lesen.',false,quiet);
  line(54,11,'Kulinna Toolkit   /   PDF                                                Beispielfassung   02',false,quiet);
  const stream=(body,options='')=>'<< '+options+' /Length '+body.length+' >>\nstream\n'+body+'\nendstream';
  // Standard Helvetica advances at 15 pt for these two lines.
  const highlight=(id,y,width,comment,ap)=>{
    const x2=52+width,top=y+12,bottom=y-3;
    return '<< /Type /Annot /Subtype /Highlight /P 3 0 R /F 4 /C [0.984 0.047 0.498] /CA 0.32 '+
      '/Rect [52 '+bottom+' '+x2+' '+top+'] /QuadPoints [52 '+top+' '+x2+' '+top+' 52 '+bottom+' '+x2+' '+bottom+'] '+
      '/T (Nora) /NM ('+id+') /Contents '+literal(comment)+' /AP << /N '+ap+' 0 R >> >>';
  };
  const paint=w=>stream('q /GS gs '+pink+' rg 0 0 '+w+' 15 re f Q',
    '/Type /XObject /Subtype /Form /BBox [0 0 '+w+' 15] /Resources << /ExtGState << /GS << /ca 0.32 /BM /Multiply >> >> >>');
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R /Annots [7 0 R 8 0 R 9 0 R] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    stream(ops.join('\n')),
    highlight('kuppel',437,247.64,'Ist die Kuppel stufenlos erreichbar?',10),
    '<< /Type /Annot /Subtype /Text /P 3 0 R /Rect [320 432 338 450] /T (Ali) /NM (zugang) /F 4 /Contents (Ja, mit dem Aufzug.) /IRT 7 0 R /RT /R >>',
    highlight('treffpunkt',evening?306:568,156.74,'Wer holt die Gruppe ab?',11),
    paint(247.64),paint(156.74)
  ];
  let pdf='%PDF-1.7\n';
  const offsets=objects.map((obj,i)=>{
    const offset=pdf.length;
    pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
    return offset.toString().padStart(10,'0')+' 00000 n \n';
  });
  const start=pdf.length,count=objects.length+1;
  pdf+='xref\n0 '+count+'\n0000000000 65535 f \n'+offsets.join('');
  pdf+='trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return new Blob([pdf],{type:'application/pdf'});
}

for(const demo of document.querySelectorAll('#kommentare122')){
  const choices=Array.from(demo.querySelectorAll('input'));
  const targets=Array.from(demo.querySelectorAll('article span'));
  const status=demo.querySelector('[role=status]');
  const save=demo.querySelector('[data-save122]');
  const reset=demo.querySelector('[data-reset122]');
  function render(){
    targets.forEach((target,i)=>target.classList.toggle('picked122',choices[i].checked));
    const selected=choices.find(choice=>choice.checked);
    status.textContent=selected?'Die Frage zur Abholung steht bei der '+selected.parentNode.textContent+'. Die Antwort zum Rundgang bleibt erhalten.':'Der Rundgang ist zugeordnet. Wähle die Gruppe für die zweite Frage.';
    save.disabled=!selected;
  }
  demo.querySelector('fieldset').addEventListener('change',render);
  reset.addEventListener('click',()=>{
    for(const choice of choices) choice.checked=false;
    render();
    choices[0].focus();
  });
  save.addEventListener('click',()=>{
    if(!choices.some(choice=>choice.checked))return;
    const link=document.createElement('a');
    link.download='Sternennacht-Kommentare.pdf';
    link.href=URL.createObjectURL(reviewPDF122(choices[1].checked));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  demo.querySelector('.review122').hidden=save.hidden=reset.hidden=false;
  render();
}

for(const demo of document.querySelectorAll('#preise123')){
  const rows=Array.from(demo.querySelectorAll('.item123'),row=>({
    count:Number(row.dataset.units), input:row.querySelector('input'), check:row.querySelector('[type=checkbox]'), note:row.querySelector('small')
  }));
  const lines=Array.from(demo.querySelectorAll('tbody tr'));
  const save=demo.querySelector('[data-save123]'),undo=demo.querySelector('[data-undo123]');
  const reset=demo.querySelector('[data-reset123]'),status=demo.querySelector('[role=status]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const fmt=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
  const euros=cents=>fmt.format(cents/100);
  const decimal=cents=>(cents/100).toFixed(2).replace('.',',');
  function parse(value){
    const match=/^(\d{1,2})(?:[,.](\d{1,2}))?$/.exec(value.trim());
    return match?Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')):null;
  }
  function totals(prices){
    const positions=rows.map(({count},i)=>prices[i]*count);
    const net=positions.reduce((a,b)=>a+b,0);
    const tax=Math.floor((net*19+50)/100);
    return [...positions,net,tax,net+tax];
  }
  const initial=rows.map(({input})=>parse(input.defaultValue));
  let saved=initial,history=[];
  function render(message){
    let invalid=false,count=0,pending=0;
    const next=rows.map(({input,check,note},i)=>{
      const value=parse(input.value);
      input.setAttribute('aria-invalid',String(value===null));
      if(value===null)invalid=true;
      check.disabled=value===null||value===saved[i];
      if(check.disabled)check.checked=false;
      else pending++;
      note.textContent='Bisher '+euros(saved[i]);
      if(!check.checked)return saved[i];
      count++;
      return value;
    });
    const before=totals(saved),after=totals(next);
    for(const [i,row] of lines.entries()){
      const [old,preview]=row.querySelectorAll('td');
      old.textContent=euros(before[i]);
      const value=euros(after[i]);
      preview.classList.toggle('changed123',before[i]!==after[i]);
      if(preview.textContent===value)continue;
      if(preview.textContent&&!reduced.matches){
        preview.getAnimations().forEach(animation=>animation.cancel());
        preview.animate([{backgroundColor:'#04dea650'},{backgroundColor:'transparent'}],{duration:240,easing:'ease-out'});
      }
      preview.textContent=value;
    }
    const change=after.at(-1)-before.at(-1);
    save.disabled=invalid||!count;
    undo.hidden=!history.length;
    status.textContent=invalid?'Gib einen Preis von 0 bis 99,99 Euro mit höchstens zwei Nachkommastellen ein.':
      message||(!pending?'Ändere die Preise in Data oder setze die Beispielpreise ein.':
        !count?'Wähle die Preise für die Vorschau.':
        (count===1?'Ein Preis':'Beide Preise')+' ausgewählt. '+(change===0?'Der Gesamtbetrag bleibt gleich.':
          'Brutto '+euros(Math.abs(change))+(change>0?' mehr.':' weniger.')));
    return next;
  }
  function set(prices){
    rows.forEach(({input,check},i)=>{input.value=decimal(prices[i]);check.checked=false;});
    render();
  }
  for(const {input,check} of rows){
    input.addEventListener('input',()=>render());
    input.addEventListener('change',()=>{const n=parse(input.value);if(n!==null)input.value=decimal(n);});
    check.addEventListener('change',()=>render());
  }
  demo.querySelector('[data-propose123]').addEventListener('click',()=>{
    set([290,150]);
    (rows.find(row=>!row.check.disabled)?.check||rows[0].input).focus();
  });
  save.addEventListener('click',()=>{
    const next=render();
    if(save.disabled)return;
    history.push(saved);
    saved=next;
    render('Auswahl übernommen. Alle übrigen Preise im Entwurf bleiben erhalten.');
    undo.focus({preventScroll:true});
  });
  undo.addEventListener('click',()=>{
    saved=history.pop();
    render('Der vorherige Entwurf ist wiederhergestellt.');
    if(undo.hidden)rows[0].input.focus();
  });
  reset.addEventListener('click',()=>{
    history=[];
    saved=initial;
    set(initial);
    rows[0].input.focus();
  });
  demo.querySelector('.prices123').hidden=save.hidden=reset.hidden=false;
  set(initial);
}

for(const demo of document.querySelectorAll('#probe124')){
  const stage=demo.querySelector('.stage124');
  const sections=[...demo.querySelectorAll('.parts124 button')];
  const tracks=[...demo.querySelectorAll('.tracks124 p')];
  const status=demo.querySelector('[role=status]');
  const result=demo.querySelector('.result124');
  const arm=demo.querySelector('[data-arm124]');
  const play=demo.querySelector('[data-play124]');
  const still=demo.querySelector('input');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const names=[['Mond','Titel'],['Datum','Treffpunkt']];
  const effects=[...stage.querySelectorAll('.moon124,b,.date124,.place124')];
  const duration=1000,gaps=[null,null];
  let section=0,start=null,ready=false;
  const seconds=ms=>(ms/1000).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3})+' s';
  function draw(){
    const gap=gaps[section];
    for(const [i,track] of tracks.entries()){
      track.querySelector('span').textContent=(i+1)+' · '+names[section][i]+' · '+(gap===null?'–':seconds(i*gap));
      const bar=track.querySelector('i');
      bar.style.marginInlineStart=gap===null?'0%':(100*i*gap/(duration+gap))+'%';
      bar.style.width=gap===null?'0%':(100*duration/(duration+gap))+'%';
    }
    result.textContent=gap===null?'Jeder Effekt dauert eine Sekunde.':
      gap<duration?seconds(duration-gap)+' Überlappung':gap===duration?'Direkter Anschluss':seconds(gap-duration)+' Pause';
  }
  function stop(){
    for(const effect of effects)effect.getAnimations().forEach(animation=>animation.cancel());
    start=null;
  }
  function prepare(rehearse){
    stop();
    ready=rehearse||gaps[section]===null;
    for(const [i,effect] of effects.entries())effect.hidden=i>=2*section+2||(!still.checked&&ready&&i>=2*section);
    stage.disabled=!ready;
    stage.setAttribute('aria-label',ready?'Erster Klick · '+names[section][0]:'Probe abgeschlossen');
    status.textContent=ready?'Zweimal klicken oder zweimal die Leertaste drücken.':'Gespeicherte Probe für diesen Abschnitt.';
    play.disabled=gaps[section]===null;
    arm.disabled=ready&&gaps[section]===null;
    draw();
  }
  function reveal(i,delay=0){
    const target=effects[2*section+i];
    target.hidden=false;
    if(still.checked)return;
    target.animate([
      {transform:i?'translateY(12px)':'translateX(-20px)',opacity:0},
      {transform:i?'translateY(-2px)':'translateX(2px)',opacity:1,offset:.72},
      {transform:'translate(0)',opacity:1}
    ],{duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.72,.28,1)'});
  }
  stage.addEventListener('click',event=>{
    if(!ready)return;
    if(start===null){
      start=event.timeStamp;
      reveal(0);
      arm.disabled=false;
      stage.setAttribute('aria-label','Zweiter Klick · '+names[section][1]);
      status.textContent='Noch einmal für „'+names[section][1]+'“.';
      return;
    }
    reveal(1);
    // Commit the pair together. Switching away after click one preserves both
    // the previous complete take and the timing of the other section.
    gaps[section]=Math.max(0,Math.round(event.timeStamp-start));
    start=null;
    ready=false;
    play.disabled=false;
    stage.disabled=true;
    stage.setAttribute('aria-label','Probe abgeschlossen');
    draw();
    status.textContent='Abstand zwischen beiden Klicks · '+seconds(gaps[section]);
    if(!event.detail)play.focus({preventScroll:true});
  });
  arm.addEventListener('click',()=>{prepare(true);stage.focus();});
  play.addEventListener('click',()=>{
    prepare(false);
    reveal(0);
    reveal(1,gaps[section]);
    status.textContent=still.checked?'Beide Inhalte sofort sichtbar.':'Wiedergabe · '+seconds(gaps[section])+' Klickabstand';
  });
  sections.forEach((button,i)=>button.addEventListener('click',()=>{
    if(section===i)return;
    section=i;
    sections.forEach(target=>target.setAttribute('aria-pressed',String(target===button)));
    prepare(false);
  }));
  function preference(){
    still.checked=still.disabled=reduced.matches;
    prepare(false);
  }
  still.addEventListener('change',()=>prepare(false));
  reduced.addEventListener('change',preference);
  window.addEventListener('hashchange',()=>{if(location.hash!=='#probe124')prepare(false);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&location.hash==='#probe124')prepare(false);});
  demo.querySelector('.rehearse124').hidden=false;
  preference();
}

// A normal pointer-down stays native for caret placement, keyboard entry and
// selection. Capture only after a deliberate, horizontal change of one step.
for(const field of document.querySelectorAll('input:is([type=number],[inputmode=decimal],[inputmode=numeric])')){
  if(field.type==='range')continue;
  const decimal=field.inputMode==='decimal';
  const percentage=()=>field.hasAttribute('data-occupancy') || (field===attendanceEditor && field.inputMode==='decimal');
  const night=field.closest('.night-input');
  const limit=decimal?(field.closest('#preise123')?99.99:field.closest('#abschlag111')?9999.99:99999.99):999999;
  const min=field.min?Number(field.min):field.inputMode==='numeric'&&field.type!=='number'?1:0;
  const max=()=>percentage()?100:field.max?Number(field.max):limit;
  const step=()=>percentage() ? .5 : Number(field.step)>0 ? Number(field.step) : decimal ? .01 : 1;
  let drag,entry;
  field.addEventListener('focus',()=>{entry=field.value});
  field.addEventListener('keydown',e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(e.key==='Escape'&&entry!=null&&field.value!==entry){
      e.preventDefault();
      e.stopPropagation();
      field.value=entry;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    const edge=field.closest('.focal113-controls')&&['Home','End'].includes(e.key);
    const arrow=field.type!=='number'&&['ArrowUp','ArrowDown'].includes(e.key);
    if(!edge&&!arrow)return;
    e.preventDefault();
    const current=Number(field.value.replace(',','.').replace(/\s*%$/,''));
    const next=edge?(e.key==='Home'?min:max()):(Number.isFinite(current)?current:min)+(e.key==='ArrowUp'?step():-step());
    setValue(next);
  });
  function setValue(next){
    const value=Math.max(min,Math.min(max(),next));
    const text=percentage()?String(Math.round(value*2)/2).replace('.',','):decimal?value.toFixed(2).replace('.',','):String(Number(value.toFixed(8)));
    if(text===field.value)return;
    field.value=text;
    field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function end(e){
    if(!drag||drag.id!==e.pointerId)return;
    const was=drag;
    drag.events.abort();
    drag=null;
    if(field.hasPointerCapture(e.pointerId))field.releasePointerCapture(e.pointerId);
    if(!was.moved)return;
    if(e.type==='pointercancel'){
      field.value=was.value;
      field.dispatchEvent(new Event('input',{bubbles:true}));
    }else if(was.value!==field.value)field.dispatchEvent(new Event('change',{bubbles:true}));
    if(night)field.blur();
  }
  field.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||field.disabled||field.readOnly||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return;
    if(night&&field===document.activeElement)return;
    const value=field.value.trim();
    const number=Number(value.replace(',','.'));
    if(!value||!Number.isFinite(number)||number<min||number>max())return;
    drag?.events.abort();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,value,number,moved:false,events:new AbortController()};
    const options={signal:drag.events.signal,capture:true};
    const cancel=()=>{if(drag)end({type:'pointercancel',pointerId:drag.id})};
    window.addEventListener('keydown',event=>{
      if(event.key!=='Escape')return;
      event.stopImmediatePropagation();
      event.preventDefault();
      cancel();
    },options);
    window.addEventListener('blur',cancel,{signal:drag.events.signal});
    window.addEventListener('pointermove',move,options);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,end,options);
  });
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!(e.buttons&1))return end(e);
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved){
      if(Math.abs(dy)>Math.max(6,Math.abs(dx)))return end(e);
      if(Math.abs(dx)<8)return;
      field.setPointerCapture(e.pointerId);
      field.focus({preventScroll:true});
      drag.moved=true;
    }
    setValue(drag.number+Math.trunc(dx/8)*step());
  }
}

// Both the preview and the PNG use this canvas. Delay font work and backing
// store allocation until the exercise opens, then update only changed styles.
for(const demo of document.querySelectorAll('#vorlagen125')){
  const controls=demo.querySelector('.style125');
  const title=controls.querySelector('input'),font=controls.querySelector('select');
  const status=demo.querySelector('[role=status]');
  const gallery=demo.querySelector('.layouts125');
  const layouts=[...gallery.children].map((section,i)=>{
    const canvas=section.querySelector('canvas'),save=section.querySelector('button');
    const name=section.querySelector('h3').textContent;
    save.addEventListener('click',()=>{
      canvas.toBlob(blob=>{
        if(!blob){status.textContent='Export fehlgeschlagen. Versuche es erneut.';return;}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download=name+'-Vorlage.png';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      });
    });
    return {i,name,canvas,save,description:section.querySelector('p')};
  });
  function paint({i,name,canvas,save,description},heading,family,accent){
    const w=Number(canvas.dataset.width),h=Number(canvas.dataset.height);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const c=canvas.getContext('2d');
    const x=.016*w*h/(w+h),margin=8*x;
    const dark='#0f1728',white='#f8fafb';
    function rect(color,left,top,width,height){
      c.fillStyle=color;c.fillRect(left,top,width,height);
    }
    function text(value,top,size,left=margin,color=dark,weight=400){
      c.font=weight+' '+size+'px Inter, sans-serif';c.fillStyle=color;c.fillText(value,left,top);
    }
    function disc(cx,cy,radius,color){
      c.fillStyle=color;c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.fill();
    }
    rect(i===2?white:dark,0,0,w,h);
    if(i===2){
      rect(accent,margin,margin,12*x,2*x);
      text('Rechnung',margin+12*x,6*x,margin,dark,700);
      text('MUSTER',margin+12*x,3*x,w-margin-14*x);
      rect(accent,margin,55*x,w-2*margin,8*x);
      text('Druckauftrag',60*x,3*x,margin+2*x,dark,700);
      text('Netto',60*x,3*x,w-margin-17*x,dark,700);
      text('20 Plakate',73*x,3.3*x);
      text('50,00 €',73*x,3.3*x,w-margin-17*x);
      text('120 Einladungen',82*x,3.3*x);
      text('162,00 €',82*x,3.3*x,w-margin-17*x);
      rect(dark,margin,88*x,w-2*margin,.2*x);
      text('19 % Umsatzsteuer',98*x,3.3*x);
      text('40,28 €',98*x,3.3*x,w-margin-17*x);
      text('Brutto',111*x,3.6*x,margin,dark,700);
      text('252,28 €',111*x,3.6*x,w-margin-17*x,dark,700);
      text('Sternwarte  /  11. September 2027',h-margin,3*x);
    }else{
      const sky=c.createLinearGradient(0,h*.44,0,h);
      sky.addColorStop(0,dark);sky.addColorStop(.63,accent);sky.addColorStop(.83,dark);
      rect(sky,0,0,w,h);
      disc(w*.81,h*.68,h*.16,accent);
      disc(w*.77,h*.69,h*.09,white);
      disc(w*.66,h*2.35,h*1.6,dark);
      for(const [u,v] of [[.72,.23],[.81,.16],[.92,.36],[.63,.40],[.42,.61],[.15,.66]])disc(w*u,h*v,x*.39,white);
      text('STERNWARTE',margin+3*x,3*x,margin,white,700);
      text('11. September 2027',h-margin,4*x,margin,white,700);
    }
    // Fit up to two intact lines. No clipping mask or horizontal stretching.
    const maxWidth=i===1?w*.57:w-margin*2;
    let size=[10,11,6][i]*x,lines=[],fits=false;
    for(;size>=x*(i===2?4:7);size-=x*.25){
      c.font=family.replace('1px',size+'px');
      lines=[];
      for(const word of heading.split(/\s+/)){
        const joined=[lines.at(-1),word].filter(Boolean).join(' ');
        if(lines.length&&c.measureText(joined).width<=maxWidth)lines[lines.length-1]=joined;
        else lines.push(word);
      }
      if(heading&&lines.length<=2&&lines.every(line=>c.measureText(line).width<=maxWidth)){fits=true;break;}
    }
    if(fits){
      c.fillStyle=i===2?dark:white;
      lines.forEach((value,k)=>c.fillText(value,margin,[.28,.37,.24][i]*h+k*size*1.18));
    }else text(heading?'Titel zu lang':'Titel fehlt',h*.3,4*x,margin,i===2?dark:white,700);
    save.disabled=!fits;
    description.textContent=fitLabel();
    function fitLabel(){
      return fits?w+' × '+h+' px · Titel passt':heading?'Titel kürzen oder Schrift wechseln.':'Gib einen Titel ein.';
    }
    canvas.setAttribute('aria-label',name+' · '+(fits?heading:description.textContent));
    return fits;
  }
  let pending=false,loaded=false;
  function refresh(){
    if(!loaded||location.hash!=='#vorlagen125'||pending)return;
    pending=true;
    requestAnimationFrame(()=>{
      pending=false;
      const accent=controls.querySelector('input:checked').value;
      const heading=title.value.trim();
      const failed=layouts.filter(item=>!paint(item,heading,font.value,accent));
      status.textContent=failed.length?'Bitte prüfe '+failed.map(item=>item.name).join(' und ')+'.':'Jede PNG enthält genau die sichtbare Vorlage.';
    });
  }
  controls.addEventListener('input',refresh);
  controls.querySelector('button').addEventListener('click',()=>{
    font.selectedIndex=0;
    title.value=title.defaultValue;
    controls.querySelector('input[type=radio]').checked=true;
    refresh();
  });
  async function open(){
    if(location.hash!=='#vorlagen125')return;
    if(!loaded){
      status.textContent='Vorlagen werden vorbereitet …';
      try {
        await Promise.all(['800 32px Kulinna','400 32px Inter','700 32px Inter'].map(style=>document.fonts.load(style)));
      }catch{status.textContent='Schriften fehlen. Lade die Seite erneut.';return;}
      controls.hidden=gallery.hidden=false;
      loaded=true;
    }
    refresh();
  }
  window.addEventListener('hashchange',open);
  open();
}

for(const demo of document.querySelectorAll('#material126')){
  const note=demo.querySelector('textarea');
  const start=demo.querySelector('[data-start126]'),apply=demo.querySelector('[data-apply126]');
  const cancel=demo.querySelector('[data-cancel126]'),reset=demo.querySelector('[data-reset126]');
  const status=demo.querySelector('[role=status]'),preview=demo.querySelector('ol');
  const empty=demo.querySelector('.empty126'),options=demo.querySelector('.duplicates126');
  const collator=new Intl.Collator('de',{numeric:true});
  let before=null,after;
  function clear(message){
    before=null;
    after=null;
    options.replaceChildren();
    preview.replaceChildren();
    empty.hidden=start.hidden=false;
    options.hidden=apply.hidden=cancel.hidden=true;
    status.textContent=message;
  }
  function review(){
    before=note.value;
    const groups=new Map();
    before.split('\n').forEach((value,i)=>{
      const name=value.trim();
      if(!name)return;
      // Only propose removing exact duplicates. Similar words remain separate.
      if(!groups.has(name))groups.set(name,{name,lines:[],keep:false});
      groups.get(name).lines.push(i+1);
    });
    if(!groups.size){
      clear('Gib mindestens einen Gegenstand ein.');
      note.focus();
      return;
    }
    const items=[...groups.values()].sort((a,b)=>collator.compare(a.name,b.name));
    const duplicates=items.filter(item=>item.lines.length>1);
    function draw(){
      after=[];
      const lines=[];
      for(const {name,lines:refs,keep} of items){
        for(let i=0;i<(keep?refs.length:1);i++){
          after.push(name);
          const line=document.createElement('li');
          line.textContent=name;
          if(i)line.dataset.retained126='';
          lines.push(line);
        }
      }
      preview.replaceChildren(...lines);
      const difference=items.reduce((sum,item)=>sum+item.lines.length,0)-after.length;
      status.textContent=(difference===1?'Eine Zeile entfällt.':difference?difference+' Zeilen entfallen.':'Alle Einträge bleiben erhalten.')+' Die Notiz ist noch unverändert.';
    }
    for(const item of duplicates){
      const option=demo.querySelector('template').content.firstElementChild.cloneNode(true);
      option.querySelector('b').textContent=item.name;
      option.querySelector('small').textContent='Zeilen '+item.lines.join(' und ');
      const toggle=option.querySelector('button');
      function label(){
        const action=item.keep?'Doch zusammenfassen':'Löschung verwerfen';
        toggle.querySelector('span').textContent=action;
        toggle.setAttribute('aria-label',action+' · '+item.name);
        option.classList.toggle('kept126',item.keep);
      }
      toggle.addEventListener('click',()=>{item.keep=!item.keep;label();draw();});
      label();
      options.append(option);
    }
    if(!duplicates.length)options.textContent='Keine doppelten Einträge.';
    options.hidden=apply.hidden=cancel.hidden=false;
    start.hidden=empty.hidden=true;
    draw();
    (options.querySelector('button')||apply).focus({preventScroll:true});
  }
  start.addEventListener('click',review);
  note.addEventListener('input',()=>{
    if(before!==null)clear('Die Notiz hat sich geändert. Sortiere sie erneut.');
    else status.textContent='';
  });
  apply.addEventListener('click',()=>{
    if(note.value!==before)return clear('Die Notiz hat sich geändert. Sortiere sie erneut.');
    note.value=after.join('\n');
    clear('Die sortierte Liste steht jetzt in Notes. Nur die Übung in diesem Tab wurde geändert.');
    note.focus();
  });
  cancel.addEventListener('click',()=>{clear('Vorschlag verworfen. Die Notiz bleibt unverändert.');start.focus();});
  reset.addEventListener('click',()=>{note.value=note.defaultValue;clear('');note.focus();});
  demo.querySelector('.materials126').hidden=reset.hidden=false;
}

// A peek borrows the other view. The editor and its selection stay local.
// Only the public citation is fetched, once, on first use.
for(const panel of document.querySelectorAll('#wechsel128')){
  const desk=panel.querySelector('.desk128');
  const [write,refs]=desk.querySelectorAll('.bar128 strong');
  const action=desk.querySelector('button');
  const text=desk.querySelector('textarea');
  const source=desk.querySelector('article');
  let showing=false,hold=null,point,top=0,request;
  async function load(){
    if(request||source.childElementCount)return;
    const controller=request=new AbortController();
    source.textContent='Quelle wird geladen …';
    try{
      const response=await fetch('/muster/quelle-128.json',{signal:controller.signal,credentials:'omit'});
      if(!response.ok)throw Error();
      const p=await response.json();
      if(controller.signal.aborted)return;
      const title=document.createElement('h3'),finding=document.createElement('p'),cite=document.createElement('cite');
      title.textContent=p.title;
      finding.textContent=p.finding+'.';
      cite.textContent='Roediger & Karpicke (2006) · '+p.journal+' '+p.volume+' ('+p.issue+'), S. '+p.pages.join('–')+' · DOI '+p.doi;
      source.replaceChildren(finding,title,cite);
    }catch{
      if(!controller.signal.aborted)source.textContent='Quelle nicht erreichbar. Gehe zurück und öffne sie erneut.';
    }finally{
      if(request===controller)request=null;
    }
  }
  function show(next){
    if(showing===next)return;
    if(next){
      point={start:text.selectionStart,end:text.selectionEnd,direction:text.selectionDirection,top:text.scrollTop,left:text.scrollLeft};
      load();
    }else{
      top=source.scrollTop;
      request?.abort();
      request=null;
    }
    showing=next;
    write.hidden=text.hidden=next;
    refs.hidden=source.hidden=!next;
    action.textContent=next?'Zurück':'Quelle';
    action.setAttribute('aria-expanded',String(next));
    if(next)source.scrollTop=top;
    else{
      text.setSelectionRange(point.start,point.end,point.direction);
      text.scrollTop=point.top;
      text.scrollLeft=point.left;
    }
  }
  function finish(stay,focus=true){
    if(!hold)return;
    const before=hold;
    hold=null;
    before.events.abort();
    if(!stay)show(!showing);
    if(focus){
      const target=stay?(showing?source:text):before.focus;
      target.focus({preventScroll:true});
      if(target===text){text.scrollTop=point.top;text.scrollLeft=point.left}
    }
  }
  function start(pointer){
    if(hold)return;
    const focus=desk.contains(document.activeElement)?document.activeElement:action;
    const events=new AbortController();
    const options={signal:events.signal,capture:true};
    hold={focus,events};
    show(!showing);
    window.addEventListener('keydown',e=>{
      if(!['Escape','Enter','F9','Tab'].includes(e.key))return;
      if(e.key!=='Tab')e.preventDefault();
      if(e.key!=='F9')finish(e.key==='Enter');
    },options);
    for(const name of ['blur','pagehide','hashchange'])window.addEventListener(name,()=>finish(false,false),{signal:events.signal});
    if(pointer){
      const id=pointer.pointerId;
      action.setPointerCapture(id);
      const release=e=>{
        if(e.pointerId===id)finish(e.type==='pointerup'&&e.timeStamp-pointer.timeStamp<350);
      };
      for(const name of ['pointerup','pointercancel','lostpointercapture'])action.addEventListener(name,release,options);
    }else{
      window.addEventListener('keyup',e=>{if(e.key==='F9')finish(false)},options);
    }
  }
  desk.addEventListener('keydown',e=>{
    if(e.key!=='F9'||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    e.preventDefault();
    if(!e.repeat)start();
  });
  action.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();
    start(e);
  });
  action.addEventListener('contextmenu',e=>e.preventDefault());
  action.addEventListener('click',e=>{
    if(e.detail||hold)return;
    show(!showing);
    (showing?source:text).focus({preventScroll:true});
  });
  desk.addEventListener('keydown',e=>{
    if(!hold&&showing&&e.key==='Escape'){
      e.preventDefault();
      show(false);
      text.focus({preventScroll:true});
    }
  });
  desk.hidden=false;
}

// Keep the fragment links intact so history and the unfiltered no-script index still work.
const lessonIndex = document.querySelector('.lesson-index');
if (lessonIndex) {
  const search = lessonIndex.querySelector('[role=search]');
  const input = search.querySelector('input');
  const clear = search.querySelector('button');
  const status = lessonIndex.querySelector('[role=status]');
  const normalize = value => value.toLocaleLowerCase('de-DE').normalize('NFD')
    .replace(/\p{M}/gu, '').replaceAll('ß', 'ss').replace(/([aou])e/g, '$1');
  const lessons = Array.from(lessonIndex.querySelectorAll('nav a'),
    link => ({link, title: normalize(link.textContent)}));
  let matches;
  function filter() {
    const query = normalize(input.value).trim();
    const words = query.split(/\s+/);
    matches = lessons.filter(({link, title}) => {
      const visible = words.every(word => title.includes(word));
      if (link.hidden === visible) link.hidden = !visible;
      return visible;
    });
    clear.hidden = !input.value;
    status.textContent = !query ? '' : matches.length ? matches.length + ' Treffer' :
      'Keine passende Übung. Probiere „PDF“, „Bild“ oder „Quellen“.';
  }
  function reset() {
    input.value = '';
    filter();
    input.focus();
  }
  input.addEventListener('input', filter);
  clear.addEventListener('click', reset);
  lessonIndex.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      reset();
    } else if (event.key === 'Enter' && event.target === input && matches.length) {
      event.preventDefault();
      matches[0].link.click();
    } else if (matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const index = matches.findIndex(({link}) => link === event.target);
      const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? matches.length - 1 : index - 1;
      (matches[next]?.link ?? input).focus();
    }
  });
  search.hidden = false;
  filter();
}
