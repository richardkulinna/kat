function installToolkitOverviewScenes() {
  const overview = document.getElementById("app-overview");
  const homeWorkspace = document.getElementById("home-workspace");
  const homeDashboard = homeWorkspace.querySelector(".home-content");
  const invoiceWorkspace = document.getElementById("invoice-workspace");
  const invoiceDashboard = document.getElementById("invoice-dashboard");
  const settings = document.getElementById("toolkit-preferences");
  const palette = {
    home: ["#e8549f", 1.17, -8],
    writer: ["#5394f5", 1.36, -13],
    slides: ["#e8616b", 1.05, 10],
    data: ["#4cc89a", 1.38, 6],
    design: ["#a384f5", 1.16, -18],
    motion: ["#e8a845", 1.31, 16],
    pdf: ["#dc8090", 1.03, -5],
    text: ["#568bea", 1.51, 9],
    references: ["#9791f1", 1.13, -12],
    invoice: ["#e3ac59", 1.31, -10],
  };
  let scene;

  function setVisibility() {
    if (scene) scene.dataset.sceneOffscreen = String(document.hidden);
  }

  function update(event) {
    const appShown = !overview.hidden;
    const homeShown = !homeWorkspace.hidden && !homeDashboard.hidden && settings.hidden;
    const invoiceShown = !invoiceWorkspace.hidden && !invoiceDashboard.hidden;
    const surface = appShown ? overview : homeShown ? homeWorkspace : invoiceShown ? invoiceWorkspace : null;
    const workspace = appShown ? document.body.dataset.overview : homeShown ? "home" : "invoice";
    if (event?.type !== "kulinna:overview" && scene?.parentElement === surface && scene?.dataset.sceneWorkspace === workspace) return;
    scene?.remove();
    scene = null;
    if (!surface || !Object.hasOwn(palette, workspace)) return;

    const [accent, ratio, angle] = palette[workspace];
    const duration = 30 + Math.random() * 6;
    scene = document.createElement("div");
    scene.className = "tk-overview-scenery";
    scene.dataset.sceneWorkspace = workspace;
    scene.setAttribute("aria-hidden", "true");
    scene.inert = true;
    scene.style.setProperty("--tunnel-accent", accent);
    scene.style.setProperty("--tunnel-ratio", ratio + Math.random() * .14);
    scene.style.setProperty("--tunnel-angle", angle + Math.random() * 8 - 4 + "deg");
    scene.style.setProperty("--tunnel-x", 47.8 + Math.random() * 4.4 + "%");
    scene.style.setProperty("--tunnel-y", 45.8 + Math.random() * 8.4 + "%");
    scene.style.setProperty("--tunnel-duration", duration + "s");
    for (let index = 0; index < 6; index += 1) {
      const ring = document.createElement("i");
      ring.style.setProperty("--tunnel-phase", duration * -(index + .7) / 6 + "s");
      ring.style.setProperty("--tunnel-rest-size", 1.14 - index * .15);
      ring.style.setProperty("--tunnel-rest-opacity", 0.62 - index * .076);
      scene.append(ring);
    }
    setVisibility();
    surface.prepend(scene);
  }

  document.addEventListener("kulinna:overview", update);
  document.addEventListener("kulinna:workspace-changed", update);
  document.addEventListener("visibilitychange", setVisibility);
  const observer = new MutationObserver(update);
  for (const panel of [homeWorkspace, homeDashboard, invoiceDashboard, settings]) {
    observer.observe(panel, {attributes: true, attributeFilter: ["hidden"]});
  }
  update();
}
