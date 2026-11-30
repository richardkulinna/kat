const toolkitHomeFeatures = [
  ["home", "Dateien lokal ablegen", "Ablage öffnen", "#c5d1e2"],
  ["writer", "Dokumente schreiben und gestalten", "Write öffnen", "#cbbdff"],
  ["slides", "Ideen in Folien zeigen", "Present öffnen", "#ffaeaf"],
  ["data", "Daten ordnen und vergleichen", "Data öffnen", "#9fd3b3"],
  ["design", "Grafiken und Layouts gestalten", "Design öffnen", "#f0bee0"],
  ["motion", "Grafiken in Bewegung bringen", "Motion öffnen", "#efc2a0"],
  ["pdf", "PDFs prüfen und kommentieren", "PDF öffnen", "#e0b7bc"],
  ["text", "Code schreiben und ansehen", "Code öffnen", "#98c8fc"],
  ["references", "Quellen organisieren", "References öffnen", "#d9c0f1"],
  ["invoice", "Rechnungen und Zahlungen verwalten", "Rechnungen öffnen", "#9bd5c5"]
];
const toolkitHomeArtCache = new Map();

function toolkitHomeArtwork(id) {
  if (["design", "pdf", "references"].includes(id)) return met(id);
  if (toolkitHomeArtCache.has(id)) return toolkitHomeArtCache.get(id);
  const canvas = Po("canvas");
  canvas.width = 900;
  canvas.height = 470;
  const ctx = canvas.getContext("2d");
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const path = (points, color) => {
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const circle = (x, y, r, color) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const label = (text, x, y, size, color, family = "Arial,sans-serif", weight = 600) => {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px " + family;
    ctx.fillText(text, x, y);
  };
  function surface(x, y, angle, width, height, fill, paint) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = "#080d2046";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    rect(0, 0, width, height, fill);
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    paint();
    ctx.restore();
  }
  function backdrop(light, dark) {
    const gradient = ctx.createLinearGradient(650, 0, 140, 470);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    rect(0, 0, 900, 470, gradient);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#ffffff17";
    for (let radius = 145; radius < 680; radius += 39) {
      ctx.beginPath();
      ctx.arc(670, 175, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function bodyLines(x, y, maxWidth, count, color) {
    for (let row = 0; row < count; row++) rect(x, y + row * 14, maxWidth * (row === count - 1 ? .63 : row % 3 === 1 ? .81 : 1), 2, color);
  }
  function slide(x, y, angle, fill, accent, name, number) {
    surface(x, y, angle, 300, 180, fill, () => {
      label(name, 19, 34, 20, "#fff5ed");
      if (number === 1) {
        circle(191, 111, 54, accent);
        circle(212, 106, 35, fill);
        rect(64, 128, 79, 3, "#ffffff66");
      } else {
        for (const [bar, value] of [38, 67, 55, 86, 74].entries()) rect(79 + bar * 32, 148 - value, 18, value, bar === number ? "#f5d6bf" : accent);
        rect(65, 148, 185, 2, "#f5d6bf70");
      }
      label("0" + number, 269, 159, 12, "#ffede7");
    });
  }
  switch (id) {
    case "home":
      backdrop("#637899", "#273750");
      for (const [index, [x, y, angle, front, back]] of [
        [412, 102, .16, "#869dbb", "#a9bad0"], [228, 107, -.13, "#a9bbce", "#c5d0dc"], [310, 182, .02, "#5e7ba6", "#92acca"],
      ].entries()) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.shadowColor = "#09101a68";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 11;
        path([[0,17],[95,17],[110,0],[244,0],[244,154],[0,154]], back);
        ctx.shadowColor = "transparent";
        rect(24, 35, 183, 96, "#e9eff4");
        bodyLines(38, 46, 118, 4, "#a5b3c2");
        path([[0,70],[257,70],[243,166],[14,166]], front);
        rect(19, 139, 86, 2, "#e6f0f3ae");
        label(["Projekte","Dokumente","Ablage"][index], 19, 128, 14, "#18283c");
        ctx.restore();
      }
      break;
    case "writer":
      backdrop("#736689", "#383149");
      for (const [index, [x, y, angle, paper]] of [
        [458, 79, .16, "#e0d9eb"], [227, 108, -.14, "#e9e3f3"], [338, 132, -.015, "#f5f0f5"],
      ].entries()) {
        surface(x, y, angle, 215, 308, paper, () => {
          rect(25, 30, 26, 4, "#947fb7");
          label(["Notizen","Entwurf","Projektbrief"][index], 26, 79, index === 2 ? 25 : 21, "#38334e", "Georgia,serif");
          bodyLines(26, 101, 156, 7, "#b2a7c3");
          rect(26, 207, 142, 1, "#c8bfd1");
          bodyLines(26, 227, 121, 3, "#b2a7c3");
          label("0" + (index + 1), 175, 281, 10, "#776982");
        });
      }
      break;
    case "slides":
      backdrop("#9d5a5a", "#502d3e");
      slide(435, 80, .16, "#733e50", "#d47a79", "Vergleich", 2);
      slide(171, 130, -.15, "#5a3448", "#cf9494", "Überblick", 1);
      slide(356, 168, -.035, "#85505b", "#e7a690", "Wachstum", 3);
      break;
    case "data":
      backdrop("#5d8a76", "#2c4b46");
      surface(199, 101, -.07, 424, 263, "#e8f0ed", () => {
        rect(0, 0, 424, 36, "#316d59");
        label("Projektbudget", 20, 24, 16, "#eef8f0");
        for (let row = 0; row < 7; row++) {
          const y = 60 + row * 26;
          if (row % 2 === 0) rect(20, y - 10, 364, 23, "#cadfd7");
          rect(20, y + 15, 364, 1, "#aec9be");
          for (let col = 0; col < 4; col++) label(col ? (20 + row * 17 + col * 11) + (row === 0 ? " €" : "") : ["Kategorie","Entwurf","Entwicklung","Druck","Versand","Reserve","Gesamt"][row], 32 + col * 94, y + 5, 11, "#264940");
        }
      });
      surface(474, 191, .09, 247, 179, "#f0f5f0", () => {
        label("Ausgaben", 19, 29, 15, "#245a4a");
        for (const [bar, value] of [37, 67, 48, 85, 68].entries()) rect(30 + bar * 35, 132 - value, 20, value, bar % 2 ? "#53937f" : "#76ac98");
        rect(21, 132, 201, 1, "#659282");
      });
      break;
    case "motion":
      path([[0,421],[110,341],[195,364],[346,251],[438,324],[568,202],[704,328],[797,301],[900,390],[900,470],[0,470]], "#594354");
      path([[0,423],[134,373],[246,412],[371,338],[455,358],[568,272],[680,365],[774,347],[900,414],[900,470],[0,470]], "#473445");
      path([[0,441],[150,410],[267,433],[358,406],[447,434],[571,390],[720,423],[813,394],[900,421],[900,470],[0,470]], "#352c3f");
      break;
    case "text":
      backdrop("#4c6a93", "#202940");
      surface(185, 91, -.045, 532, 296, "#192137", () => {
        rect(0, 0, 532, 35, "#2c3b57");
        for (const [index, color] of ["#c1899c", "#d4b68a", "#87b8a6"].entries()) circle(19 + index * 14, 17, 3.5, color);
        label("src / studio.js", 190, 22, 12, "#bed2e9", "monospace");
        rect(0, 36, 45, 261, "#242e46");
        const lines = [
          ["export function", " render(scene) {"], ["  const", " frame = scene.timeline;"],
          ["  if", " (!frame.visible) return;"], ["", ""], ["  return", " frame.layers.map(layer => ({"],
          ["    opacity:", " layer.alpha,"], ["    transform:", " layer.matrix"], ["  }));", ""], ["}", ""],
        ];
        for (const [index, [head, body]] of lines.entries()) {
          const y = 65 + index * 23;
          label(String(index + 1), 18, y, 11, "#8499b9", "monospace");
          label(head, 66, y, 14, "#dfa9d2", "monospace");
          label(body, 66 + head.length * 8.44, y, 14, index % 2 ? "#b8d7e8" : "#9bc5a8", "monospace");
        }
      });
      break;
    case "invoice":
      backdrop("#5d8b8b", "#31464a");
      for (const [index, [x, y, angle, color]] of [[445, 83, .14, "#dce9e4"],[297, 99, -.1, "#f1f0e2"]].entries()) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const points = [[0,0],[170,0],[170,274]];
        for (let step = 0; step < 17; step++) points.push([170 - step * 10, step % 2 ? 283 : 274]);
        points.push([0,274]);
        ctx.shadowColor = "#13262b6b";
        ctx.shadowBlur = 23;
        ctx.shadowOffsetY = 13;
        path(points,color);
        ctx.shadowColor = "transparent";
        label(index ? "RECHNUNG" : "BELEG", 19, 37, 14, "#234d4b", "monospace");
        rect(19, 54, 132, 2, "#76928d");
        bodyLines(19, 75, 120, 6, "#819d99");
        rect(19, 172, 132, 2, "#76928d");
        label("Summe", 19, 195, 13, "#234d4b", "monospace");
        label("420,00 €", 19, 224, 18, "#234d4b", "monospace");
        for (let stripe = 0; stripe < 27; stripe++) if (stripe % 3 !== 2) rect(19 + stripe * 3, 244, stripe % 2 + 1, 13, "#435e59");
        ctx.restore();
      }
      break;
  }
  const url = canvas.toDataURL("image/png");
  toolkitHomeArtCache.set(id, url);
  return url;
}

function installToolkitHomeFeature({catalog, showOverview}) {
  const section = document.querySelector(".home-feature");
  const title = document.getElementById("home-feature-title");
  const action = document.getElementById("home-presentation-templates");
  const artwork = section.querySelector(".home-feature-art");
  const controls = document.getElementById("home-feature-rail");
  const shell = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = [];
  let activeIndex = -1;
  let activeArt;
  let startX;
  let suppressClickUntil = 0;

  function choose(index) {
    index = (index + toolkitHomeFeatures.length) % toolkitHomeFeatures.length;
    if (activeIndex === index) return;
    const previousArt = activeArt;
    const [id, caption, buttonLabel, accent] = toolkitHomeFeatures[index];
    section.dataset.feature = id;
    section.style.setProperty("--home-feature-accent", accent);
    title.textContent = caption;
    action.querySelector("span").textContent = buttonLabel;
    activeArt = Po("div", "", "toolkit-home-art-frame");
    activeArt.dataset.art = id;
    const image = Po("img");
    image.alt = "";
    image.src = toolkitHomeArtwork(id);
    if (id === "motion") activeArt.append(Po("span", "", "toolkit-home-motion-sun"));
    activeArt.append(image);
    const animate = previousArt && shell.dataset.motion !== "reduce" && !reduced.matches;
    artwork.replaceChildren(...(animate ? [previousArt, activeArt] : [activeArt]));
    if (animate) {
      const current = activeArt;
      current.animate([{opacity: 0}, {opacity: 1}], {duration: 200, easing: "ease-out"})
        .finished.then(() => { if (activeArt === current && previousArt.isConnected) previousArt.remove(); }, () => {});
      title.animate([{opacity: .45}, {opacity: 1}], {duration: 200, easing: "ease-out"});
    }
    activeIndex = index;
    buttons.forEach((button, buttonIndex) => {
      button.setAttribute("aria-pressed", String(buttonIndex === index));
      button.tabIndex = buttonIndex === index ? 0 : -1;
    });
    if (index === 0) {
      controls.scrollLeft = 0;
      return;
    }
    const button = buttons[index];
    const box = button.getBoundingClientRect();
    const rail = controls.getBoundingClientRect();
    if (box.left < rail.left) controls.scrollLeft += box.left - rail.left - 4;
    if (box.right > rail.right) controls.scrollLeft += box.right - rail.right + 4;
  }
  for (const [index, [id]] of toolkitHomeFeatures.entries()) {
    const name = catalog[id]?.name ?? (id === "invoice" ? "Rechnungen" : "Documents");
    const button = Po("button", name);
    button.type = "button";
    const icon = document.querySelector(`.workspace-switch [data-workspace="${id}"] > svg`);
    if (icon) {
      const label = Po("span", name);
      button.replaceChildren(icon.cloneNode(true), label);
    }
    button.dataset.featureTarget = id;
    button.addEventListener("click", () => choose(index));
    buttons.push(button);
    controls.append(button);
  }

  for (const [direction, offset] of [["prev",-1],["next",1]]) {
    section.querySelector("[data-feature-" + direction + "]").addEventListener("click", () => choose(activeIndex + offset));
  }
  controls.addEventListener("keydown", event => {
    const next = {ArrowLeft: activeIndex - 1, ArrowRight: activeIndex + 1, Home: 0, End: buttons.length - 1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
    buttons[activeIndex].focus({preventScroll: true});
  });
  section.addEventListener("touchstart", event => { startX = event.touches[0]?.clientX; }, {passive: true});
  section.addEventListener("touchend", event => {
    const shift = (event.changedTouches[0]?.clientX ?? startX) - startX;
    if (Math.abs(shift) <= 48) return;
    suppressClickUntil = performance.now() + 350;
    choose(activeIndex + (shift < 0 ? 1 : -1));
  }, {passive: true});
  function open() {
    if (performance.now() < suppressClickUntil) return;
    const [id] = toolkitHomeFeatures[activeIndex];
    if (id === "home") {
      document.getElementById("home-tab-library").click();
      document.getElementById("home-filter").focus({preventScroll: false});
    } else showOverview(id);
  }
  action.addEventListener("click", open);
  section.addEventListener("click", event => {
    if (!event.target.closest("button, a")) open();
  });
  choose(0);
}

const toolkitHomeExtensions = {writer:"kwrite", slides:"kpres", data:"kdata", design:"kdesign", motion:"kmotion", pdf:"pdf", text:"txt", invoice:"krech"};
const toolkitHomeLocationCache = new Map();
let toolkitHomeNameFrame;
let toolkitHomeNameCanvas;

function toolkitHomeName(record, archive) {
  const ext = toolkitHomeExtensions[record.workspace];
  if (record.filename) return record.filename;
  if (!ext || archive || record.workspace === "text" && /\.[\w-]{1,14}$/u.test(record.title)) return record.title;
  return record.title + "." + ext;
}

function toolkitHomeFitNames() {
  if (toolkitHomeNameFrame) return;
  toolkitHomeNameFrame = requestAnimationFrame(() => {
    toolkitHomeNameFrame = undefined;
    toolkitHomeNameCanvas ??= Po("canvas").getContext("2d");
    for (const name of document.querySelectorAll(".toolkit-home-filename[data-filename]")) {
      const width = name.clientWidth;
      const filename = name.dataset.filename;
      if (!width || name.dataset.lastWidth === width + "|" + filename) continue;
      name.dataset.lastWidth = width + "|" + filename;
      const style = getComputedStyle(name);
      toolkitHomeNameCanvas.font = [style.fontWeight, style.fontSize, style.fontFamily].join(" ");
      const measure = value => toolkitHomeNameCanvas.measureText(value).width;
      if (measure(filename) <= width - 1) {
        name.textContent = filename;
        continue;
      }
      const characters = Array.from(filename);
      let head = "", tail = "";
      const left = width * .66 - measure("…");
      for (let i = 0; i < characters.length && measure(head + characters[i]) < left; i++) head += characters[i];
      for (let i = characters.length - 1; i >= head.length && measure(head + "…" + characters[i] + tail) < width - 1; i--) tail = characters[i] + tail;
      name.textContent = head + "…" + tail;
    }
  });
}

function toolkitHomeFileName(record, archive) {
  const filename = toolkitHomeName(record, archive);
  const node = Po("strong", filename, "toolkit-home-filename");
  node.dataset.filename = filename;
  node.title = filename;
  toolkitHomeFitNames();
  return node;
}

function toolkitHomeFileStatus(record, archive) {
  const label = record.exists === false ? "Datei fehlt" : !archive && record.dirty ? "Geändert" : "Gespeichert";
  const status = Po("span", label, "toolkit-home-file-status");
  status.dataset.fileStatus = label === "Geändert" ? "changed" : label === "Datei fehlt" ? "missing" : "saved";
  return status;
}

function toolkitHomeFileLocation(record) {
  if (!gy()) return Promise.resolve(record);
  const key = SNe(record.workspace, record.documentId ?? record.id);
  if (record.nativeFileId || record.path) return Promise.resolve(record);
  const inMemory = yhe.get(key);
  if (inMemory?.path) return Promise.resolve(inMemory);
  if (!toolkitHomeLocationCache.has(key)) {
    const pending = Br("fileLocations", key).catch(() => undefined).finally(() => toolkitHomeLocationCache.delete(key));
    toolkitHomeLocationCache.set(key, pending);
  }
  return toolkitHomeLocationCache.get(key);
}

function toolkitHomePopulateFile(row, main, record, {archive, actions, status}) {
  row.classList.add("toolkit-home-file-row");
  main.setAttribute("aria-label", "Öffnen · " + toolkitHomeName(record, archive));
  const path = Po("span", archive ? "Lokale Ablage" : "–", "toolkit-home-path");
  row.append(path);
  const items = actions.map(item => ({
    icon: item.querySelector("svg")?.classList[1]?.replace("lucide-", "") ?? "chevron-right",
    label: item.title || item.getAttribute("aria-label") || item.textContent.trim(),
    action: () => item.click(),
  }));
  function showMenu(event) {
    event.preventDefault();
    const box = main.getBoundingClientRect();
    const keyboard = event.type === "keydown" || event.clientX === 0 && event.clientY === 0;
    sd({x: keyboard ? box.left : event.clientX, y: keyboard ? box.bottom : event.clientY, anchor: main,
      items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items]});
  }
  if (actions.length) {
    main.setAttribute("aria-haspopup", "menu");
    row.addEventListener("contextmenu", showMenu);
    main.addEventListener("keydown", event => {
      if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") showMenu(event);
    });
  }
  toolkitHomeFileLocation(record).then(location => {
    if (!location?.path || !row.isConnected) return;
    const filename = location.filename;
    const name = main.querySelector(".toolkit-home-filename");
    if (filename && name && name.dataset.filename !== filename) {
      name.dataset.filename = filename;
      name.title = filename;
      main.setAttribute("aria-label", "Öffnen · " + filename);
      toolkitHomeFitNames();
    }
    const fullPath = location.path;
    const directory = fullPath.replace(/[/\\][^/\\]+$/u, "") || fullPath;
    path.textContent = directory;
    path.title = fullPath;
    const fileId = location.nativeFileId ?? (record.exists ? location.id : null);
    if (!gy() || !fileId || record.exists === false) return;
    const reveal = Po("button", directory, "toolkit-home-path");
    reveal.type = "button";
    reveal.title = fullPath;
    reveal.setAttribute("aria-label", "Im Explorer zeigen · " + directory);
    reveal.addEventListener("click", () => khe(fileId).catch(error => status(error.message)));
    path.replaceWith(reveal);
    if (actions.length) items.push({icon:"map-pin", label:"Im Explorer zeigen", action:() => reveal.click()});
  });
  return row;
}

function installToolkitHomeExtras(create, open) {
  const panel = document.getElementById("toolkit-home-invoice");
  const summary = panel.querySelector("[data-home-invoice-summary]");
  let invoiceRefresh = 0;
  async function refreshInvoice() {
    const attempt = ++invoiceRefresh;
    const ledger = await Br("decks", toolkitInvoiceKey).catch(() => null);
    if (attempt !== invoiceRefresh || !ledger?.records) return;
    const issued = ledger.records.filter(record => record.issue && !record.supersededBy);
    const outstanding = issued.filter(record => (record.paymentEvents ?? []).reduce((value, event) => value + event.cents, 0) < record.issue.gross).length;
    const drafts = ledger.records.length - issued.length - ledger.records.filter(record => record.supersededBy).length;
    const state = [];
    if (outstanding) state.push(outstanding === 1 ? "1 offene Rechnung" : outstanding + " offene Rechnungen");
    if (drafts > 0) state.push(drafts === 1 ? "1 Entwurf" : drafts + " Entwürfe");
    summary.textContent = state.join(" · ") || (issued.length ? "Alle Zahlungen zugeordnet" : "Ausgangsrechnungen, Teilzahlungen und Belege.");
  }
  panel.querySelector("[data-home-new-invoice]").addEventListener("click", () => create("invoice"));
  panel.querySelector("[data-home-open-invoices]").addEventListener("click", () => open("invoice"));
  ["kulinna:documents", "kulinna:workspace-changed"].forEach(event => document.addEventListener(event, refreshInvoice));
  const library = document.querySelector("#home-workspace .home-library");
  new ResizeObserver(toolkitHomeFitNames).observe(library);
  document.fonts.ready.then(toolkitHomeFitNames);
  document.querySelector(".toolkit-home-brand .studio-emblem")?.replaceChildren(
    ...[...document.querySelector("#workspace-title .studio-emblem")?.childNodes ?? []].map(node => node.cloneNode(true))
  );
  for (const name of ["privacy", "credits"]) {
    const dialog = document.getElementById("toolkit-home-" + name);
    const button = document.querySelector("[data-home-" + name + "]");
    button.addEventListener("click", () => {
      if (dialog.open) return;
      dialog.showModal();
      dialog.querySelector(".toolkit-home-info-content").scrollTop = 0;
    });
    dialog.addEventListener("close", () => button.focus({preventScroll:true}));
    dialog.querySelector("[data-home-info-close]").addEventListener("click", () => dialog.close());
  }
  refreshInvoice();
}
