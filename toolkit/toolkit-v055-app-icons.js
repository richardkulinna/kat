const toolkitIconAliases = {home:"kulinna-toolkit", dokumente:"documents", writer:"write", slides:"present", text:"code", invoice:"rechnungen"};

function toolkitIconLayers(workspace) {
  const name = toolkitIconAliases[workspace] || workspace;
  if (!Object.hasOwn(toolkitIconAssets, name)) return "";
  return Object.entries(toolkitIconAssets[name]).map(([variant, svg]) =>
    `<image class="toolkit-app-icon-${variant}" width="128" height="128" href="data:image/svg+xml;base64,${svg}"/>`).join("");
}

function toolkitIconPreferences(settings) {
  if (!["original", "symbols", "glass"].includes(settings.appIconStyle)) {
    settings.appIconStyle = settings.monochrome === true ? "symbols" : settings.monochrome === false ? "original" : "glass";
  }
  delete settings.monochrome;
  delete settings.theme;
  return settings;
}

function toolkitApplyAppIconStyle(style) {
  const changed = document.body.dataset.appIconStyle !== style;
  document.documentElement.dataset.toolkitTheme = style;
  document.body.dataset.appIconStyle = style;
  document.body.dataset.logos = style === "symbols" ? "mono" : "color";
  if (go && changed) bE({type:"kulinna.app-icon-style", style});
}

// The browser tab follows the visible workspace, including local overlays.
function toolkitWatchFavicon() {
  const icon = document.querySelector('link[rel="icon"]');
  if (!icon) return;
  let previous;
  const refresh = () => {
    const body = document.body;
    const hub = document.querySelector("#kt-hub70[open]");
    const area = hub?.dataset.area || (document.querySelector("#home-workspace[data-docs-explorer]:not([hidden])") ? "documents" : body.dataset.activeWorkspace);
    const name = toolkitIconAliases[area] || area;
    const style = body.dataset.appIconStyle || "glass";
    const source = (toolkitIconAssets[name] || toolkitIconAssets["kulinna-toolkit"])[style];
    if (source && source !== previous) {
      previous = source;
      icon.href = "data:image/svg+xml;base64," + source;
    }
  };
  const watcher = new MutationObserver(refresh);
  watcher.observe(document.body, {attributeFilter:["data-active-workspace","data-app-icon-style"],childList:true});
  const home = document.getElementById("home-workspace");
  if (home) watcher.observe(home, {attributeFilter:["data-docs-explorer","hidden"]});
  refresh();
}
document.addEventListener("DOMContentLoaded", toolkitWatchFavicon, {once:true});
