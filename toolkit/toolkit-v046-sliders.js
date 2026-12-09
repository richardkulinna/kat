function toolkitInstallRangeAppearance() {
  const selector = 'input[type="range"]:not([data-toolkit-setting-range])';
  function paint(input) {
    const min = input.min === "" ? 0 : Number(input.min);
    const max = input.max === "" ? 100 : Number(input.max);
    const progress = max > min ? Math.max(0, Math.min(1, (input.valueAsNumber - min) / (max - min))) : 0;
    const value = (Number.isFinite(progress) ? progress * 100 : 0) + "%";
    if (input.style.getPropertyValue("--toolkit-range-value") !== value) input.style.setProperty("--toolkit-range-value", value);
  }
  function paintWithin(root) {
    if (!(root instanceof Element)) return;
    if (root.matches(selector)) paint(root);
    if (root.childElementCount) root.querySelectorAll(selector).forEach(paint);
  }
  function refresh() { paintWithin(document.body); }
  for (const name of ["input", "change", "focusin"]) {
    document.addEventListener(name, event => { if (event.target.matches?.(selector)) paint(event.target); }, true);
  }
  for (const name of ["kulinna:workspace-changed", "kulinna:documents"]) document.addEventListener(name, refresh);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") {
        if (record.target.matches(selector)) paint(record.target);
        else if (record.attributeName === "open" && record.target.matches("dialog[open]")) paintWithin(record.target);
      } else for (const node of record.addedNodes) paintWithin(node);
    }
  }).observe(document.body, {subtree:true, childList:true, attributes:true,
    attributeFilter:["value", "min", "max", "aria-valuetext", "open"]});
  refresh();
}

queueMicrotask(toolkitInstallRangeAppearance);
