// One logical unit for the entire layout viewport, including dialogs. Pinch
// zoom changes the visual viewport only, so it must not change this unit.
(() => {
  const root = document.documentElement;
  let previous, frame;
  function measure() {
    frame = 0;
    const w = innerWidth, h = innerHeight;
    if (w <= 0 || h <= 0) return;
    const unit = .016 * w * h / (w + h);
    if (unit === previous) return;
    previous = unit;
    root.style.setProperty('--x', unit + 'px');
  }
  measure();
  addEventListener('resize', () => { frame ||= requestAnimationFrame(measure); });
  addEventListener('pageshow', measure);
})();
