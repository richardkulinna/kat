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
    frame.style.setProperty('--portal-preview-scale', String(screen.clientWidth / 1920));
  };
  new ResizeObserver(fit).observe(screen);
  fit();

  const continuation = document.querySelector('[data-portal-continue]');
  const feedback = document.querySelector('[data-preview-feedback]');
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
