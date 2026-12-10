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
  function paper(x, y, angle, width, height, fill, ink, title) {
    surface(x, y, angle, width, height, fill, () => {
      label(title, 18, 38, 17, ink, "Georgia,serif");
      bodyLines(18, 60, width - 36, Math.floor((height - 72) / 18), ink + "48");
    });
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
      paper(156, 112, -.13, 236, 267, "#e4c4d2", "#785169", "Projektbrief");
      paper(521, 73, .15, 207, 265, "#f5dce7", "#785169", "Notizen");
      officeFolder();
      break;
    case "writer":
      backdrop("#337abc", "#182d4e");
      for (const [index, [name, x, y, angle]] of [
        ["Notizen", 182, 109, -.13], ["Entwurf", 488, 75, .15], ["Projektbrief", 344, 78, -.025],
      ].entries()) {
        surface(x, y, angle, 219, 294, index === 2 ? "#f8faff" : "#dbeafa", () => {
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
      paper(513, 66, .13, 207, 210, "#c8e4d7", "#39705e", "Auswertung");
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
      surface(508, 63, .15, 205, 279, "#55408b", () => {
        circle(105, 117, 67, "#cb8bb4");
        rect(31, 217, 96, 7, "#bba5da");
      });
      surface(215, 72, -.085, 245, 314, "#f6e8ed", () => {
        label("Form", 25, 76, 52, "#3f2a58", "Georgia,serif");
        label("und Farbe", 29, 107, 22, "#783e80", "Georgia,serif");
        path([[27,279],[134,132],[215,279]], "#775cad");
      });
      surface(438, 89, .115, 245, 278, "#322752", () => {
        circle(122, 160, 92, "#edb5c6");
        circle(152, 165, 68, "#a776c8");
        rect(31, 261, 70, 5, "#cab7e7");
      });
      break;
    case "motion":
      backdrop("#ad704e", "#553447");
      surface(147, 112, -.13, 307, 193, "#754355", () => {
        circle(147, 98, 42, "#e3a469");
        path([[0,151],[74,115],[139,152],[187,118],[307,162],[307,193],[0,193]], "#50364c");
      });
      surface(491, 72, .14, 248, 193, "#d08a54", () => {
        circle(143, 87, 30, "#f7c486");
        path([[0,141],[71,112],[115,150],[171,103],[248,156],[248,193],[0,193]], "#704253");
      });
      surface(200, 104, 0, 490, 260, "#533449", () => {});
      ctx.globalCompositeOperation = "destination-out";
      rect(202, 106, 486, 256, "#000");
      ctx.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.translate(202, 106);
      ctx.scale(486 / 900, 256 / 470);
      path([[0,421],[110,341],[195,364],[346,251],[438,324],[568,202],[704,328],[797,301],[900,390],[900,470],[0,470]], "#594354");
      path([[0,423],[134,373],[246,412],[371,338],[455,358],[568,272],[680,365],[774,347],[900,414],[900,470],[0,470]], "#473445");
      path([[0,441],[150,410],[267,433],[358,406],[447,434],[571,390],[720,423],[813,394],[900,421],[900,470],[0,470]], "#352c3f");
      ctx.restore();
      break;
    case "pdf":
      backdrop("#a15356", "#4b2835");
      paper(179, 105, -.14, 255, 288, "#ead0cb", "#8a4852", "Anhang");
      surface(495, 87, .13, 227, 270, "#f5ddcf", () => {
        label("Randnotizen", 22, 38, 20, "#813f4b", "Georgia,serif");
        for (const [index, name] of ["Abschnitt prüfen", "Quelle ergänzen", "Freigabe erteilt"].entries()) {
          rounded(18, 64 + index * 54, 186, 36, 4, ["#faedbc", "#efbdba", "#ead2cc"][index]);
          label(name, 28, 87 + index * 54, 13, "#713644");
        }
      });
      surface(334, 88, .02, 244, 292, "#faf0e7", () => {
        label("Prüfexemplar", 22, 65, 26, "#713644", "Georgia,serif");
        rounded(20, 118, 175, 16, 3, "#f4cf90");
        bodyLines(23, 100, 177, 11, "#b48a8f");
        rounded(116, 257, 84, 36, 4, "#b96370");
        label("Geprüft", 134, 280, 13, "#fff6ee");
      });
      break;
    case "text":
      backdrop("#4c6a93", "#202940");
      paper(158, 95, -.12, 226, 252, "#c3d6e8", "#3c5470", "README.md");
      surface(524, 64, .13, 205, 243, "#344763", () => {
        label("Vorschau", 16, 29, 15, "#d3dfee", "monospace");
        for (const [index, value] of [85, 65, 110, 75].entries()) rect(25, 58 + index * 28, value, 7, "#7796b9");
      });
      surface(213, 118, -.018, 480, 252, "#192137", () => {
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
      paper(162, 108, -.15, 222, 259, "#cfbddf", "#594377", "Literatur");
      paper(504, 71, .15, 224, 250, "#e6d9ee", "#594377", "Quellenbelege");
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
      paper(507, 76, .12, 222, 260, "#e6c982", "#715434", "Zahlungsstatus");
      for (const [index, [x, y, angle, color]] of [[212, 110, -.13, "#dce9e4"],[381, 80, .015, "#f1f0e2"]].entries()) {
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
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = [];
  let activeIndex = -1;
  let activeArt;
  let startTouch;
  let suppressClickUntil = 0;
  let lastWheel = 0;
  let inView = false;
  const hovered = new Set();
  let advance;
  let runningSince = 0;
  let remaining = 7200;

  function scheduleAdvance() {
    if (advance !== undefined) {
      clearTimeout(advance);
      advance = undefined;
      remaining = Math.max(0, remaining - (performance.now() - runningSince));
    }
    const offscreen = !inView || document.hidden;
    section.toggleAttribute("data-feature-offscreen", offscreen);
    const paused = offscreen || !toolkitHomeMotionAllowed(reduced) ||
      hovered.size > 0 || section.matches(":has(:focus-visible)") || controls.matches(":has(:focus-visible)");
    section.toggleAttribute("data-feature-paused", paused);
    if (paused) return;
    runningSince = performance.now();
    advance = setTimeout(() => {
      advance = undefined;
      remaining = 7200;
      choose(activeIndex + 1);
      scheduleAdvance();
    }, remaining);
  }

  function chooseManually(index) {
    clearTimeout(advance);
    advance = undefined;
    remaining = 12000;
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
    button.title = name;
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
  for (const control of [section, controls]) {
    control.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      hovered.add(control);
      scheduleAdvance();
    });
    control.addEventListener("pointerleave", () => {
      hovered.delete(control);
      scheduleAdvance();
    });
    control.addEventListener("focusin", scheduleAdvance);
    control.addEventListener("focusout", () => queueMicrotask(scheduleAdvance));
  }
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
  if (!archive && !record.nativeWindow && !record.dirty) {
    const saved = yhe.get(SNe(record.workspace, record.id));
    if (saved?.filename) {
      const savedTitle = record.workspace === "text" ? saved.filename : toolkitDocumentNameParts(saved.filename).name;
      if (!toolkitHasNewLibraryTitle(saved,record.title,savedTitle)) return saved.filename;
    }
  }
  const filename = toolkitRecordedDocumentFilename(record);
  if (filename) return filename;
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
      const {name: filename} = toolkitDocumentNameParts(name.dataset.filename);
      if (!width || name.dataset.lastWidth === width + "|" + filename) continue;
      name.dataset.lastWidth = width + "|" + filename;
      const style = getComputedStyle(name);
      toolkitHomeNameCanvas.font = [style.fontWeight, style.fontSize, style.fontFamily].join(" ");
      const measure = value => toolkitHomeNameCanvas.measureText(value).width;
      if (measure(filename) <= width - 1) {
        toolkitSetDocumentNameMotion(name, filename);
        continue;
      }
      const characters = Array.from(filename);
      let head = "", tail = "";
      const left = width * .66 - measure("…");
      for (let i = 0; i < characters.length && measure(head + characters[i]) < left; i++) head += characters[i];
      for (let i = characters.length - 1; i >= head.length && measure(head + "…" + characters[i] + tail) < width - 1; i--) tail = characters[i] + tail;
      toolkitSetDocumentNameMotion(name, filename, head + "…" + tail);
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
  const missing = record.exists === false && !(archive && record.blob instanceof Blob);
  const label = missing ? "Datei fehlt" : !archive && record.dirty ? "Geändert" : "Gespeichert";
  const status = Po("span", label, "toolkit-home-file-status");
  status.dataset.fileStatus = label === "Geändert" ? "changed" : label === "Datei fehlt" ? "missing" : "saved";
  return status;
}

function toolkitHomeFileLocation(record) {
  if (record.path || record.blob instanceof Blob) return Promise.resolve(record);
  const key = SNe(record.workspace, record.documentId ?? record.id);
  const inMemory = yhe.get(key);
  if (inMemory && !record.nativeWindow) return Promise.resolve(inMemory);
  if (record.nativeWindow && !gy()) return Promise.resolve(record);
  const table = gy() ? "fileLocations" : "documents";
  const lookup = table + ":" + key;
  if (!toolkitHomeLocationCache.has(lookup)) {
    const pending = Br(table, key).catch(() => undefined).finally(() => toolkitHomeLocationCache.delete(lookup));
    toolkitHomeLocationCache.set(lookup, pending);
  }
  return toolkitHomeLocationCache.get(lookup);
}

function toolkitHomeArchiveRecords(entries, apps) {
  const seen = new Set();
  return entries.filter(entry => entry?.blob instanceof Blob)
    .sort((left, right) => (right.modified ?? 0) - (left.modified ?? 0))
    .filter(entry => {
      const identity = toolkitArchiveFileIdentity(entry);
      if (identity.some(key => seen.has(key))) return false;
      identity.forEach(key => seen.add(key));
      return true;
    }).map(entry => {
      const filename = toolkitRecordedDocumentFilename(entry) || entry.title || "Unbenannt";
      const detected = p2(filename);
      const workspace = Object.hasOwn(apps, entry.workspace) || entry.workspace === "external"
        ? entry.workspace : Object.hasOwn(apps, detected) ? detected : "external";
      return {...entry, filename, title:entry.title || toolkitDocumentNameParts(filename).name, workspace};
    });
}

function toolkitArchiveFileIdentity(record) {
  const keys = [];
  if (!record) return keys;
  if (record.nativeFileId) keys.push("id:" + record.nativeFileId);
  if (typeof record.path === "string" && record.path) keys.push("path:" + record.path.replaceAll("\\", "/").toLowerCase());
  return keys;
}

const toolkitManagedArchivePrefix = "managed-documents-recovered-v1:";
const toolkitManagedDocumentKey = id => "managed-documents:" + id;
let toolkitManagedArchiveRecovery;

function toolkitRecoverManagedArchive(apps) {
  if (!gy() || !eh || toolkitManagedArchiveRecovery) return;
  toolkitManagedArchiveRecovery = (async () => {
    const managed = toolkitLinkedNativeSupported
      ? await qU("managed-documents").then(response => response.items ?? [], () => CNe()) : await CNe();
    const candidates = managed.filter(item => item?.managedDocuments === true && item.exists === true && item.id && item.path);
    if (!candidates.length) return;
    const [existing, recovered, trash] = await Promise.all([
      Br("documents"), xwe(toolkitManagedArchivePrefix), xwe(toolkitTrashPrefix),
    ]);
    const active = new Set([...existing, ...trash.map(entry => entry.record)].flatMap(toolkitArchiveFileIdentity));
    const processed = new Set(recovered.flatMap(toolkitArchiveFileIdentity));
    let additions = 0;
    for (const item of candidates) {
      const {id: nativeFileId, path, filename, modified} = item;
      const source = {nativeFileId, path};
      const identity = toolkitArchiveFileIdentity(source);
      if (identity.some(key => processed.has(key))) continue;
      const recoveryKey = toolkitManagedArchivePrefix + nativeFileId;
      const changes = [{table: "decks", key: recoveryKey, value: source}];
      let recoveredDocument;
      try {
        if (!identity.some(key => active.has(key))) {
          const blob = await OO(nativeFileId);
          const id = toolkitManagedDocumentKey(nativeFileId);
          recoveredDocument = {...source, id, filename, blob, workspace:Object.hasOwn(apps, p2(filename)) ? p2(filename) : "external",
            title:toolkitDocumentNameParts(filename).name, modified, folder:"", destination:"library"};
          changes.push({table:"documents", key:id, value:recoveredDocument});
        }
        await dr(changes);
        identity.forEach(key => processed.add(key));
        if (recoveredDocument) additions++;
      } catch {
        // The registered file can still be opened from Downloads if it could not be copied.
      }
    }
    if (additions) document.dispatchEvent(new Event("kulinna:archive-changed"));
  })().catch(() => {});
}

const toolkitOfflineArchiveFiles = new WeakSet();

async function toolkitArchivedDocumentFile(record) {
  if (record.nativeFileId && gy()) {
    try { return await OO(record.nativeFileId); }
    catch (error) { if (!(record.blob instanceof Blob)) throw error; }
  }
  if (!(record.blob instanceof Blob)) throw new Error("Es ist keine gespeicherte Kopie verfügbar.");
  const file = new File([record.blob], toolkitHomeName(record, true),
    {type:record.blob.type, lastModified:record.modified});
  if (record.nativeFileId) toolkitOfflineArchiveFiles.add(file);
  return file;
}

function toolkitPathControl(path, status) {
  const control = Po("button", path, "toolkit-home-path");
  control.type = "button";
  toolkitSetPath(control, path);
  control.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(control.textContent);
      P1("Pfad kopiert.");
    } catch {
      status("Der Pfad konnte nicht in die Zwischenablage kopiert werden.");
    }
  });
  return control;
}

function toolkitSetPath(control, path) {
  control.textContent = path;
  control.title = path + " · Zum Kopieren klicken";
  control.setAttribute("aria-label", "Pfad kopieren · " + path);
}

function toolkitHomePopulateFile(row, main, record, {archive, actions, status}) {
  row.classList.add("toolkit-home-file-row");
  main.setAttribute("aria-label", "Öffnen · " + toolkitHomeName(record, archive));
  const organiser = archive && record.blob instanceof Blob && typeof toolkitDocumentsExplorer !== "undefined" && toolkitDocumentsExplorer;
  const virtualPath = organiser && organiser.pathName(record.folder);
  const copyable = record.path || virtualPath;
  let path = copyable ? toolkitPathControl(copyable, status) :
    Po("span", archive ? "Lokale Ablage" : "–", "toolkit-home-path");
  if (organiser) organiser.makeDraggable(main, record);
  row.append(path);
  const items = actions.map(item => ({
    icon: item.querySelector("svg")?.classList[1]?.replace("lucide-", "") ?? "chevron-right",
    label: item.title || item.getAttribute("aria-label") || item.textContent.trim(),
    action: () => item.click(),
  }));
  if (organiser) items.push(...organiser.fileItems(record, main));
  if (!archive) {
    const forceClose = toolkitForceDocumentItem(record, main);
    if (forceClose) items.push(forceClose);
  }
  function showMenu(event) {
    event.preventDefault();
    const trigger = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : main;
    const box = trigger.getBoundingClientRect();
    const keyboard = event.type === "keydown" || event.clientX === 0 && event.clientY === 0;
    sd({x: keyboard ? box.left : event.clientX, y: keyboard ? box.bottom : event.clientY, anchor: trigger,
      items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items]});
  }
  if (items.length) {
    main.setAttribute("aria-haspopup", "menu");
    row.addEventListener("contextmenu", showMenu);
    main.addEventListener("keydown", event => {
      if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") showMenu(event);
    });
    if (archive && typeof toolkitDocumentsControl === "function") {
      const menu = toolkitDocumentsControl("Optionen · " + toolkitHomeName(record, archive), "ellipsis", showMenu, true);
      menu.setAttribute("aria-haspopup", "menu");
      menu.classList.add("toolkit-documents-file-menu");
      row.dataset.documentsActions = "true";
      row.append(menu);
    }
  }
  toolkitHomeFileLocation(record).then(location => {
    if (!location || !row.isConnected) return;
    const recorded = toolkitRecordedDocumentFilename(record);
    const locationName = toolkitRecordedDocumentFilename({...location, workspace: record.workspace});
    const matchingRemoteName = locationName?.replace(/\.[^.]+$/u, "") === record.title;
    if (location !== record && record.nativeWindow &&
        (record.nativeFileId ? location.nativeFileId !== record.nativeFileId : !matchingRemoteName)) return;
    const filename = !record.dirty ? locationName || recorded : recorded || locationName;
    if (filename) toolkitUpdateRowFilename(main, filename);
    const fullPath = location.path;
    if (!fullPath) return;
    if (path instanceof HTMLButtonElement) toolkitSetPath(path, fullPath);
    else {
      const copy = toolkitPathControl(fullPath, status);
      copy.id = path.id;
      path.replaceWith(copy);
      path = copy;
    }
    const fileId = location.nativeFileId ?? (record.exists ? location.id : null);
    if (!gy() || !fileId || record.exists === false) return;
    if (items.length && !items.some(item => item.label.startsWith("Im Explorer zeigen"))) {
      items.push({icon:"map-pin", label:"Im Explorer zeigen", action:() => khe(fileId).catch(error => status(error.message))});
    }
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
