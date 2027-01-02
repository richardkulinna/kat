/** The layout moves the original buttons when the user changes pin order. */
export function installRail(): void {
  const rail = document.getElementById("at-rail")!;
  const brand = rail.querySelector<HTMLButtonElement>(".at-logo")!;
  const settings = document.getElementById("toolkit-preferences")!;
  const gear = rail.querySelector<HTMLButtonElement>('[data-go="toolkit-options"]')!;
  const home = document.getElementById("home-workspace")!;
  const buttons = new Map<string, HTMLButtonElement>();
  rail.querySelectorAll<HTMLButtonElement>("[data-at]").forEach(button => {
    buttons.set(button.dataset.at!, button);
    button.setAttribute("aria-current", "false");
  });
  const docs = buttons.get("home")!;
  const caption = docs.querySelector("span")!;
  brand.setAttribute("aria-current", "false");
  let previous: HTMLButtonElement | undefined;
  let previousSettings: boolean | undefined;
  let previousDocs: boolean | undefined;

  // Preview intent before click handlers run. Keep aria-current tied to real state.
  let pending: HTMLButtonElement | undefined;
  let timeout = 0;
  function resetIntent() {
    clearTimeout(timeout);
    pending?.removeAttribute("data-launching");
    rail.removeAttribute("data-busy128");
    pending = undefined;
  }
  function preview(target: EventTarget | null) {
    const button = target instanceof Element
      ? target.closest<HTMLButtonElement>("button[data-at],button.at-logo") : null;
    resetIntent();
    if (!button || button.disabled) return;
    pending = button;
    pending.setAttribute("data-launching", "");
    rail.setAttribute("data-busy128", "");
    timeout = window.setTimeout(resetIntent, 1200);
  }
  rail.addEventListener("pointerdown", event => {
    if (event.isPrimary && event.button === 0) preview(event.target);
  }, true);
  rail.addEventListener("keydown", event => {
    if (!event.repeat && (event.key === "Enter" || event.key === " ")) preview(event.target);
    if (event.key === "Escape") resetIntent();
  });
  window.addEventListener("pointerup", event => {
    if (pending && !pending.contains(event.target as Node)) resetIntent();
  }, true);
  window.addEventListener("pointercancel", resetIntent);
  window.addEventListener("blur", resetIntent);

  function render(): void {
    const area = document.body.dataset.overview || document.body.dataset.activeWorkspace || "home";
    const editingSettings = !settings.hidden;
    const hub = area === "home" && !editingSettings;
    const exploring = hub && home.hasAttribute("data-docs-explorer");
    const current = area !== "home" ? buttons.get(area) : exploring ? docs : hub ? brand : undefined;

    if (pending && (pending === current || previous !== current)) resetIntent();
    if (previous !== current) {
      previous?.setAttribute("aria-current", "false");
      current?.setAttribute("aria-current", "true");
      previous = current;
    }
    if (previousSettings !== editingSettings) {
      gear.setAttribute("aria-pressed", String(editingSettings));
      previousSettings = editingSettings;
    }
    if (previousDocs !== exploring) {
      const label = exploring ? "Documents schließen" : "Documents";
      docs.setAttribute("aria-label", label);
      if (caption.textContent !== label) caption.textContent = label;
      previousDocs = exploring;
    }

    // Editors and credits manage their own titles.
    if (!editingSettings && (!hub || document.getElementById("toolkit-home-credits")?.matches(":not([hidden])"))) return;
    const title = editingSettings ? "Einstellungen – Kulinna Toolkit" :
      exploring ? "Documents – Kulinna Toolkit" : "Kulinna Toolkit";
    if (document.title !== title) document.title = title;
  }

  const observer = new MutationObserver(render);
  observer.observe(document.body, {attributeFilter: ["data-active-workspace", "data-overview"]});
  observer.observe(home, {attributeFilter: ["data-docs-explorer"]});
  observer.observe(settings, {attributeFilter: ["hidden"]});
  document.addEventListener("kulinna:workspace-changed", render);
  render();
}
