function installToolkitOverviewScenes() {
  const overview = document.getElementById("app-overview");
  const homeWorkspace = document.getElementById("home-workspace");
  const homeDashboard = homeWorkspace.querySelector(".home-content");
  const invoiceWorkspace = document.getElementById("invoice-workspace");
  const invoiceDashboard = document.getElementById("invoice-dashboard");
  const settings = document.getElementById("toolkit-preferences");
  const palette = {
    home: ["#e8549f", 12, -9],
    writer: ["#5394f5", 16, -21],
    slides: ["#e8616b", -17, 15],
    data: ["#4cc89a", 15, 20],
    design: ["#a384f5", -22, -9],
    motion: ["#e8a845", 19, -20],
    pdf: ["#dc8090", -11, 12],
    text: ["#568bea", 20, 24],
    invoice: ["var(--invoice-accent, #ffcf46)", -15, -19],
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

    const [accent, pitch, yaw] = palette[workspace];
    const duration = 19 + Math.random() * 3;
    const ringCount = 7;
    scene = document.createElement("div");
    scene.className = "tk-overview-scenery";
    scene.dataset.sceneWorkspace = workspace;
    scene.setAttribute("aria-hidden", "true");
    scene.inert = true;
    scene.style.setProperty("--tunnel-accent", accent);
    scene.style.setProperty("--tunnel-pitch", pitch + "deg");
    scene.style.setProperty("--tunnel-yaw", yaw + "deg");
    scene.style.setProperty("--tunnel-x", 50 + yaw * .64 + "%");
    scene.style.setProperty("--tunnel-y", 52 + pitch * .46 + "%");
    scene.style.setProperty("--tunnel-bank", (pitch - yaw) * .27 + "deg");
    scene.style.setProperty("--tunnel-duration", duration + "s");
    for (let index = 0; index < ringCount; index += 1) {
      const ring = document.createElement("i");
      ring.style.setProperty("--tunnel-phase", duration * -(index + .7) / ringCount + "s");
      ring.style.setProperty("--tunnel-rest-depth", 180 - index * 305 + "px");
      ring.style.setProperty("--tunnel-rest-opacity", .73 - index * .09);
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
