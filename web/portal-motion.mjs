const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
if (motion.matches) {
  for (const link of document.querySelectorAll('[data-cursor-link]')) {
    let origin;
    const reset = () => {
      origin = undefined;
      link.style.removeProperty('--cursor-x');
      link.style.removeProperty('--cursor-y');
    };
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') origin = link.getBoundingClientRect();
    });
    link.addEventListener('pointermove', event => {
      if (!origin || !motion.matches) return;
      const x = (event.clientX - origin.left) / origin.width * 2 - 1;
      const y = (event.clientY - origin.top) / origin.height * 2 - 1;
      const factor = 2 / Math.max(1, Math.hypot(x, y));
      link.style.setProperty('--cursor-x', x * factor + 'px');
      link.style.setProperty('--cursor-y', y * factor + 'px');
    });
    link.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
  }
}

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

const track = document.querySelector('#portal-app-track');
if (track) {
  const controls = document.querySelector('.portal-app-controls');
  const previous = controls.querySelector('[data-app-previous]');
  const next = controls.querySelector('[data-app-next]');
  const position = controls.querySelector('[data-app-position]');
  const announcement = controls.querySelector('[data-app-announcement]');
  const slides = [...track.children];
  const links = slides.map(slide => slide.querySelector('h3 a'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0;
  let requested = null;
  let timer;

  const nearest = () => Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / (track.clientWidth || 1))));
  const render = index => {
    position.value = `${index + 1} / ${slides.length}`;
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === slides.length - 1));
    links.forEach((link, slide) => { link.tabIndex = slide === index ? 0 : -1; });
  };
  const settle = () => {
    requested = null;
    const index = nearest();
    render(index);
    if (index === selected) return;
    selected = index;
    announcement.textContent = `${slides[index].querySelector('h3 span').textContent}, ${index + 1} von ${slides.length}`;
  };
  const show = index => {
    if (index < 0 || index >= slides.length || index === (requested ?? nearest())) return;
    requested = index;
    render(index);
    track.scrollTo({left: slides[index].offsetLeft, behavior: reduce.matches ? 'instant' : 'smooth'});
  };

  render(nearest());
  controls.hidden = false;
  previous.addEventListener('click', () => show((requested ?? nearest()) - 1));
  next.addEventListener('click', () => show((requested ?? nearest()) + 1));
  track.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(settle, 140);
  }, {passive: true});
  track.addEventListener('keydown', event => {
    if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey) return;
    const index = requested ?? nearest();
    const target = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: slides.length - 1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    show(target);
  });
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
