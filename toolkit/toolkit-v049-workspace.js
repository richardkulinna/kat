function toolkitInstallBrowserFullscreen() {
  const button = va("toolkit-browser-fullscreen");
  const root = document.documentElement;
  if (go || !document.fullscreenEnabled || !root.requestFullscreen) return;

  function render() {
    const active = document.fullscreenElement === root;
    const label = active ? "Vollbild beenden" : "Vollbild";
    button.replaceChildren(kv(active ? "minimize-2" : "maximize-2"));
    button.setAttribute("aria-label", label);
    button.title = label;
    button.disabled = Boolean(document.fullscreenElement && !active);
  }

  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      else if (!document.fullscreenElement) await root.requestFullscreen();
    } catch {
      document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Vollbild konnte nicht aktiviert werden."}));
    }
  });
  document.addEventListener("fullscreenchange", render);
  render();
}

function toolkitOpenDiagnosticSummary(title = "Toolkit-Status", text) {
  const dialog = va("toolkit-diagnostics");
  if (dialog.open) return;
  const version = document.querySelector('meta[name="kulinna-version"]').content;
  const workspace = document.body.dataset.overview || document.body.dataset.activeWorkspace;
  let preferences;
  try {
    preferences = JSON.parse(localStorage.getItem(toolkitDocumentVersionSettingsKey));
  } catch {}
  const {autosave, interval, retention} = toolkitDocumentVersionSettings(preferences);
  const open = va("global-document-tabs").querySelectorAll('[role="tab"]').length;
  const entries = [
    ["Version", version],
    ["Umgebung", go ? "Windows-App" : location.protocol === "file:" ? "Lokale HTML-Datei" : "Web-App"],
    ["Arbeitsbereich", document.querySelector(`.workspace-switch [data-workspace="${workspace}"]`)?.textContent.trim() || "Documents"],
    ["Offene Dokumente", open],
    ["Automatisches Speichern", autosave ? "Ein" : "Aus"],
    ["Sicherungsintervall", autosave && interval ? `${interval} Min.` : "Aus"],
    ["Aufbewahrung", `${retention} Tage`],
    ["Verbindung", navigator.onLine ? "Online" : "Offline"],
  ];
  va("toolkit-diagnostics-title").textContent = title;
  va("toolkit-diagnostics-summary").textContent = text ?? entries.map(([label, value]) => `${label}: ${value}`).join("\n");
  va("toolkit-diagnostics-feedback").textContent = "";
  dialog.showModal();
}

function toolkitInstallDiagnosticSummary() {
  const dialog = va("toolkit-diagnostics");
  const output = va("toolkit-diagnostics-summary");
  const copy = va("toolkit-diagnostics-copy");
  const message = va("toolkit-diagnostics-feedback");
  dialog.addEventListener("close", () => va("toolkit-commands").focus({preventScroll:true}));
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(output.textContent);
      message.textContent = "Status kopiert.";
    } catch {
      const selected = document.createRange();
      selected.selectNodeContents(output);
      const selection = document.getSelection();
      selection.removeAllRanges();
      selection.addRange(selected);
      message.textContent = "Status markiert. Du kannst ihn jetzt kopieren.";
    }
  });
  va("toolkit-diagnostics-close").addEventListener("click", () => dialog.close());
}

async function toolkitCopyOpenDocumentList() {
  const tabs = Array.from(va("global-document-tabs").querySelectorAll('[role="tab"]'));
  const titles = tabs.map(tab => ({
    name: tab.getAttribute("aria-label")?.replace(/ · Ungespeicherte Änderungen$/u, ""),
    app: tab.closest(".global-document-tab")?.dataset.appAppearance,
  })).filter(item => item.name);
  let detail = "Es sind keine Dokumente geöffnet.";
  if (titles.length) {
    const lines = titles.map(({name, app}) => {
      const area = document.querySelector(`.workspace-switch [data-workspace="${app}"]`)?.textContent.trim();
      return area ? `${name} · ${area}` : name;
    });
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      detail = titles.length === 1 ? "Geöffnetes Dokument als Liste kopiert." : `${titles.length} offene Dokumente als Liste kopiert.`;
    } catch {
      toolkitOpenDiagnosticSummary("Offene Dokumente", lines.join("\n"));
      return;
    }
  }
  document.dispatchEvent(new CustomEvent("kulinna:status", {detail}));
}
