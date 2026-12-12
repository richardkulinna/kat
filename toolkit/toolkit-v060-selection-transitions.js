const toolkitCaptionJobs = new Map();
const toolkitCaptionReduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");

function toolkitSelectionCaptionState(label) {
  if (!label) return null;
  const live = toolkitCaptionJobs.get(label)?.current;
  const style = live && getComputedStyle(live);
  return {text: label.textContent, transform: style?.transform || "none", opacity: style?.opacity || 1};
}

function toolkitStopCaption(label, restore = true) {
  const job = toolkitCaptionJobs.get(label);
  if (!job) return;
  toolkitCaptionJobs.delete(label);
  for (const animation of job.animations) animation.cancel();
  label.removeAttribute("data-toolkit-caption-exchange");
  if (restore) {
    label.textContent = job.current.textContent;
    job.after?.();
  }
}

function toolkitExchangeSelectionCaption(label, previous, text, after) {
  toolkitStopCaption(label, false);
  label.textContent = text;
  if (!previous?.text || previous.text === text || !text || toolkitCaptionReduced.matches || document.hidden ||
      document.documentElement.dataset.motion === "reduce" || !label.getClientRects().length) {
    after?.();
    return;
  }
  const outgoing = document.createElement("span");
  outgoing.className = "toolkit-caption-exit";
  outgoing.dataset.caption = previous.text;
  outgoing.setAttribute("aria-hidden", "true");
  const current = document.createElement("span");
  current.className = "toolkit-caption-enter";
  current.textContent = text;
  label.dataset.toolkitCaptionExchange = "";
  label.replaceChildren(outgoing, current);

  const animations = [outgoing.animate([
    {transform:previous.transform, opacity:Number(previous.opacity)},
    {transform:"translateY(-.46em)", opacity:0},
  ], {duration:180, easing:"cubic-bezier(.4, 0, .72, 1)", fill:"both"}), current.animate([
    {transform:"translateY(.42em)", opacity:.20},
    {transform:"translateY(-.045em)", opacity:1, offset:.74},
    {transform:"none", opacity:1},
  ], {duration:280, easing:"cubic-bezier(.22, .76, .35, 1)", fill:"both"})];
  const job = {animations, current, after};
  toolkitCaptionJobs.set(label, job);
  animations[1].onfinish = () => {
    if (toolkitCaptionJobs.get(label) === job) toolkitStopCaption(label);
  };
}

function installToolkitSelectionTransitions() {
  const root = document.documentElement;
  const cancelMotion = () => {
    if (toolkitCaptionReduced.matches || root.dataset.motion === "reduce" || document.hidden) {
      for (const label of toolkitCaptionJobs.keys()) toolkitStopCaption(label);
    }
  };
  toolkitCaptionReduced.addEventListener("change", cancelMotion);
  document.addEventListener("visibilitychange", cancelMotion);
  new MutationObserver(cancelMotion).observe(root, {attributes:true, attributeFilter:["data-motion"]});

  if (CSS.supports("appearance", "base-select")) {
    const dropdown = "select:not([multiple], [size]:not([size='1']))";
    const values = new WeakMap();
    const caption = select => select.selectedOptions[0]?.label || "";
    const remember = select => values.set(select, caption(select));
    document.querySelectorAll(dropdown).forEach(remember);
    for (const event of ["focusin", "pointerdown", "keydown"]) document.addEventListener(event, ({target}) => {
      const select = target instanceof Element && target.closest(dropdown);
      if (select) remember(select);
    }, {capture:true, passive:true});

    function exchangeNative({target: select}) {
      if (!(select instanceof HTMLSelectElement) || !select.matches(dropdown)) return;
      const previous = values.get(select);
      const text = caption(select);
      remember(select);
      if (!previous || previous === text || !text || toolkitCaptionReduced.matches || document.hidden ||
          root.dataset.motion === "reduce" || !select.getClientRects().length || getComputedStyle(select).appearance !== "base-select") return;

      let button = select.firstElementChild;
      if (button?.localName === "button" && !button.hasAttribute("data-toolkit-selection-view")) return;
      if (!button?.hasAttribute("data-toolkit-selection-view")) {
        button = document.createElement("button");
        button.type = "button";
        button.dataset.toolkitNativeButton = "";
        button.dataset.toolkitSelectionView = "";
        const label = document.createElement("span");
        label.className = "toolkit-native-selection-caption";
        button.append(label);
        select.prepend(button);
      }
      const label = button.firstElementChild;
      toolkitExchangeSelectionCaption(label, {...toolkitSelectionCaptionState(label), text:previous}, text, () => button.remove());
    }
    document.addEventListener("input", exchangeNative, true);
    document.addEventListener("change", exchangeNative, true);
  }

  const first = document.querySelector("#writer-home button[data-cmd='left']");
  if (!first) return;
  const group = first.parentElement;
  const choices = [...group.querySelectorAll(":scope > button:is([data-cmd='left'],[data-cmd='center'],[data-cmd='right'],[data-cmd='justify'])")];
  const marker = document.createElement("span");
  marker.className = "toolkit-writer-alignment-marker";
  marker.setAttribute("aria-hidden", "true");
  marker.hidden = true;
  group.dataset.toolkitWriterAlignment = "";
  group.append(marker);

  function align(animate) {
    const selected = choices.find(button => button.getAttribute("aria-pressed") === "true");
    const shown = Boolean(selected?.offsetWidth && selected?.offsetHeight);
    marker.toggleAttribute("data-toolkit-alignment-moving", shown && !marker.hidden && animate);
    marker.hidden = !shown;
    group.toggleAttribute("data-toolkit-alignment-painted", shown);
    if (!shown) return;
    marker.style.transform = `translate(${selected.offsetLeft}px, ${selected.offsetTop}px)`;
    marker.style.inlineSize = selected.offsetWidth + "px";
    marker.style.blockSize = selected.offsetHeight + "px";
  }

  const resize = new ResizeObserver(() => align(false));
  resize.observe(group);
  const state = new MutationObserver(() => align(true));
  for (const button of choices) {
    state.observe(button, {attributes:true, attributeFilter:["aria-pressed"]});
    resize.observe(button);
  }
  // ResizeObserver measures the initial selection before the first visible paint.
}
