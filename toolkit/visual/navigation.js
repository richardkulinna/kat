;(() => {
  const source = document.querySelector(".workspace-switch");
  const rail = document.querySelector("#at-rail nav");
  if (document.documentElement.hasAttribute("data-toolkit-isolated")) return;
  const buttons = new Map([...rail.querySelectorAll("[data-at]")].map(b => [b.dataset.at, b]));
  rail.setAttribute("aria-label", "Apps");
  function sync() {
    const layout = source.toolkitAppLayout?.();
    if (!layout) return;
    const visible = new Set(["home", ...layout]);
    const ordered = [buttons.get("home")];
    function divider() {
      const line = document.createElement("span");
      line.className = "kt-rail-divider";
      line.setAttribute("role", "separator");
      ordered.push(line);
    }
    if (layout.length) divider();
    for (const id of layout) {
      if (id.startsWith("separator:")) divider();
      else if (buttons.has(id)) ordered.push(buttons.get(id));
    }
    for (const [id, button] of buttons) {
      button.hidden = !visible.has(id);
      if (button.hidden) ordered.push(button);
    }
    // Preserve button handlers, preview bindings and keyboard focus across sync.
    const focused = document.activeElement;
    rail.replaceChildren(...ordered);
    if (rail.contains(focused)) (focused.hidden ? buttons.get("home") : focused).focus({preventScroll: true});
  }
  source.addEventListener("kulinna:app-layout", sync);
  sync();
})();
