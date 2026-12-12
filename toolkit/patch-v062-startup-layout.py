"""Keep hidden Documents artwork and duplicate icon parsing off the startup path."""

from pathlib import Path


ROOT = Path(__file__).parent


def change(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Startup layout anchor changed: {old[:120]}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    # The visual shell hides the legacy artwork. Render only on actual exposure.
    bundle = change(bundle, '    inView = entry.isIntersecting;', '    inView = entry.isIntersecting;\n    if (inView) paintArtwork();')
    bundle = change(bundle, '    image.src = toolkitHomeArtwork(id);', '''    if (canPaintArtwork()) image.src = toolkitHomeArtwork(id);''')
    bundle = change(bundle, '  function choose(index) {\n    index = (index + toolkitHomeFeatures.length)', '''  const root = document.documentElement;
  const home = document.getElementById("home-workspace");
  const canPaintArtwork = () => !home.hidden && !root.hasAttribute("data-toolkit-booting") &&
    inView;
  function paintArtwork() {
    if (!canPaintArtwork()) return;
    for (const image of artwork.querySelectorAll(".toolkit-home-art-frame img")) {
      const source = toolkitHomeArtwork(image.parentElement.dataset.art);
      if (image.src !== source) image.src = source;
    }
  }
  new MutationObserver(paintArtwork).observe(root, {attributes:true,
    attributeFilter:["data-theme", "data-toolkit-theme", "data-toolkit-booting"]});
  new MutationObserver(paintArtwork).observe(home, {attributes:true, attributeFilter:["hidden"]});

  function choose(index) {
    index = (index + toolkitHomeFeatures.length)''')
    bundle = change(bundle, '''  new MutationObserver(() => {
    for (const image of artwork.querySelectorAll(".toolkit-home-art-frame img")) {
      const source = toolkitHomeArtwork(image.parentElement.dataset.art);
      if (image.src !== source) image.src = source;
    }
  }).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme", "data-toolkit-theme"]});''', '')
    # The first card starts at the left edge, before the document has scrolled.
    bundle = change(bundle, '''    const button = buttons[index];
    const box = button.getBoundingClientRect();''', '''    if (!previousArt && index === 0) return;
    const button = buttons[index];
    const box = button.getBoundingClientRect();''')
    bundle = change(bundle,
        'for(let t of document.querySelectorAll("[data-ui-icon]")){let e=document.createElement("span");e.innerHTML=_t(t.dataset.uiIcon);let n=e.firstElementChild;n&&(n.setAttribute("aria-hidden","true"),n.setAttribute("focusable","false"),t.prepend(n))}',
        """{
  const prototypes = new Map();
  const parser = document.createElement("template");
  for (const control of document.querySelectorAll("[data-ui-icon]")) {
    const name = control.dataset.uiIcon;
    if (!prototypes.has(name)) {
      parser.innerHTML = _t(name);
      const icon = parser.content.firstElementChild;
      icon?.setAttribute("aria-hidden", "true");
      icon?.setAttribute("focusable", "false");
      prototypes.set(name, icon);
    }
    const icon = prototypes.get(name);
    if (icon) control.prepend(icon.cloneNode(true));
  }
}""")
    return header, bundle
