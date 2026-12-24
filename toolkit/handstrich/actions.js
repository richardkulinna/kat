// Mount through the existing template cache. The single-argument UI path never
// touches module logos or the authored symbols with custom colour and stroke.
function handAction103(name) {
  if (typeof name !== "string") return "";
  const icons = handAction103.icons ??= __CATALOG__;
  const aliases = handAction103.aliases ??= __ALIASES__;
  const id = Object.hasOwn(aliases, name) ? aliases[name] : name;
  if (!Object.hasOwn(icons, id)) return "";
  const cache = handAction103.cache ??= new Map();
  if (!cache.has(name)) {
    const attrs = `class="lucide lucide-${name} handstrich" data-handstrich="${id}" aria-hidden="true" focusable="false"`;
    cache.set(name, icons[id].replace("<svg ", `<svg ${attrs} `));
  }
  return cache.get(name);
}

function handControl103(control) {
  switch (control.id) {
    case "toolkit-settings-back": return "arrow-left";
    case "refs-filters-reset":
    case "refs-empty-reset": return "reset";
    case "refs-research-search": return "refresh";
    case "invoice-restore": return "archive";
    case "toolkit-speech-stop": return "stop";
    case "pdf-rotate-left": return "pdf-turn-left";
  }
  if (control.hasAttribute("data-home-credits-close")) return "arrow-left";
  if (control.hasAttribute("data-fulltext-stop") || control.classList.contains("stop-icon")) return "stop";
  return control.dataset.uiIcon;
}
