const toolkitSyncedDefaults = Object.freeze({
  density: "comfortable", icons: true, documents: "open", motion: "system",
  appIconStyle: "original", commonsLookup: false, clipboardButtons: false, uiZoom: "100",
  ambientMotion: true, workspaceLight: true, spellEnabled: true, spellLanguage: "document",
  spellDuplicates: true, autosave: true, interval: 60, retention: 7,
  capitalize: false, arrows: true,
  appLayout: Object.freeze(["writer", "slides", "data", "separator:default", "pdf", "text", "references"]),
});

const toolkitSyncedChoices = {
  density: ["comfortable", "compact"], documents: ["open", "projects", "library"],
  motion: ["system", "reduce", "full"], appIconStyle: ["original", "symbols", "glass"],
  uiZoom: ["90", "100", "110", "125", "150"], spellLanguage: ["document", "de-DE", "en-US"],
  interval: [0, 5, 15, 60, 360, 1440], retention: [1, 7, 30],
};

const toolkitSyncedAppIds = new Set(["writer", "slides", "data", "design", "motion", "pdf", "text", "references", "invoice"]);

function toolkitIsSyncedPreference(name, value) {
  if (!Object.hasOwn(toolkitSyncedDefaults, name)) return false;
  if (name === "appLayout") return Array.isArray(value) && value.length <= 31 &&
    new Set(value).size === value.length && value.every(item => typeof item === "string" &&
      (toolkitSyncedAppIds.has(item) || /^separator:[a-z0-9-]{1,48}$/i.test(item)));
  if (Object.hasOwn(toolkitSyncedChoices, name)) return toolkitSyncedChoices[name].includes(value);
  return typeof value === "boolean";
}

export { toolkitSyncedDefaults, toolkitIsSyncedPreference };
