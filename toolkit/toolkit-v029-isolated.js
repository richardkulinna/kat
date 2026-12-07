function toolkitIsolationArea() {
  const area = new URLSearchParams(location.hash.slice(1)).get("isolated");
  return toolkitIsEditorArea(area) ? area : "";
}

function toolkitIsEditorArea(area) {
  return ["writer", "slides", "data", "text", "pdf", "references", "invoice", "design", "motion"].includes(area);
}

function toolkitIsolationPrefix() {
  const area = toolkitIsolationArea();
  return area ? "isolated-" + area : "";
}

function toolkitIsolationSlot(slot) {
  const area = toolkitIsolationArea();
  if (!area) return slot;
  const prefix = "isolated-" + area;
  return slot === area || slot === "main" ? prefix : prefix + "-" + slot;
}

function toolkitSavedSlotInScope(slot) {
  if (typeof slot !== "string") return false;
  const prefix = toolkitIsolationPrefix();
  return prefix ? slot === prefix || slot.startsWith(prefix + "-") : !slot.startsWith("isolated-");
}

function toolkitSessionInScope(id) {
  if (typeof id !== "string") return false;
  const slot = id.replace(/^session17:version:/, "").replace(/^session17:doc:/, "").split(":", 1)[0];
  return toolkitSavedSlotInScope(slot);
}

function toolkitIsolationChannel() {
  const prefix = toolkitIsolationPrefix();
  return prefix ? "." + prefix : "";
}

function toolkitStandaloneHash(area) {
  return new URLSearchParams({fenster: area, neu: area, boot: "1", isolated: area}).toString();
}

function toolkitLaunchIsolated(area) {
  if (!toolkitIsEditorArea(area) || toolkitIsolationArea()) return;
  if (go) {
    bE({type: "kulinna.open-isolated", workspace: area});
    return;
  }
  const url = new URL(location.href);
  url.hash = toolkitStandaloneHash(area);
  const child = window.open("", "kulinna-isolated-" + area, "popup,width=1280,height=880");
  if (!child) {
    P1("Der Browser hat das zusätzliche Fenster blockiert.");
    return;
  }
  if (child.location.href === "about:blank") child.location.replace(url.href);
  child.focus();
}

function installToolkitIsolationUI() {
  function showMenu(event, anchor, workspace, isolated = false) {
    event.preventDefault();
    const open = toolkitWorkspaceIsOpen(workspace);
    const items = [open
      ? {label: "Schließen", icon: "x", action: () => toolkitCloseWorkspace(workspace)}
      : {label: "Öffnen", icon: "folder-open", action: () => toolkitOpenWorkspaceOverview(workspace)}];
    items.push({label: "Neues Dokument", icon: "file-plus", action: () => AL(workspace)});
    if (!isolated) items.push({
      label: $k[workspace].name + " eigenständig öffnen", icon: "external-link",
      action: () => toolkitLaunchIsolated(workspace),
    });
    const bounds = anchor.getBoundingClientRect();
    const point = event.type === "keydown" ? {x: bounds.left, y: bounds.bottom} : {x: event.clientX, y: event.clientY};
    sd({...point, anchor, items});
  }
  const area = toolkitIsolationArea();
  if (area) {
    document.documentElement.dataset.toolkitIsolated = area;
    const brand = document.getElementById("workspace-title");
    const emblem = brand.querySelector(".studio-emblem");
    emblem.removeAttribute("data-ui-icon");
    emblem.innerHTML = BF(area);
    brand.querySelector(".studio-wordmark span").textContent = $k[area].name;
    brand.title = $k[area].name + " öffnen";
    brand.setAttribute("aria-label", "Kulinna " + $k[area].name);
    brand.addEventListener("contextmenu", event => showMenu(event, brand, area, true));
    brand.addEventListener("keydown", event => {
      if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") showMenu(event, brand, area, true);
    });
    return;
  }
  function appMenu(event) {
    const anchor = event.target.closest("button[data-workspace]");
    const workspace = anchor?.dataset.workspace;
    if (!toolkitIsEditorArea(workspace)) return;
    showMenu(event, anchor, workspace);
  }
  const workspaces = document.querySelector(".workspace-switch");
  workspaces.addEventListener("contextmenu", appMenu);
  workspaces.addEventListener("keydown", event => {
    if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") appMenu(event);
  });
}
