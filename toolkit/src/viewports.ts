export function installViewports(): void {
  // Only the document counts towards the width, never the surrounding pasteboard.
  const pages = new Map([
    ["#writer-scroll",".writer-sheet,.writer-paper"],
    ["#pdf-viewer",".pdf-sheet-frame"],
    ["#slides-viewport","#slides-stage"],
    ["#design-viewport","#design-artboard"],
    ["#motion-viewport","#motion-canvas"],
    [".invoice-editorial-paper-scroll",".invoice-editorial-paper"],
  ]);
  // Track only visible pages. A resize of one sheet must not measure every editor.
  const dirty = new Map<HTMLElement, Element | null>();
  let frame = 0;
  function flush() {
    frame = 0;
    const writes: [HTMLElement, boolean][] = [];
    for (const [port, page] of dirty) {
      const available = port.clientWidth;
      if (!available) continue;
      const width = page?.getBoundingClientRect().width || 0;
      const fits = width > 0 && width <= available + 0.5;
      if (port.hasAttribute("data-sheet-fits") !== fits) writes.push([port, fits]);
    }
    dirty.clear();
    for (const [port, fits] of writes) port.toggleAttribute("data-sheet-fits", fits);
  }
  const watched = new WeakSet<HTMLElement>();
  function connect() {
    for (const [selector, child] of pages) {
      const port = document.querySelector<HTMLElement>(selector);
      if (!port || watched.has(port)) continue;
      watched.add(port);
      let page: Element | null = null;
      const schedule = () => {
        dirty.set(port, page);
        if (!frame) frame = requestAnimationFrame(flush);
      };
      const sizes = new ResizeObserver(schedule);
      const styles = new MutationObserver(schedule);
      const bind = () => {
        page = port.querySelector(child);
        sizes.disconnect();
        styles.disconnect();
        sizes.observe(port);
        for (let node = page; node && node !== port; node = node.parentElement) {
          sizes.observe(node);
          styles.observe(node, {attributeFilter:["style","class"]});
        }
        schedule();
      };
      new MutationObserver(records => {
        if (page && !port.contains(page) || records.some(record =>
          [...record.addedNodes].some(n => n instanceof Element && (n.matches(child) || n.querySelector(child))))) bind();
      }).observe(port, {subtree:true, childList:true});
      bind();
    }
  }
  connect();
  document.addEventListener("kulinna:workspace-changed", connect);
}
