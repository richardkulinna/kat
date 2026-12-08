function toolkitInstallSettingsLayout(settings, dirty) {
  const form = settings.querySelector("form");
  const navigation = settings.querySelector("#toolkit-pref-tabs");
  const tabs = [...navigation.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
  const results = settings.querySelector("#toolkit-settings-results");
  const submit = form.querySelector('[type="submit"]');
  const status = settings.querySelector("#toolkit-settings-save-status");
  const vertical = () => getComputedStyle(navigation).flexDirection === "column";
  const orientation = () => navigation.setAttribute("aria-orientation", vertical() ? "vertical" : "horizontal");

  function select(index) {
    tabs.forEach((tab, position) => {
      const active = position === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
    const tab = tabs[index];
    if (!vertical()) tab.scrollIntoView({block: "nearest", inline: "nearest"});
  }

  navigation.addEventListener("click", event => {
    const index = tabs.indexOf(event.target.closest('[role="tab"]'));
    if (index >= 0) select(index);
  });
  navigation.addEventListener("keydown", event => {
    const index = tabs.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const isVertical = vertical();
    const rtl = getComputedStyle(navigation).direction === "rtl";
    const previous = isVertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const next = isVertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const step = event.key === next ? index + 1 : event.key === previous ? index - 1 :
      event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : undefined;
    if (step === undefined) return;
    event.preventDefault();
    const target = tabs[(step + tabs.length) % tabs.length];
    target.click();
    target.focus({preventScroll: true});
  });
  new ResizeObserver(orientation).observe(navigation);

  function refreshStatus() {
    if (settings.hidden) return;
    const message = submit.disabled ? "Einstellungen werden gespeichert …" : dirty() ? "Ungespeicherte Änderungen" : "";
    if (status.textContent !== message) status.textContent = message;
  }
  for (const type of ["input", "change", "click", "drop", "keydown"]) form.addEventListener(type, refreshStatus);
  new MutationObserver(refreshStatus).observe(submit, {attributes: true, attributeFilter: ["disabled"]});
  window.addEventListener("storage", () => queueMicrotask(refreshStatus));
  settings.addEventListener("kulinna:settings-shown", () => {
    orientation();
    for (const pane of [...panels, results]) pane.scrollTop = 0;
    const active = tabs.findIndex(tab => tab.getAttribute("aria-selected") === "true");
    select(Math.max(0, active));
    refreshStatus();
  });
}
