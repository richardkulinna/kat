function toolkitLinkedMenuAnchor(invoker) {
  const group = invoker?.closest?.(".present-new-split, .frame-split-button, [data-toolkit-menu-group]");
  return group?.querySelector("[data-toolkit-menu-primary]") ?? group?.querySelector("button") ?? invoker;
}

function toolkitPositionLinkedMenu(surface, invoker) {
  const anchor = toolkitLinkedMenuAnchor(invoker);
  if (!anchor || anchor === invoker) return;
  const viewportBinding = new AbortController();
  function place() {
    const scale = toolkitInterfaceScale();
    const {left, top, bottom} = toolkitInterfaceRect(anchor);
    const width = document.documentElement.clientWidth / scale;
    const height = document.documentElement.clientHeight / scale;
    const edge = 8;
    const gap = 5;
    const below = height - bottom - gap - edge;
    const above = top - gap - edge;
    // Reset the previous height before measuring after a resize.
    surface.style.setProperty("--toolkit-linked-width", `${width - 2 * edge}px`);
    surface.style.setProperty("--toolkit-linked-height", `${height - 2 * edge}px`);
    const down = surface.offsetHeight <= below || below >= above;
    surface.toggleAttribute("data-toolkit-menu-above", !down);
    surface.style.setProperty("--toolkit-linked-height", `${Math.max(1, down ? below : above)}px`);
    surface.style.setProperty("--toolkit-linked-left", `${Math.max(edge, Math.min(left, width - surface.offsetWidth - edge))}px`);
    surface.style.setProperty("--toolkit-linked-top", `${down ? bottom + gap : Math.max(edge, top - gap - surface.offsetHeight)}px`);
  }
  surface.setAttribute("data-toolkit-linked-menu", "");
  place();
  window.addEventListener("resize", place, {signal: viewportBinding.signal});
  surface.addEventListener("close", () => viewportBinding.abort(), {once: true});
}
