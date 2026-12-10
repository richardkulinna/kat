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
