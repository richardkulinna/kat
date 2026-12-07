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
    closing = {panel, done, timer: setTimeout(finish, 260)};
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
