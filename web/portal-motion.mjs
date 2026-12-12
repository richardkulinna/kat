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
document.querySelectorAll('.portal-apps, .portal-product').forEach(section => portalEntrances.observe(section));

const screen = document.querySelector('.portal-preview-screen:has(iframe)');
if (screen) {
  const frame = screen.querySelector('iframe');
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

const gallery = document.querySelector('.portal-apps');
if (gallery) {
  const track = gallery.querySelector('#portal-app-track');
  const controls = gallery.querySelector('.portal-app-controls');
  const previous = controls.querySelector('[data-app-previous]');
  const next = controls.querySelector('[data-app-next]');
  const announcement = controls.querySelector('[data-app-announcement]');
  const slides = [...track.children];
  const links = slides.map(slide => slide.querySelector('h3 a'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function repeat(slide) {
    const copy = slide.cloneNode(true);
    copy.inert = true;
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelector('.portal-app-screen').loading = 'eager';
    return copy;
  }

  const last = slides.length;
  const firstSlot = repeat(slides[last - 1]);
  const lastSlot = repeat(slides[0]);
  track.prepend(firstSlot);
  track.append(lastSlot);
  const slots = [firstSlot, ...slides, lastSlot];
  const realSlot = slot => slot === 0 ? last : slot === last + 1 ? 1 : slot;
  const nearestSlot = () => Math.min(last + 1, Math.max(0, Math.round(track.scrollLeft / (track.clientWidth || 1))));
  const scrollToSlot = (slot, behavior = 'instant') => track.scrollTo({left: slots[slot].offsetLeft, behavior});

  let selected = 1;
  let moving = false;
  let manual = false;
  let queued = 0;
  let inView = false;
  let hovered = false;
  let paused = false;
  let autoplay;
  let scrollTimer;
  let width = track.clientWidth;

  function render(slot, announce = false) {
    if (announce && selected !== slot) announcement.textContent = links[slot - 1].querySelector('span').textContent;
    selected = slot;
    slides.forEach((slide, index) => {
      slide.toggleAttribute('data-app-current', index + 1 === slot);
      links[index].tabIndex = index + 1 === slot ? 0 : -1;
    });
  }

  function schedulePlayback() {
    clearTimeout(autoplay);
    if (!inView || document.hidden || hovered || gallery.contains(document.activeElement) || paused || reduce.matches || moving) return;
    autoplay = setTimeout(() => step(1), 6500);
  }

  function settle() {
    const physical = nearestSlot();
    const slot = realSlot(physical);
    if (physical !== slot) scrollToSlot(slot);
    render(slot, manual);
    moving = false;
    manual = false;
    if (queued) {
      const direction = Math.sign(queued);
      queued -= direction;
      step(direction, true);
    } else schedulePlayback();
  }

  function select(slot, byUser, instantly = false) {
    manual = byUser;
    moving = true;
    clearTimeout(autoplay);
    if (Math.abs(track.scrollLeft - slots[slot].offsetLeft) < 1) settle();
    else scrollToSlot(slot, instantly || reduce.matches ? 'instant' : 'smooth');
  }

  function step(direction, byUser = false) {
    if (byUser) paused = true;
    if (moving) {
      if (byUser) queued = Math.max(-last, Math.min(last, queued + direction));
      return;
    }
    const physical = nearestSlot();
    const slot = realSlot(physical);
    if (physical !== slot) scrollToSlot(slot);
    select(slot + direction, byUser);
  }

  function suspendPlayback() {
    if (moving && !manual) {
      scrollToSlot(nearestSlot());
      settle();
    }
    schedulePlayback();
  }

  track.dataset.appLoop = '';
  track.setAttribute('aria-describedby', 'portal-app-shortcuts');
  scrollToSlot(1);
  render(1);
  controls.hidden = false;
  previous.addEventListener('click', () => step(-1, true));
  next.addEventListener('click', () => step(1, true));
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(settle, 120);
  }, {passive: true});
  track.addEventListener('pointerdown', () => {
    paused = true;
    suspendPlayback();
    manual = true;
  }, {passive: true});
  track.addEventListener('keydown', event => {
    if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1, true);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      queued = 0;
      paused = true;
      select(event.key === 'Home' ? 1 : last, true, true);
    } else if (event.key === ' ') {
      event.preventDefault();
      paused = !paused;
      announcement.textContent = reduce.matches ? 'Automatischer Wechsel bei reduzierter Bewegung aus.' :
        paused ? 'Automatischer Wechsel pausiert.' : 'Automatischer Wechsel wieder eingeschaltet.';
      schedulePlayback();
    }
  });

  gallery.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    hovered = true;
    suspendPlayback();
  });
  gallery.addEventListener('pointerleave', () => { hovered = false; schedulePlayback(); });
  gallery.addEventListener('focusin', suspendPlayback);
  gallery.addEventListener('focusout', () => queueMicrotask(schedulePlayback));
  document.addEventListener('visibilitychange', suspendPlayback);
  reduce.addEventListener('change', suspendPlayback);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= .4;
    if (inView) schedulePlayback();
    else suspendPlayback();
  }, {threshold: .4}).observe(track);
  new ResizeObserver(() => {
    if (track.clientWidth === width) return;
    width = track.clientWidth;
    scrollToSlot(selected);
    settle();
  }).observe(track);
}

for (const access of document.querySelectorAll('.account-access')) {
  const toolkit = access.querySelector('[name="toolkit"]');
  const references = access.querySelector('[name="toolkit_references"]');
  const ai = access.querySelector('[name="managed_reference_ai"]');
  const dependency = access.querySelector('[data-reference-dependency]');
  const refreshDependency = () => {
    ai.disabled = !toolkit.checked || !references.checked;
    dependency.hidden = !ai.disabled;
  };
  access.addEventListener('change', refreshDependency);
  refreshDependency();

  for (const product of access.querySelectorAll('.grant-product')) {
    const apps = [...product.querySelectorAll('.grant-apps input')];
    const count = product.querySelector('[data-grant-count]');
    const unit = product.querySelector('[name="toolkit"]') ? 'Apps' : 'Werkzeugen';
    const refreshCount = () => {
      count.value = apps.filter(app => app.checked).length + ' von ' + apps.length + ' ' + unit;
    };
    for (const button of product.querySelectorAll('[data-grant-selection]')) {
      button.hidden = false;
      button.addEventListener('click', () => {
        for (const app of apps) app.checked = button.dataset.grantSelection === 'all';
        refreshCount();
        refreshDependency();
      });
    }
    product.addEventListener('change', refreshCount);
  }
}

const finder = document.querySelector('.portal-finder');
if (finder) {
  const input = finder.querySelector('input');
  const clear = finder.querySelector('button');
  const status = finder.querySelector('[role=status]');
  const normalize = value => value.toLocaleLowerCase('de-DE').normalize('NFD')
    .replace(/\p{M}/gu, '').replaceAll('ß', 'ss').replace(/([aou])e/g, '$1');
  const items = [...finder.querySelectorAll('li')].map(item => ({
    item, link: item.querySelector('a'), search: normalize(item.textContent + ' ' + item.dataset.keywords),
  }));
  let matches = items;
  function filter() {
    const words = normalize(input.value).trim().split(/\s+/);
    matches = items.filter(({item, search}) => {
      item.hidden = !words.every(word => search.includes(word));
      return !item.hidden;
    });
    clear.hidden = !input.value;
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
    if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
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
