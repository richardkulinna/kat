function installToolkitControlMotion() {
  const root = document.documentElement;
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const controlSelector = "button, a[href], summary, select, [role=button], [role=tab], [role=menuitem], [role=option]";
  const directSelector = "[contenteditable=true], input, textarea, [role=slider], [draggable=true], .desktop-caption-buttons, .toolkit-caption-grip";
  let hovered;
  let pending;
  let frame;

  function reset() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    pending = undefined;
    if (!hovered) return;
    const control = hovered.control;
    control.removeAttribute("data-toolkit-ui-pull");
    control.style.removeProperty("--toolkit-control-pull-x");
    control.style.removeProperty("--toolkit-control-pull-y");
    hovered = undefined;
  }

  function paint() {
    frame = undefined;
    if (!hovered || !pending || !hovered.control.isConnected) { reset(); return; }
    const {x, y} = pending;
    const {control, box} = hovered;
    const inside = x > box.left + 3 && x < box.right - 3 && y > box.top + 3 && y < box.bottom - 3;
    const factor = inside ? 1.35 : 0;
    const dx = (2 * (x - box.left) / box.width - 1) * factor;
    const dy = (2 * (y - box.top) / box.height - 1) * factor;
    control.style.setProperty("--toolkit-control-pull-x", dx.toFixed(2) + "px");
    control.style.setProperty("--toolkit-control-pull-y", dy.toFixed(2) + "px");
    control.setAttribute("data-toolkit-ui-pull", "");
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || event.buttons || !fine.matches || reduce.matches || root.dataset.motion === "reduce") {
      if (hovered) reset();
      return;
    }
    const control = event.target instanceof Element && event.target.closest(controlSelector);
    if (!control || control.matches(":disabled, [aria-disabled=true]") || control.closest(directSelector)) {
      if (hovered) reset();
      return;
    }
    if (hovered?.control !== control) {
      reset();
      const box = control.getBoundingClientRect();
      if (!box.width || !box.height) return;
      hovered = {control, box};
    }
    pending = {x: event.clientX, y: event.clientY};
    frame ??= requestAnimationFrame(paint);
  }, {passive: true});

  for (const event of ["pointerdown", "pointercancel", "keydown", "visibilitychange", "kulinna:workspace-changed"]) {
    document.addEventListener(event, reset, {capture: true, passive: true});
  }
  document.documentElement.addEventListener("pointerleave", reset, {passive: true});
  document.addEventListener("scroll", reset, {capture: true, passive: true});
  window.addEventListener("resize", reset);
  fine.addEventListener("change", reset);
  reduce.addEventListener("change", reset);
  new MutationObserver(reset).observe(root, {attributes: true, attributeFilter: ["data-motion"]});
}
