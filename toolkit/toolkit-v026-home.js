const toolkitHomeFeatures = [
  ["home", "Dateien lokal ablegen", "Ablage öffnen", "#fb0c7f"],
  ["writer", "Dokumente schreiben und gestalten", "Write öffnen", "#0c7ffb"],
  ["slides", "Ideen in Folien zeigen", "Present öffnen", "#fc4d4d"],
  ["data", "Daten ordnen und vergleichen", "Data öffnen", "#04dea6"],
  ["design", "Grafiken und Layouts gestalten", "Design öffnen", "#7d67fc"],
  ["motion", "Grafiken in Bewegung bringen", "Motion öffnen", "#fba529"],
  ["pdf", "PDFs prüfen und kommentieren", "PDF öffnen", "#fc4d4d"],
  ["text", "Code schreiben und ansehen", "Code öffnen", "#0c7ffb"],
  ["references", "Quellen organisieren", "References öffnen", "#7d67fc"],
  ["invoice", "Rechnungen und Zahlungen verwalten", "Rechnungen öffnen", "var(--invoice-accent, #ffcf46)"]
];
const toolkitHomeArtCache = new Map();

function toolkitHomeArtwork(id) {
  if (toolkitHomeArtCache.has(id)) return toolkitHomeArtCache.get(id);
  const canvas = Po("canvas");
  canvas.width = 900;
  canvas.height = 470;
  const ctx = canvas.getContext("2d");
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const rounded = (x, y, w, h, radius, color) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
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
  function officeFolder() {
    ctx.save();
    ctx.translate(223, 72);
    const cover = new Path2D("M0 55 Q0 37 18 37 H133 L155 16 Q163 9 173 9 H274 Q284 9 292 17 L311 37 H436 Q453 37 453 55 V302 Q453 319 436 319 H18 Q0 319 0 302 Z");
    ctx.shadowColor = "#240d245e";
    ctx.shadowBlur = 27;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#b55685";
    ctx.fill(cover);
    ctx.shadowColor = "transparent";
    rounded(178, 21, 90, 8, 4, "#e1a3bf");
    rounded(32, 61, 390, 168, 8, "#64364f");
    rounded(46, 65, 366, 173, 7, "#e3ccd2");
    rounded(58, 76, 350, 173, 7, "#e9d8db");
    rounded(70, 87, 332, 173, 7, "#f7eded");
    rounded(344, 78, 42, 18, 3, "#e19ab0");
    rounded(291, 78, 44, 18, 3, "#c8999b");
    label("Projektunterlagen", 91, 126, 23, "#644354", "Georgia,serif");
    bodyLines(92, 142, 205, 3, "#bba4ae");
    const pocket = new Path2D("M0 170 Q0 156 14 156 H431 Q449 156 448 173 L435 292 Q433 307 418 308 H27 Q11 308 10 292 Z");
    const finish = ctx.createLinearGradient(90, 148, 370, 322);
    finish.addColorStop(0, "#cc6292");
    finish.addColorStop(1, "#91416f");
    ctx.shadowColor = "#32162e55";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = finish;
    ctx.fill(pocket);
    ctx.shadowColor = "transparent";
    rounded(13, 158, 420, 4, 2, "#e897b6");
    rounded(113, 202, 220, 65, 5, "#6d3558");
    rounded(118, 207, 210, 55, 4, "#f3dbe4");
    ctx.textAlign = "center";
    label("Ablage", 223, 242, 22, "#553347");
    ctx.restore();
  }
  switch (id) {
    case "home":
      backdrop("#a94377", "#4b213d");
      officeFolder();
      break;
    case "writer":
      backdrop("#337abc", "#182d4e");
      for (const [index, name] of ["Notizen", "Projektbrief", "Entwurf"].entries()) {
        surface(140 + 212 * index, 83, 0, 196, 304, index === 1 ? "#f8faff" : "#e4eef8", () => {
          rect(22, 32, 26, 4, "#4c8bca");
          label(name, 22, 80, 23, "#244765", "Georgia,serif");
          bodyLines(22, 105, 145, 7, "#9baec5");
          rect(22, 211, 145, 1, "#b7c8db");
          bodyLines(22, 230, 120, 3, "#9baec5");
          label("0" + (index + 1), 161, 282, 10, "#516b86");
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
      backdrop("#319479", "#1a4c44");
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
    case "design":
      backdrop("#6959ae", "#302554");
      surface(215, 72, -.085, 245, 314, "#f6e8ed", () => {
        label("Form", 25, 76, 52, "#3f2a58", "Georgia,serif");
        label("und Farbe", 29, 107, 22, "#783e80", "Georgia,serif");
        path([[27,279],[134,132],[215,279]], "#775cad");
      });
      surface(438, 98, .115, 245, 314, "#322752", () => {
        circle(122, 160, 92, "#edb5c6");
        circle(152, 165, 68, "#a776c8");
        rect(31, 261, 70, 5, "#cab7e7");
      });
      break;
    case "motion":
      path([[0,421],[110,341],[195,364],[346,251],[438,324],[568,202],[704,328],[797,301],[900,390],[900,470],[0,470]], "#594354");
      path([[0,423],[134,373],[246,412],[371,338],[455,358],[568,272],[680,365],[774,347],[900,414],[900,470],[0,470]], "#473445");
      path([[0,441],[150,410],[267,433],[358,406],[447,434],[571,390],[720,423],[813,394],[900,421],[900,470],[0,470]], "#352c3f");
      break;
    case "pdf":
      backdrop("#a15356", "#4b2835");
      ctx.save();
      ctx.translate(canvas.width * .05, canvas.height * .05);
      ctx.scale(.9, .9);
      surface(153, 52, 0, 594, 366, "#8c5055", () => {
        rect(0, 0, 594, 32, "#673741");
        label("Prüfexemplar.pdf", 18, 21, 14, "#fff1ec");
        rounded(18, 49, 335, 299, 4, "#faf0e7");
        label("Projektbericht", 46, 91, 31, "#503440", "Georgia,serif");
        label("Ergebnisse", 46, 125, 15, "#795766");
        rounded(42, 148, 237, 13, 3, "#ffd287");
        rounded(42, 163, 187, 13, 3, "#ffd287");
        bodyLines(46, 140, 230, 6, "#ac8992");
        label("Nächste Schritte", 46, 245, 15, "#795766");
        bodyLines(46, 261, 235, 5, "#ac8992");
        rect(46, 266, 151, 2, "#bd4f68");
        rounded(42, 303, 120, 12, 3, "#edb7c1");
        rect(46, 308, 110, 2, "#926b74");
        label("Anmerkungen", 374, 73, 20, "#fff1ec");
        const notes = [
          [154, 89, "Zahlen prüfen", "Quelle für Summe ergänzen.", "#ffd287"],
          [267, 159, "Text kürzen", "Satz in zwei Teile gliedern.", "#edb7c1"],
          [308, 229, "Datum ergänzen", "Termin mit Team abstimmen.", "#edb7c1"],
        ];
        notes.forEach(([anchorY, top, heading, detail, color], index) => {
          ctx.beginPath();
          ctx.moveTo(330, anchorY);
          ctx.lineTo(367, top + 26);
          ctx.lineWidth = 2;
          ctx.strokeStyle = color;
          ctx.stroke();
          circle(333, anchorY, 10, "#9d4c61");
          label(String(index + 1), 330, anchorY + 4, 11, "#fff3eb");
          rounded(372, top, 204, 57, 6, color);
          label(heading, 387, top + 22, 16, "#552b39");
          label(detail, 387, top + 42, 12, "#683d49");
        });
      });
      ctx.restore();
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
    case "references":
      backdrop("#705caf", "#3b2d62");
      surface(203, 106, -.055, 489, 279, "#f3edf9", () => {
        rect(0, 0, 489, 43, "#675090");
        label("Quellenbibliothek", 24, 28, 17, "#f9f4ff");
        for (const [index, [name, detail]] of [
          ["Stadt als Archiv", "M. Vogel · 2023"], ["Visuelle Systeme", "E. Berger · 2021"], ["Atlas der Materialkultur", "Institut für Gestaltung · 2024"],
        ].entries()) {
          const y = 60 + index * 69;
          rect(22, y, 44, 49, ["#af91cf", "#a779ac", "#958cc9"][index]);
          label(name, 86, y + 20, 16, "#44345f", "Georgia,serif");
          label(detail, 86, y + 43, 12, "#684f83");
          rect(22, y + 58, 445, 1, "#d4c6e4");
        }
      });
      break;
    case "invoice":
      backdrop("#af8036", "#4b3329");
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

function toolkitHomeMotionAllowed(reduced) {
  return document.documentElement.dataset.motion !== "reduce" && !reduced.matches;
}

function installToolkitHomeFeature({catalog, showOverview}) {
  const section = document.querySelector(".home-feature");
  const title = document.getElementById("home-feature-title");
  const action = document.getElementById("home-presentation-templates");
  const artwork = section.querySelector(".home-feature-art");
  const controls = document.getElementById("home-feature-rail");
  const region = section.parentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = [];
  let activeIndex = -1;
  let activeArt;
  let startTouch;
  let suppressClickUntil = 0;
  let lastWheel = 0;
  let inView = false;
  let pointerInside = false;
  let advance;
  let manualUntil = 0;

  function scheduleAdvance() {
    clearTimeout(advance);
    if (!inView || document.hidden || !toolkitHomeMotionAllowed(reduced) ||
      pointerInside || region.contains(document.activeElement)) return;
    advance = setTimeout(() => {
      choose(activeIndex + 1);
      scheduleAdvance();
    }, Math.max(7200, manualUntil - performance.now()));
  }

  function chooseManually(index) {
    manualUntil = performance.now() + 12000;
    choose(index);
    scheduleAdvance();
  }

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
    const animate = previousArt && toolkitHomeMotionAllowed(reduced);
    artwork.replaceChildren(...(animate ? [previousArt, activeArt] : [activeArt]));
    if (animate) {
      const current = activeArt;
      current.animate([{opacity: 0, transform: "scale(1.025)"}, {opacity: 1, transform: "none"}], {duration: 260, easing: "ease-out"})
        .finished.then(() => { if (activeArt === current && previousArt.isConnected) previousArt.remove(); }, () => {});
      title.animate([{opacity: .35, transform: "translateY(3px)"}, {opacity: 1, transform: "none"}], {duration: 240, easing: "ease-out"});
    }
    activeIndex = index;
    buttons.forEach((button, buttonIndex) => {
      button.setAttribute("aria-pressed", String(buttonIndex === index));
      button.tabIndex = buttonIndex === index ? 0 : -1;
    });
    const button = buttons[index];
    const box = button.getBoundingClientRect();
    const rail = controls.getBoundingClientRect();
    const offset = index === 0 ? -controls.scrollLeft :
      box.left < rail.left ? box.left - rail.left - 4 :
        box.right > rail.right ? box.right - rail.right + 4 : 0;
    if (offset) controls.scrollBy({left: offset, behavior: animate ? "smooth" : "instant"});
  }
  for (const [index, [id]] of toolkitHomeFeatures.entries()) {
    const name = catalog[id]?.name ?? (id === "invoice" ? "Rechnungen" : "Documents");
    const button = Po("button", name);
    button.type = "button";
    button.innerHTML = BF(id === "home" ? "dokumente" : id);
    button.append(Po("span", name));
    button.dataset.featureTarget = id;
    button.addEventListener("click", () => chooseManually(index));
    buttons.push(button);
    controls.append(button);
  }

  for (const [direction, offset] of [["prev",-1],["next",1]]) {
    section.querySelector("[data-feature-" + direction + "]").addEventListener("click", () => chooseManually(activeIndex + offset));
  }
  const exposure = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    scheduleAdvance();
  }, {threshold: .4});
  exposure.observe(section);
  region.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    pointerInside = true;
    scheduleAdvance();
  });
  region.addEventListener("pointerleave", () => {
    pointerInside = false;
    scheduleAdvance();
  });
  region.addEventListener("focusin", scheduleAdvance);
  region.addEventListener("focusout", () => queueMicrotask(scheduleAdvance));
  document.addEventListener("visibilitychange", scheduleAdvance);
  reduced.addEventListener("change", scheduleAdvance);
  new MutationObserver(scheduleAdvance).observe(document.documentElement, {attributes: true, attributeFilter: ["data-motion"]});
  controls.addEventListener("keydown", event => {
    const next = {ArrowLeft: activeIndex - 1, ArrowRight: activeIndex + 1, Home: 0, End: buttons.length - 1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    chooseManually(next);
    buttons[activeIndex].focus({preventScroll: true});
  });
  section.addEventListener("wheel", event => {
    const delta = event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!delta || !event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel < 350) return;
    lastWheel = now;
    chooseManually(activeIndex + Math.sign(delta));
  }, {passive: false});
  section.addEventListener("touchstart", event => { startTouch = event.touches[0]; }, {passive: true});
  section.addEventListener("touchend", event => {
    const touch = event.changedTouches[0];
    if (!startTouch || !touch) return;
    const shift = touch.clientX - startTouch.clientX;
    if (Math.abs(shift) <= Math.max(48, Math.abs(touch.clientY - startTouch.clientY))) return;
    suppressClickUntil = performance.now() + 350;
    chooseManually(activeIndex + (shift < 0 ? 1 : -1));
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
    if (!event.composedPath().some(node => node instanceof Element && node.matches("button, a"))) open();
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

function installToolkitHomeExtras(openHome) {
  const home = document.getElementById("home-workspace");
  const content = home.querySelector(".home-content");
  const library = home.querySelector(".home-library");
  const settings = document.getElementById("toolkit-preferences");
  new ResizeObserver(toolkitHomeFitNames).observe(library);
  document.fonts.ready.then(toolkitHomeFitNames);
  home.querySelector(".toolkit-home-brand .studio-emblem")?.replaceChildren(
    ...[...document.querySelector("#workspace-title .studio-emblem")?.childNodes ?? []].map(node => node.cloneNode(true))
  );
  const privacy = document.getElementById("toolkit-home-privacy");
  const privacyButton = home.querySelector("[data-home-privacy]");
  privacyButton.addEventListener("click", () => {
    if (privacy.open) return;
    privacy.showModal();
    privacy.querySelector(".toolkit-home-info-content").scrollTop = 0;
  });
  privacy.addEventListener("close", () => privacyButton.focus({preventScroll:true}));
  privacy.querySelector("[data-home-info-close]").addEventListener("click", () => privacy.close());

  const credits = document.getElementById("toolkit-home-credits");
  const link = home.querySelector("[data-home-credits]");
  const title = credits.querySelector("h1");
  const scrollport = credits.querySelector(".toolkit-home-info-content");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let previousTitle = "";
  let previousScroll = 0;
  let frame;
  let lastTime;
  let position = 0;
  let autoResume;

  function creditsURL(show) {
    const search = new URLSearchParams(location.hash.slice(1));
    if (show) search.set("credits", "1");
    else search.delete("credits");
    const url = new URL(location.href);
    url.hash = search.toString();
    return url;
  }
  function requested() {
    return new URLSearchParams(location.hash.slice(1)).get("credits") === "1";
  }
  function advance(time) {
    const elapsed = Math.min(34, time - (lastTime ?? time));
    const end = scrollport.scrollHeight - scrollport.clientHeight;
    lastTime = time;
    position = Math.min(end, position + elapsed * .024);
    scrollport.scrollTop = position;
    if (position < end) frame = requestAnimationFrame(advance);
  }
  function playback() {
    if (credits.hidden) return;
    cancelAnimationFrame(frame);
    lastTime = undefined;
    position = scrollport.scrollTop;
    if (autoResume || scrollport.contains(document.activeElement) || document.hidden || !toolkitHomeMotionAllowed(reduced)) return;
    if (position < scrollport.scrollHeight - scrollport.clientHeight) frame = requestAnimationFrame(advance);
  }
  function showCredits() {
    if (!credits.hidden || home.hidden || !settings.hidden) return;
    previousTitle = document.title;
    previousScroll = home.scrollTop;
    document.title = "Kulinna Toolkit – Credits";
    content.hidden = true;
    credits.hidden = false;
    home.scrollTop = 0;
    scrollport.scrollTop = 0;
    title.focus({preventScroll: true});
    playback();
  }
  function hideCredits(refocus) {
    if (credits.hidden) return;
    credits.hidden = true;
    cancelAnimationFrame(frame);
    clearTimeout(autoResume);
    autoResume = undefined;
    if (!settings.hidden) return;
    content.hidden = false;
    if (home.hidden || document.body.dataset.overview) return;
    if (refocus) document.title = previousTitle;
    home.scrollTop = previousScroll;
    if (refocus) link.focus({preventScroll: true});
  }
  function followRoute() {
    link.href = creditsURL(true).href;
    if (!requested()) {
      hideCredits(true);
      return;
    }
    if (home.hidden || document.body.dataset.overview) openHome();
    showCredits();
  }
  function backToDocuments() {
    if (history.state?.toolkitCredits) history.back();
    else {
      history.replaceState(history.state, "", creditsURL(false));
      followRoute();
    }
  }
  function leaveCredits() {
    if (credits.hidden) return;
    history.replaceState({...history.state, toolkitCredits: false}, "", creditsURL(false));
    hideCredits(false);
  }
  link.addEventListener("click", event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
    event.preventDefault();
    history.pushState({...history.state, toolkitCredits: true}, "", creditsURL(true));
    followRoute();
  });
  credits.querySelector("[data-home-credits-close]").addEventListener("click", backToDocuments);
  function pauseForInput() {
    clearTimeout(autoResume);
    autoResume = setTimeout(() => {
      autoResume = undefined;
      playback();
    }, 3500);
    playback();
  }
  scrollport.addEventListener("wheel", pauseForInput, {passive: true});
  scrollport.addEventListener("pointerdown", pauseForInput, {passive: true});
  scrollport.addEventListener("focusin", playback);
  scrollport.addEventListener("focusout", () => queueMicrotask(playback));
  document.addEventListener("visibilitychange", playback);
  reduced.addEventListener("change", playback);
  new MutationObserver(playback).observe(document.documentElement, {attributes: true, attributeFilter: ["data-motion"]});
  window.addEventListener("popstate", followRoute);
  window.addEventListener("hashchange", followRoute);
  document.addEventListener("keydown", event => {
    if (credits.hidden || event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal")) return;
    event.preventDefault();
    event.stopPropagation();
    backToDocuments();
  }, {capture: true});
  document.addEventListener("kulinna:workspace-changed", leaveCredits);
  document.addEventListener("kulinna:overview", leaveCredits);
  settings.addEventListener("kulinna:settings-open", leaveCredits);
  queueMicrotask(followRoute);
}
