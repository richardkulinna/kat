function toolkitInstallSettingsSearch(settings) {
  const search = settings.querySelector("#toolkit-settings-search");
  const clearButton = settings.querySelector("#toolkit-settings-clear");
  const results = settings.querySelector("#toolkit-settings-results");
  const list = results.querySelector("ul");
  const status = results.querySelector("[role=status]");
  const tabs = settings.querySelector("#toolkit-pref-tabs");
  const normalize = value => value.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/gu, "ss").trim();
  const controlSelector = "input:not([type=hidden]), select, textarea, button, summary";

  function clear({focus = false} = {}) {
    search.value = "";
    if (clearButton) clearButton.hidden = true;
    list.replaceChildren();
    results.hidden = true;
    settings.removeAttribute("data-toolkit-settings-searching");
    status.textContent = "";
    if (focus) search.focus({preventScroll: true});
  }

  function jump(tab, target) {
    clear();
    tab.click();
    if (target.closest("[hidden]") || target.disabled) target = tab;
    const collapsed = target.closest("details:not([open])");
    if (collapsed && target.tagName !== "SUMMARY") collapsed.open = true;
    target.focus({preventScroll: true});
    target.scrollIntoView({block: "nearest"});
  }

  function entries() {
    return [...tabs.querySelectorAll('[role=tab]')].flatMap(tab => {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      const section = tab.textContent.trim();
      if (!panel) return [];
      const controls = [...panel.querySelectorAll(controlSelector)].filter(control =>
        !control.disabled && !control.closest('[hidden]:not([role=tabpanel]), [aria-hidden=true]'));
      const groups = new Map();
      const indexed = controls.flatMap(control => {
        const labels = [...(control.labels ?? [])].map(label => {
          const caption = label.cloneNode(true);
          caption.querySelectorAll(controlSelector + ', svg, [aria-hidden=true]').forEach(node => node.remove());
          return caption.textContent.trim();
        });
        const label = control.getAttribute("aria-label") || labels.join(" ") ||
          (control.matches("button, summary") ? control.textContent.trim() || control.title : "");
        if (!label || label.length > 180) return [];
        const group = control.closest("fieldset")?.querySelector(":scope > legend")?.textContent.trim();
        if (group && group !== label && !groups.has(group)) groups.set(group, control);
        const radioGroup = control.closest(".toolkit-setting-segments [role=group]");
        if (radioGroup) {
          const caption = document.getElementById(radioGroup.getAttribute("aria-labelledby"))?.textContent.trim();
          if (caption && !groups.has(caption)) groups.set(caption, radioGroup.querySelector(":checked") ?? control);
        }
        return [{tab, label, section, group, target: control}];
      });
      return [{tab, label: section, section, target: tab},
        ...[...groups].map(([label, target]) => ({tab, label, section, target})), ...indexed];
    });
  }

  function update() {
    const query = normalize(search.value);
    if (!query) { clear(); return; }
    if (clearButton) clearButton.hidden = false;
    results.scrollTop = 0;
    const terms = query.split(/\s+/u);
    const found = entries().map(entry => {
      const label = normalize(entry.label);
      const context = normalize([entry.label, entry.group, entry.section].filter(Boolean).join(" "));
      const rank = terms.every(term => context.includes(term))
        ? label === query ? 3 : label.startsWith(query) ? 2 : terms.every(term => label.includes(term)) ? 1 : 0
        : -1;
      return {...entry, rank};
    }).filter(entry => entry.rank >= 0);
    const best = found.some(entry => entry.rank > 0) ? found.filter(entry => entry.rank > 0) : found;
    const matches = best.sort((a, b) => b.rank - a.rank);
    const unique = new Set();
    list.replaceChildren(...matches.flatMap(({tab, label, section, target}) => {
      const key = tab.id + ":" + label;
      if (unique.has(key) || unique.size >= 24) return [];
      unique.add(key);
      const item = Po("li");
      const button = Po("button");
      button.type = "button";
      button.dataset.uiIcon = "arrow-right";
      button.append(Po("span", label));
      if (section !== label) button.append(Po("small", section));
      button.onclick = () => jump(tab, target);
      item.append(button);
      return [item];
    }));
    status.textContent = unique.size ? `${unique.size} Treffer` : "Keine passende Einstellung gefunden.";
    results.hidden = false;
    settings.dataset.toolkitSettingsSearching = "";
  }

  search.addEventListener("input", update);
  clearButton?.addEventListener("click", () => clear({focus: true}));
  search.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown" && event.key !== "Enter") return;
    if (event.key === "Enter" || !results.hidden) event.preventDefault();
    const first = list.querySelector("button");
    if (event.key === "Enter") first?.click();
    else first?.focus();
  });
  tabs.addEventListener("click", event => {
    if (event.target.closest("[role=tab]")) clear();
  });
  document.addEventListener("keydown", event => {
    if (settings.hidden || document.querySelector("dialog:modal") || event.defaultPrevented ||
      !(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "f") return;
    event.preventDefault();
    search.focus();
    search.select();
  }, true);
  return {clear, dismiss() {
    if (results.hidden) return false;
    clear({focus: true});
    return true;
  }};
}
