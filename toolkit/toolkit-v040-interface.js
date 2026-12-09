function toolkitDiscreteSetting(input) {
  const control = input.closest(".toolkit-setting-slider");
  const output = document.getElementById(input.id + "-current");
  const stored = control.querySelector("[data-setting-value-field]");
  const nodes = [...control.querySelectorAll("[data-setting-value]")];
  const choices = nodes.map(tick => tick.dataset.settingValue);
  const initial = choices.indexOf(stored.defaultValue);
  const legacy = control.querySelector("[data-setting-legacy]");
  const enable = control.querySelector("[data-setting-enable]");
  const reset = control.querySelector("[data-setting-reset]");
  const rail = control.querySelector(".toolkit-setting-slider-rail");
  const track = rail.parentElement;
  const thumb = rail.querySelector(".toolkit-setting-slider-thumb");
  const last = choices.length - 1;
  let drag;

  function paint(progress) {
    control.style.setProperty("--toolkit-slider-progress", `${progress * 100}%`);
  }

  function releaseDrag() {
    if (!drag) return;
    const pointer = drag.pointer;
    drag = undefined;
    control.removeAttribute("data-setting-dragging");
    if (track.hasPointerCapture(pointer)) track.releasePointerCapture(pointer);
  }

  function set(value) {
    releaseDrag();
    const index = choices.indexOf(String(value));
    const previousOff = legacy && Number(value) === 0;
    const position = index >= 0 ? index : initial;
    const label = nodes[position].dataset.settingText;
    stored.value = previousOff ? "0" : choices[position];
    input.value = position;
    input.setAttribute("aria-valuetext", previousOff ? `Bisher ausgeschaltet. Startwert ${label}` : label);
    output.textContent = previousOff ? "Bisher ausgeschaltet" : label;
    if (reset) reset.disabled = !previousOff && position === initial;
    control.toggleAttribute("data-setting-unselected", Boolean(previousOff));
    paint(position / last);
    nodes.forEach((tick, tickIndex) => tick.toggleAttribute("data-selected", !previousOff && tickIndex === position));
    if (!legacy) return;
    legacy.hidden = !previousOff;
    enable.hidden = !previousOff;
    if (previousOff) input.setAttribute("aria-describedby", legacy.id);
    else input.removeAttribute("aria-describedby");
  }

  function available() {
    return !input.disabled && !input.closest("[hidden], [inert]") && !input.form?.querySelector('[type="submit"]:disabled');
  }

  function followPointer(event) {
    const position = (event.clientX - drag.left) / drag.width;
    const progress = Math.max(0, Math.min(1, drag.rtl ? 1 - position : position));
    const stop = Math.round(progress * last);
    paint(progress);
    output.textContent = nodes[stop].dataset.settingText;
    return stop;
  }

  function choose(index) {
    const previous = stored.value;
    set(available() ? choices[index] : previous);
    if (stored.value === previous) return;
    input.dispatchEvent(new Event("input", {bubbles: true}));
    input.dispatchEvent(new Event("change", {bubbles: true}));
  }

  // The range supplies keyboard and accessibility behavior. Its surface owns pointer gestures.
  track.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    if (drag || !available()) return;
    const {left, width} = rail.getBoundingClientRect();
    if (!width) return;
    drag = {pointer: event.pointerId, left, width, rtl: getComputedStyle(rail).direction === "rtl"};
    track.setPointerCapture(event.pointerId);
    input.focus({preventScroll: true});
    control.setAttribute("data-setting-dragging", "");
    followPointer(event);
  });
  track.addEventListener("pointermove", event => {
    if (drag?.pointer === event.pointerId) followPointer(event);
  });
  track.addEventListener("pointerup", event => {
    if (drag?.pointer !== event.pointerId) return;
    const stop = followPointer(event);
    // Resolve the released position before restoring the animated stop.
    thumb.getBoundingClientRect();
    choose(stop);
  });
  function cancelPointer(event) {
    if (drag?.pointer === event.pointerId) set(stored.value);
  }
  track.addEventListener("pointercancel", cancelPointer);
  track.addEventListener("lostpointercapture", cancelPointer);
  input.addEventListener("input", () => {
    const choice = choices[input.valueAsNumber];
    if (choice !== stored.value || drag) set(available() ? choice : stored.value);
  });
  enable?.addEventListener("click", () => {
    if (!available()) return;
    choose(initial);
    input.focus();
  });
  reset?.addEventListener("click", () => {
    choose(initial);
    input.focus({preventScroll: true});
  });
  control.querySelector(".toolkit-setting-slider-ticks").addEventListener("click", event => {
    const index = nodes.indexOf(event.target);
    if (index >= 0) {
      choose(index);
      input.focus({preventScroll: true});
    }
  });
  set(stored.value);
  return {choices, set, get value() { return stored.value; }};
}

function toolkitAdvancedMovement(drawer, park) {
  const shell = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let closing;

  function cancel(nextPanel) {
    if (!closing) return;
    const {panel, timer, done} = closing;
    closing = undefined;
    clearTimeout(timer);
    drawer.removeEventListener("transitionend", done);
    if (panel !== nextPanel) panel.hidden = true;
  }
  function open(panel) {
    cancel(panel);
    drawer.hidden = false;
    drawer.inert = false;
    drawer.dataset.toolkitAdvancedState = "open";
  }
  function close(panel) {
    cancel(panel);
    drawer.inert = true;
    drawer.dataset.toolkitAdvancedState = "closed";
    function finish() {
      cancel();
      panel.hidden = true;
      drawer.hidden = true;
      park();
    }
    if (drawer.hidden || shell.dataset.motion !== "full" || reduced.matches) {
      finish();
      return;
    }
    const done = event => {
      if (event.target === drawer && event.propertyName === "translate") finish();
    };
    drawer.addEventListener("transitionend", done);
    closing = {panel, done, timer: setTimeout(finish, 300)};
  }
  return {open, close};
}

function toolkitMountAdvancedGroups(options, speech, area) {
  const groups = new Map([
    ["document", {title: "Dokument", panels: []}],
    ["editing", {title: "Bearbeiten", panels: []}],
    ["view", {title: "Ansicht", panels: []}],
  ]);
  for (const [key, config] of toolkitAdvancedPanels.get(area) ?? []) {
    groups.get(key === "comments" ? "document" : key === "status-bar" ? "view" : "editing").panels.push([key, config]);
  }
  options.replaceChildren();
  speech.hidden = area === "home";
  for (const [key, group] of groups) {
    if (!group.panels.length && (key !== "document" || speech.hidden)) continue;
    const section = Po("section", "", "toolkit-advanced-group");
    const heading = Po("h3", group.title);
    section.append(heading);
    options.append(section);
    for (const [panelKey, config] of group.panels) {
      const container = Po("section", "", "toolkit-advanced-group-tool");
      container.dataset.toolkitAdvancedOption = panelKey;
      const title = Po("h4", config.title);
      title.tabIndex = -1;
      const body = Po("div");
      container.append(title, body);
      section.append(container);
      config.mount(body);
      if (panelKey === "status-bar") {
        for (const toggle of body.querySelectorAll('input[type="checkbox"]')) {
          toggle.setAttribute("role", "switch");
          toggle.classList.add("toolkit-setting-switch");
        }
      }
    }
    if (key === "document" && !speech.hidden) section.append(speech);
  }
  options.hidden = !options.childElementCount;
}
