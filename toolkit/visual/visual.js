;(() => {
  const root = document.documentElement;
  const rail = document.getElementById("at-rail");
  if (root.dataset.toolkitIsolated) rail.querySelector(".at-logo").disabled = true;
  const peek = document.createElement("div");
  peek.id = "kt-peek";
  peek.hidden = true;
  peek.setAttribute("aria-hidden", "true");
  document.body.append(peek);

  // Keep a deliberate first hover. Once open, crossing to a neighbour is fast.
  const dwell = 190, firstPreviewExtra = 80, switchDwell = 65;
  const scenes = new Map();
  function previewScene(area) {
    // Folder names and counts are live. Only the immutable SVG artwork is reusable.
    if (area === "home") return window.ktFolderPreview77();
    if (!scenes.has(area)) {
      const template = document.createElement("template");
      template.innerHTML = window.ktScene(area) || "<div>" + window.atCovers.join("") + "</div>";
      scenes.set(area, template.content.firstElementChild);
    }
    return scenes.get(area);
  }
  let expandTimer, closeTimer, previewTimer, target, selectingAcrossRail = false;
  const hoverGrace = 350;
  let gapTimer, displayed, render118;
  function cancel118(){
    clearTimeout(previewTimer);
    render118?.abort();
    render118=undefined;
  }
  window.ktCancelRail118=dismiss;
  function crossGap() {
    cancel118();
    target?.closest("nav")?.removeAttribute("data-point128");
    target?.removeAttribute("data-kt-pointed");
    target = null;
    if (!peek.hidden && !gapTimer) gapTimer = setTimeout(dismiss, hoverGrace);
  }
  function dismiss() {
    clearTimeout(gapTimer);
    gapTimer = displayed = undefined;
    cancel118();
    target?.closest("nav")?.removeAttribute("data-point128");
    target?.removeAttribute("data-kt-pointed");
    target = null;
    peek.hidden = true;
    if (peek.firstChild) peek.replaceChildren();
  }
  function collapse() {
    window.removeEventListener("pointermove", checkCapture, true);
    selectingAcrossRail = false;
    clearTimeout(expandTimer);
    expandTimer = undefined;
    clearTimeout(closeTimer);
    closeTimer = undefined;
    dismiss();
    rail.classList.remove("kt-expanded");
  }
  function leave() {
    if (closeTimer) return;
    selectingAcrossRail = false;
    clearTimeout(expandTimer);
    expandTimer = undefined;
    crossGap();
    closeTimer = setTimeout(collapse, hoverGrace);
  }
  function expand(keyboard = false) {
    // No global hit testing while the sidebar is idle.
    window.addEventListener("pointermove", checkCapture, {capture:true, passive:true});
    clearTimeout(closeTimer);
    closeTimer = undefined;
    clearTimeout(expandTimer);
    expandTimer = undefined;
    if (keyboard) rail.classList.add("kt-expanded");
    else if (!rail.classList.contains("kt-expanded")) {
      expandTimer = setTimeout(() => rail.classList.add("kt-expanded"), dwell);
    }
  }
  function preview(button) {
    clearTimeout(closeTimer);
    closeTimer = undefined;
    cancel118();
    clearTimeout(gapTimer);
    gapTimer = undefined;
    target?.closest("nav")?.removeAttribute("data-point128");
    target?.removeAttribute("data-kt-pointed");
    target = button;
    button.closest("nav")?.setAttribute("data-point128","");
    button.setAttribute("data-kt-pointed", "");
    if (displayed === button && !peek.hidden && !peek.querySelector("[data-rail118]") && button.dataset.at && button.dataset.at !== "home") return;
    previewTimer = setTimeout(() => {
      if (!button.isConnected || button.hidden || !button.getClientRects().length || document.hidden) return dismiss();
      const zoom = Number(getComputedStyle(root).getPropertyValue("--toolkit-interface-scale")) || 1;
      // A quick preview may open mid-transition. Anchor outside the final expanded rail.
      const bounds118=rail.getBoundingClientRect();
      const transition118=rail.getAnimations().find(a=>a.transitionProperty==="width");
      const final118=parseFloat(transition118?.effect?.getKeyframes().at(-1)?.width)||0;
      const left = Math.max(bounds118.right/zoom,bounds118.left/zoom + final118) + 10;
      const top = button.getBoundingClientRect().top / zoom - 10;
      const available = innerWidth / zoom - left - 8;
      if (available < 100) return dismiss();
      const title = document.createElement("strong");
      title.textContent = button.getAttribute("aria-label");
      displayed = button;
      render118=new AbortController();
      const area=button.dataset.at;
      const scene=button.matches(".at-logo") && window.ktWindowPreview90 ? window.ktWindowPreview90()
        : window.ktLiveRail118?.(area,render118.signal) ?? previewScene(area);
      peek.replaceChildren(title,scene);
      peek.style.width = Math.min(320, available) + "px";
      peek.style.left = left + "px";
      peek.hidden = false;
      peek.style.top = Math.max(8, Math.min(innerHeight / zoom - peek.offsetHeight - 8, top)) + "px";
    }, rail.classList.contains("kt-expanded") ? switchDwell : dwell + firstPreviewExtra);
  }

  function selecting(event) {
    if (!(event.buttons & 1)) return false;
    const field = document.activeElement;
    return window.getSelection()?.isCollapsed === false ||
      (field?.matches("textarea,input") && field.selectionStart !== field.selectionEnd);
  }
  function hover(event) {
    return event.pointerType !== "touch" && !selecting(event);
  }
  rail.addEventListener("pointerenter", event => {
    selectingAcrossRail = event.pointerType !== "touch" && selecting(event);
    if (!selectingAcrossRail && event.pointerType !== "touch") expand();
  });
  // Mouseup can finish a selection over the rail without another pointerenter.
  window.addEventListener("pointerup", event => {
    if (!selectingAcrossRail || event.button !== 0) return;
    selectingAcrossRail = false;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    if (!rail.contains(element)) return;
    expand();
    const button = element.closest("[data-at],.at-logo");
    if (button) preview(button);
  }, true);
  rail.addEventListener("pointerleave", leave);
  // Native WebView2 starts a window drag with pointercancel. Keep the
  // expanded rail in place while Windows has mouse capture.
  let captionPointer;
  rail.addEventListener("pointerdown", event => {
    if (event.button===0 && event.pointerType==="mouse" && root.hasAttribute("data-desktop-caption") &&
        !event.target.closest("button,a,[draggable=true]")) captionPointer=event.pointerId;
  },true);
  window.addEventListener("pointerup",()=>{captionPointer=undefined},true);
  rail.addEventListener("pointercancel", event=>{
    const dragging=captionPointer===event.pointerId;
    captionPointer=undefined;
    if(!dragging)collapse();
  });
  // A captured pointer or a child removed by rerendering may swallow pointerleave.
  function checkCapture(event) {
    if (event.pointerType === "touch" || closeTimer || (!target && !expandTimer && !rail.classList.contains("kt-expanded"))) return;
    if (!rail.contains(event.target) || event.target.hasPointerCapture?.(event.pointerId) &&
        !rail.contains(document.elementFromPoint(event.clientX,event.clientY))) leave();
  }
  rail.addEventListener("focusin", event => {
    if (!event.target.matches(":focus-visible")) return;
    expand(true);
    const button = event.target.closest("[data-at],.at-logo");
    if (button) preview(button);
  });
  rail.addEventListener("focusout", event => {
    if (!rail.contains(event.relatedTarget) && !rail.matches(":hover")) collapse();
    else if (target === event.target) dismiss();
  });
  for (const button of rail.querySelectorAll("[data-at],.at-logo")) {
    button.removeAttribute("title");
    button.addEventListener("pointerenter", event => { if (hover(event)) preview(button); });
    button.addEventListener("pointerleave", () => { if (target === button) crossGap(); });
  }
  // Focus can remain on the old tab after the pointer has crossed a monitor edge.
  window.addEventListener("blur", collapse);
  window.addEventListener("pagehide", collapse);
  document.addEventListener("visibilitychange", () => { if (document.hidden) collapse(); });
  document.addEventListener("pointerout", event => { if (!event.relatedTarget) collapse(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") collapse();
    else dismiss();
  }, true);
  window.addEventListener("pointerdown", event => {
    if (rail.contains(event.target)) dismiss();
    else collapse();
  }, true);
  rail.addEventListener("click",collapse);
  window.addEventListener("resize", dismiss);
  window.addEventListener("scroll", dismiss, {capture:true, passive:true});
  window.ktSwap = action => {
    collapse();
    return action();
  };
})();
