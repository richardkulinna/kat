function installToolkitDepthTheme() {
  const root = document.documentElement;
  const headings = [...document.querySelectorAll("#home-title, #overview-title, #invoice-title, #toolkit-preferences-title, #refs-ribbon-tools > h1")];
  const motion = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const visible = new Set();
  const played = new Map();
  let intersections;
  let edits;

  function decorate(heading) {
    for (const original of [...heading.childNodes]) {
      if (original.nodeType !== Node.TEXT_NODE || !original.data.trim()) continue;
      const type = document.createElement("span");
      type.className = "toolkit-depth-type";
      const edge = document.createElement("span");
      edge.className = "toolkit-depth-edge";
      edge.dataset.depthLabel = original.data;
      edge.setAttribute("aria-hidden", "true");
      const face = document.createElement("span");
      face.className = "toolkit-depth-face";
      face.textContent = original.data;
      type.append(edge, face);
      original.replaceWith(type);
    }
  }

  function stopMotion(heading) {
    heading.querySelectorAll("[data-toolkit-depth-enter]").forEach(type => type.removeAttribute("data-toolkit-depth-enter"));
  }

  function enter(heading) {
    if (!visible.has(heading) || motion.matches || root.dataset.motion === "reduce" || document.hidden) return;
    const type = heading.querySelector(":scope > .toolkit-depth-type");
    if (!type || played.get(heading) === type.textContent) return;
    played.set(heading, type.textContent);
    type.dataset.toolkitDepthEnter = "";
  }

  function sync() {
    const glass = root.dataset.toolkitTheme === "glass";
    if ((!glass || document.hidden) && intersections) {
      intersections.disconnect();
      edits.disconnect();
      intersections = undefined;
      visible.clear();
      for (const heading of headings) stopMotion(heading);
    }

    if (!glass) {
      played.clear();
      for (const heading of headings) {
        heading.querySelectorAll(":scope > .toolkit-depth-type").forEach(type => type.replaceWith(type.textContent));
      }
      return;
    }
    if (document.hidden) return;

    if (!intersections) {
      intersections = new IntersectionObserver(entries => {
        for (const {target, isIntersecting, intersectionRatio} of entries) {
          if (isIntersecting && intersectionRatio >= .45) {
            visible.add(target);
            enter(target);
          } else {
            visible.delete(target);
            played.delete(target);
            stopMotion(target);
          }
        }
      }, {threshold: .45});

      edits = new MutationObserver(records => {
        for (const heading of new Set(records.map(record => record.target))) {
          decorate(heading);
          enter(heading);
        }
      });
      for (const heading of headings) {
        decorate(heading);
        edits.observe(heading, {childList: true});
        intersections.observe(heading);
      }
    }
    if (motion.matches || root.dataset.motion === "reduce") {
      for (const heading of visible) stopMotion(heading);
    }
  }

  for (const heading of headings) heading.addEventListener("animationend", event => {
    if (event.animationName === "toolkit-depth-arrive") event.target.removeAttribute("data-toolkit-depth-enter");
  });
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ["data-toolkit-theme", "data-motion"]});
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  sync();
}
