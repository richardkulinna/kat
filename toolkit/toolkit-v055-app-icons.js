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
