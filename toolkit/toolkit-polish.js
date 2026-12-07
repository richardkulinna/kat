function toolkitSetSettingsButton(button, opened) {
  const label = opened ? "Einstellungen schließen" : "Einstellungen";
  button.innerHTML = _t(opened ? "x" : "settings");
  button.firstElementChild?.setAttribute("aria-hidden", "true");
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", String(opened));
  button.title = label;
}

function toolkitSetMenuTrigger(button, {icon, text, label, reserve}) {
  const graphic = document.createElement("template");
  graphic.innerHTML = _t(icon);
  graphic.content.firstElementChild.setAttribute("aria-hidden", "true");
  const caption = document.createElement("span");
  caption.className = "toolkit-menu-trigger-caption";
  const sizing = document.createElement("span");
  sizing.setAttribute("aria-hidden", "true");
  sizing.textContent = reserve;
  const visible = document.createElement("span");
  visible.textContent = text;
  caption.append(sizing, visible);
  button.removeAttribute("data-ui-icon");
  button.replaceChildren(graphic.content, caption);
  button.setAttribute("aria-label", label);
  button.title = label;
}

function toolkitSetCreateMenuButton(button, opened) {
  toolkitSetMenuTrigger(button, {
    icon: opened ? "x" : "plus",
    text: opened ? "Schließen" : "Neu erstellen",
    label: opened ? "Erstellen-Menü schließen" : "Neu erstellen",
    reserve: "Neu erstellen",
  });
}

function installToolkitPolish() {
  const shorthandIcons = [
    [/^(?:abbrechen|schließen|verwerfen|×|x)$/iu, "x"],
    [/neu|erstellen|hinzufügen|anlegen/iu, "plus"],
    [/herunterladen|exportieren/iu, "download"],
    [/speichern|sicherung/iu, "save"],
    [/öffnen|importieren|auswählen/iu, "folder-open"],
    [/entfernen|löschen|papierkorb/iu, "trash-2"],
    [/rückgängig|wiederherstellen|zurücksetzen/iu, "rotate-ccw"],
    [/weiter|nächste/iu, "chevron-right"],
    [/zurück|vorherige/iu, "chevron-left"],
    [/starten|abspielen/iu, "play"],
    [/anmelden|konto/iu, "user-round"],
    [/einstellungen|format|layout/iu, "settings"],
    [/ansehen|vorschau/iu, "eye"],
    [/suchen|filtern/iu, "search"],
    [/ersetzen/iu, "replace"],
    [/markieren/iu, "list-checks"],
    [/drucken/iu, "printer"],
    [/hilfe|rundgang/iu, "circle-help"],
    [/übernehmen|fertig|bestätigen|anwenden/iu, "check"],
    [/kopieren|duplizieren/iu, "copy"],
    [/ausschneiden/iu, "scissors"],
    [/objekte einfügen/iu, "clipboard-paste"],
    [/umbenennen|ändern|bearbeiten/iu, "pencil"],
    [/geöffnet/iu, "folder-open"],
    [/lokal abgelegt/iu, "archive"],
  ];
  const ignore = [
    ".cm-editor", ".writer-paper", ".slide-surface", ".design-surface", ".pdf-sheet-slot",
    ".data-grid-shell", ".motion-lane", "[data-color]", ".palette-pick", ".palette-tone",
    ".desktop-caption-buttons", ".guided-visual", "[data-toolkit-native-button]",
    "#writer-outline-items", '.present-browser-dialog[data-mode="outline"] .present-browser-items'
  ].join(",");
  const shell = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const glyphCommands = new Set(["bold", "italic", "underline", "strike", "sub", "sup", "clear"]);
  function paintButton(button) {
    if (button.closest(ignore) && !button.closest(".cm-panels")) return;
    button.dataset.toolkitControl = "";
    if (button.matches("[data-toolkit-no-icon]") || button.closest("#writer-home") && glyphCommands.has(button.dataset.cmd)) return;
    if (button.matches("[data-app-entry]") || button.hasAttribute("data-ui-icon") || button.hasAttribute("data-icon") ||
      button.querySelector("svg, img, .module-mark, .material-symbols-outlined")) return;
    if (button.querySelector("input, select, canvas") || button.closest("table")) return;
    const label = (button.getAttribute("aria-label") || button.title || button.textContent).trim();
    if (!label) return;
    const icon = shorthandIcons.find(([pattern]) => pattern.test(label))?.[1]
      ?? (button.matches('[role="tab"], [aria-pressed]') ? "panel-top" : "square-mouse-pointer");
    const fragment = document.createElement("template");
    fragment.innerHTML = _t(icon);
    const svg = fragment.content.firstElementChild;
    if (!svg) return;
    svg.classList.add("toolkit-added-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    button.prepend(svg);
  }
  function scan(node) {
    if (!(node instanceof Element)) return;
    if (node.matches("button")) paintButton(node);
    if (node.namespaceURI === "http://www.w3.org/1999/xhtml") node.querySelectorAll("button").forEach(paintButton);
  }
  scan(document.body);
  new MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) scan(node);
  }).observe(document.body, {childList: true, subtree: true});

  let tracked;
  let restingBounds;
  function clearPointer() {
    tracked?.removeAttribute("data-toolkit-pointer");
    tracked = null;
    restingBounds = null;
  }
  document.addEventListener("pointermove", event => {
    const button = event.target instanceof Element ? event.target.closest("button[data-toolkit-control]:enabled:not(.global-document-close, [draggable=true])") : null;
    if (event.pointerType !== "mouse" || shell.dataset.motion !== "full" || reducedMotion.matches || !button) {
      clearPointer();
      return;
    }
    if (tracked !== button) {
      clearPointer();
      tracked = button;
      restingBounds = button.getBoundingClientRect();
      button.dataset.toolkitPointer = "";
    }
    const bounds = restingBounds;
    const offset = (coordinate, start, length) => Math.min(1.2, Math.max(-1.2, ((coordinate - start) / length - 0.5) * 2.4));
    button.style.setProperty("--toolkit-drift-x", offset(event.clientX, bounds.left, bounds.width) + "px");
    button.style.setProperty("--toolkit-drift-y", offset(event.clientY, bounds.top, bounds.height) + "px");
  }, {passive: true});
  document.addEventListener("pointerleave", clearPointer);
  document.addEventListener("scroll", clearPointer, {passive: true, capture: true});
  window.addEventListener("resize", clearPointer);
  window.addEventListener("blur", clearPointer);

  let lastView;
  let transition;
  function animateView(event) {
    const overview = document.body.dataset.overview;
    const area = document.body.dataset.activeWorkspace;
    const target = event.currentTarget === document.getElementById("toolkit-preferences")
      ? event.currentTarget
      : document.getElementById(overview ? "app-overview" : area + "-workspace");
    if (!target || target.hidden) return;
    const view = target.id + (overview ?? "");
    if (lastView === view) return;
    lastView = view;
    transition?.cancel();
    if (shell.dataset.motion !== "full" || reducedMotion.matches) return;
    transition = target.animate([{opacity: .62}, {opacity: 1}], {duration: 200, easing: "ease-out"});
  }
  document.addEventListener("kulinna:workspace-changed", animateView);
  document.addEventListener("kulinna:overview", animateView);
  document.getElementById("toolkit-preferences").addEventListener("kulinna:settings-shown", animateView);
}
