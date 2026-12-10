const toolkitWebsiteSamples = {
  writer: {example: 2, name: "Bericht mit Abbildungen.kwrite"},
  slides: {example: 1, name: "Objekte animieren.kpres"},
  data: {example: 1, name: "Besuche.csv"},
  design: {example: 0, name: "Stadtlabor.kdesign"},
  motion: {example: 0, name: "Bewegungsstudie.kmotion"},
  pdf: {example: 1, name: "Zwei Seiten ordnen.pdf"},
  text: {example: 0, name: "Stadtlabor.js"},
  references: {example: 0, name: "Ein Handbuch für offene Werkstätten"},
  invoice: {example: 0, name: "Rechnung vorbereiten.krech"},
};

function toolkitIsWebsitePreview() {
  return document.documentElement.hasAttribute("data-toolkit-website-preview");
}

function toolkitWebsitePreviewAllows(area) {
  return !toolkitIsWebsitePreview() || area === "home" || Object.hasOwn(toolkitWebsiteSamples, area);
}

const toolkitWebsiteOpenedSamples = new Set();
let toolkitWebsiteSampleQueue = Promise.resolve();
let toolkitWebsiteSampleRequested;

function toolkitWebsiteOpenSample(area) {
  if (!toolkitWebsitePreviewAllows(area)) return;
  toolkitWebsiteSampleRequested = area;
  toolkitWebsiteSampleQueue = toolkitWebsiteSampleQueue.then(async () => {
    if (toolkitWebsiteSampleRequested !== area) return;
    if (area === "home" || toolkitWebsiteOpenedSamples.has(area)) {
      us(area, {focus: false});
      return;
    }

    const [title, , , kind] = toolkitFeatureExamples[area][toolkitWebsiteSamples[area].example];
    await toolkitOpenFeatureExample(area, [title, "", "", kind]);
    toolkitWebsiteOpenedSamples.add(area);
    if (area === "writer" && matchMedia("(max-width: 43rem)").matches) {
      toolkitWriterZoomAt(55);
      requestAnimationFrame(() => {
        if (document.body.dataset.activeWorkspace !== "writer") return;
        const viewport = document.querySelector("#writer-scroll");
        const heading = viewport?.querySelector(".ProseMirror h1");
        if (!heading) return;
        const bounds = viewport.getBoundingClientRect();
        const scale = bounds.width / viewport.offsetWidth || 1;
        viewport.scrollTop += (heading.getBoundingClientRect().top - bounds.top) / scale - 6;
      });
    }
  }).catch(() => {
    if (toolkitWebsiteSampleRequested === area) e4("Dieses Beispiel konnte nicht geöffnet werden.");
  });
}

function toolkitInstallWebsitePreview() {
  const hiddenActions = [
    '[id$="-tab-file"], #writer-menu-file, #refs-ribbon-file', ".toolkit-advanced-trigger",
    "#refs-new, #refs-new-graphic, #refs-empty-new, #refs-file-selection",
    "#invoice-home, #invoice-new, #invoice-open, #invoice-template-toggle",
    "#refs-back-to-editor, #team-standards-open",
  ].join(", ");
  for (const control of document.querySelectorAll(hiddenActions)) control.hidden = true;

  // Keep the published app's sample preview independent of the document and file tools.
  document.addEventListener("keydown", event => {
    if (!(event.metaKey || event.ctrlKey) || !["n", "o", "s", "p", "w", "k"].includes(event.key.toLowerCase())) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true});
  document.addEventListener("contextmenu", event => {
    if (!event.target.closest(".workspace-switch")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true});
  document.addEventListener("click", event => {
    if (event.target.closest("a[href]:not([href^='#'])")) event.preventDefault();
  }, {capture: true});
  for (const type of ["dragover", "drop"]) {
    document.addEventListener(type, event => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, {capture: true});
  }

  const nav = document.querySelector(".workspace-switch");
  const section = Po("section", "", "toolkit-website-sample-docs");
  const heading = Po("h1", "Beispieldokumente");
  heading.id = "toolkit-website-sample-title";
  section.setAttribute("aria-labelledby", heading.id);
  const items = Po("ul");
  for (const [area, sample] of Object.entries(toolkitWebsiteSamples)) {
    const source = nav.querySelector(`[data-workspace="${area}"]`);
    const label = source?.getAttribute("aria-label") || source?.textContent.trim() || area;
    const row = Po("li");
    const button = Po("button");
    button.type = "button";
    const mark = source?.querySelector(".module-mark, svg")?.cloneNode(true);
    if (mark) {
      mark.setAttribute("aria-hidden", "true");
      button.append(mark);
    }
    button.append(Po("span", sample.name), Po("small", label));
    button.onclick = () => toolkitWebsiteOpenSample(area);
    row.append(button);
    items.append(row);
  }
  section.append(heading, items);
  document.getElementById("home-workspace").append(section);
}
