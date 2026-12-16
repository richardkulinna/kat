const toolkitSyncedDefaults = Object.freeze({
  density: "comfortable", icons: true, documents: "open", motion: "full",
  appIconStyle: "glass", commonsLookup: false, clipboardButtons: false, uiZoom: "100",
  ambientMotion: true, workspaceLight: true, smoothScroll: true, spellEnabled: true, spellLanguage: "document",
  spellDuplicates: true, autosave: true, interval: 60, retention: 7,
  capitalize: false, arrows: true, reduceGlass: false, windowsTip: true,
  appLayout: Object.freeze(["writer", "slides", "data", "separator:default", "pdf", "text", "references"]),
});

const toolkitSyncedChoices = {
  density: ["comfortable", "compact"], documents: ["open", "projects", "library"],
  motion: ["system", "reduce", "full"], appIconStyle: ["original", "symbols", "glass"],
  uiZoom: ["90", "100", "110", "125", "150"], spellLanguage: ["document", "de-DE", "en-US"],
  interval: [0, 5, 15, 60, 360, 1440], retention: [1, 7, 30],
};

const toolkitSyncedAppIds = new Set(["writer", "slides", "data", "design", "motion", "pdf", "text", "references", "invoice", "boards", "notes", "flow"]);

function toolkitLayout88(value) {
  if (!Array.isArray(value) || value.length > 31 || new Set(value).size !== value.length) return false;
  const seen = new Set();
  return value.every(item => {
    if (typeof item !== "string" || item.length > 220) return false;
    const match = /^folder86:([a-z,]+):([^\u0000-\u001f]{1,36})$/u.exec(item);
    if (!match && !(toolkitSyncedAppIds.has(item) || /^separator:[a-z0-9-]{1,48}$/i.test(item))) return false;
    if (!match && item.startsWith("separator:")) return true;
    if (match && !match[2].trim()) return false;
    return (match ? match[1].split(",") : [item]).every(id => {
      if (!toolkitSyncedAppIds.has(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  });
}

// User-initiated only. No account IDs, paths, localStorage dumps or document state.
function toolkitEditors88(value) {
  const record = v => !!v && typeof v === "object" && !Array.isArray(v);
  const fields = (obj, ok) => record(obj) && Object.entries(obj).every(([k,v])=>ok(k,v));
  const area = a => toolkitSyncedAppIds.has(a) || a === "home";
  if (!record(value) || Object.keys(value).length !== 7) return false;
  return fields(value.appearance,(a,t)=>["text","data"].includes(a) && ["dark","light"].includes(t)) &&
    fields(value.keys,(k,v)=>/^[a-z][-a-zA-Z0-9]{0,40}$/.test(k) && typeof v==="string" && v.length<=64 && !/[\u0000-\u001f<>]/.test(v)) &&
    fields(value.code,(k,v)=>k==="fontSize"?Number.isFinite(v)&&v>=6&&v<=120:
      k==="tabWidth"?Number.isInteger(v)&&v>=1&&v<=32:
      k==="tabMode"?typeof v==="string" && /^(custom|[0-9]{1,2})$/.test(v):
      ["wrap","mono","numbers","closeBrackets","matchBrackets","indentOnSyntax"].includes(k)&&typeof v==="boolean") &&
    fields(value.grid,(k,v)=>area(k)&&fields(v,(field,n)=>field==="size"?Number.isFinite(n)&&n>=4&&n<=240:
      ["snap","show"].includes(field)&&typeof n==="boolean")) &&
    fields(value.pairs,(k,v)=>area(k)&&Array.isArray(v)&&v.length<=16&&v.every(item=>
      ["round","square","curly","single","double","german","german-single","guillemets","backticks","angle","smartDouble","autoDouble"].includes(item))) &&
    fields(value.status,(k,v)=>area(k.split(".")[0])&&/^[a-z]+\.[a-zA-Z0-9.-]{1,80}$/.test(k)&&["show","hide"].includes(v)) &&
    Array.isArray(value.words)&&value.words.every(v=>typeof v==="string"&&v.length>=2&&v.length<=48&&/^[\p{L}\p{M}']+$/u.test(v));
}

function toolkitIsSyncedPreference(name, value) {
  if (name === "editors88") return toolkitEditors88(value);
  if (!Object.hasOwn(toolkitSyncedDefaults, name)) return false;
  if (name === "appLayout") return toolkitLayout88(value);
  if (Object.hasOwn(toolkitSyncedChoices, name)) return toolkitSyncedChoices[name].includes(value);
  return typeof value === "boolean";
}

function toolkitIsSyncedChange(name, entry) {
  return !!entry && typeof entry === "object" && !Array.isArray(entry) &&
    Object.keys(entry).length === 2 && Object.hasOwn(entry, "base") && Object.hasOwn(entry, "value") &&
    Number.isSafeInteger(entry.base) && entry.base >= 0 && toolkitIsSyncedPreference(name, entry.value);
}

export { toolkitSyncedDefaults, toolkitIsSyncedPreference, toolkitIsSyncedChange };
