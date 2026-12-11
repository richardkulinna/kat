function toolkitPositionLinkedMenu(surface, invoker) {
  const anchor = toolkitLinkedMenuAnchor(invoker);
  if (!anchor || anchor === invoker) return;
  const viewportBinding = new AbortController();
  const edge = 8;
  const gap = 5;
  let frame;
  function place() {
    frame = undefined;
    if (!surface.open || !anchor.isConnected) return;
    const scale = toolkitInterfaceScale();
    const {left, top, bottom} = toolkitInterfaceRect(anchor);
    const width = document.documentElement.clientWidth / scale;
    const height = document.documentElement.clientHeight / scale;
    const below = Math.max(0, height - bottom - gap - edge);
    const above = Math.max(0, top - gap - edge);

    // Measure against the viewport before selecting a side, even after a previous clamp.
    surface.style.setProperty("--toolkit-linked-width", Math.max(1, width - 2 * edge) + "px");
    surface.style.setProperty("--toolkit-linked-height", Math.max(1, height - 2 * edge) + "px");
    const down = surface.offsetHeight <= below || below >= above;
    surface.toggleAttribute("data-toolkit-menu-above", !down);
    surface.style.setProperty("--toolkit-linked-height", Math.max(1, down ? below : above) + "px");
    const rightEdge = Math.max(edge, width - surface.offsetWidth - edge);
    const bottomEdge = Math.max(edge, height - surface.offsetHeight - edge);
    const menuTop = down ? bottom + gap : top - gap - surface.offsetHeight;
    surface.style.setProperty("--toolkit-linked-left", Math.max(edge, Math.min(left, rightEdge)) + "px");
    surface.style.setProperty("--toolkit-linked-top", Math.max(edge, Math.min(menuTop, bottomEdge)) + "px");
  }
  function schedule(event) {
    if (event.target instanceof Node && surface.contains(event.target)) return;
    frame ??= requestAnimationFrame(place);
  }
  surface.setAttribute("data-toolkit-linked-menu", "");
  place();
  const {signal} = viewportBinding;
  window.addEventListener("resize", schedule, {signal});
  window.addEventListener("scroll", schedule, {signal, capture:true, passive:true});
  window.visualViewport?.addEventListener("resize", schedule, {signal});
  surface.addEventListener("close", () => {
    viewportBinding.abort();
    cancelAnimationFrame(frame);
  }, {once:true});
}
