function installToolkitControlMotion() {
  const root = document.documentElement;
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const controlSelector = "button, a[href], summary, select, [role=button], [role=tab], [role=menuitem], [role=option]";
  const directSelector = "#at-rail, .document-strip, .kt-autosave, [contenteditable=true], input, textarea, [role=slider], [draggable=true], .desktop-caption-buttons, .toolkit-caption-grip";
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
    const inside = x > box.left && x < box.right && y > box.top && y < box.bottom;
    const unit = .016 * innerWidth * innerHeight / (innerWidth + innerHeight);
    const u = 2 * (x - box.left) / box.width - 1, v = 2 * (y - box.top) / box.height - 1;
    const factor = inside ? Math.min(.5 * unit, box.width * .08, box.height * .08) / Math.max(1,Math.hypot(u,v)) : 0;
    const dx = Math.sign(u) * Math.max(0,Math.min(Math.abs(u)*factor,(u<0?box.left:innerWidth-box.right)-box.width*.01));
    const dy = Math.sign(v) * Math.max(0,Math.min(Math.abs(v)*factor,(v<0?box.top:innerHeight-box.bottom)-box.height*.01));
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
