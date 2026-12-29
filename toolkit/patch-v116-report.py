"""Report local update decisions. Windows retains ownership of setup verification."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    script = (root / "report-116.js").read_text(encoding="utf-8")
    css = (root / "report-116.css").read_text(encoding="utf-8")
    start = bundle.index("function gct() {")
    end = bundle.index("else await automatic();", start)
    updater = bundle[start:end]

    def change(old, new):
        nonlocal updater
        if updater.count(old) != 1:
            raise ValueError(f"Update hook changed: {old}")
        updater = updater.replace(old, new)

    change('if (!value || value.state === "current" || value.state === "restart") return value;',
           '''if (!value) return null;
      if (value.state === "current") return value.version===installed ? value : null;
      if (value.state === "restart") return newer(value.version) ? value : null;''')
    change('if (mark && (mark.source!==installed',
           '''report116.resume(mark);
    if (mark && (mark.at>Date.now() || mark.source!==installed''')
    change('const cachedRelease = savedResult();',script+'''
  const cachedRelease = savedResult();
  if (!cachedRelease && read("result")) reset99();''')
    change('!!cachedRelease && !["current","staged"].includes(cachedRelease.state);',
           '''!!cachedRelease && cachedRelease.state!=="current" &&
    (cachedRelease.state!=="staged" || navigator.onLine);''')
    change('function render() {','function render() {\n    report116.refresh();')
    change('const description = needsNewUpdater ?', '''const description = report116.planned(release)
        ? "Toolkit aktualisiert die Oberfläche und den Windows-Host. Vor der Installation wird die Signatur geprüft."
        : needsNewUpdater ?''')
    change('if (manual) { noticeText = "Du bist offline.', '''report116.status("Offline · Prüfung ausstehend");
      if (manual) { noticeText = "Du bist offline.''')
    change('saving = ["activate", "save-update"].includes(action);',
           '''saving = ["activate", "save-update"].includes(action);
    report116.status(saving?"Speichern und Prüfen …":"Prüfung läuft …");''')
    change('restarting = true;', 'restarting = true;\n        report116.status("Neustart angefordert");')
    change('release = {state:result.state, version:result.version || installed};',
           '''release = {state:result.state, version:result.state==="current"?installed:result.version};
      if (go && release.state==="available" && ["native","delta","full"].includes(result.updateRoute)) {
        release.updateRoute=result.updateRoute;
        release.nativePlanned=result.updateRoute==="native" && result.nativePlanned===true;
      }
      report116.status("");''')
    change('if (saving) downloadError = error.message', '''report116.status(saving?"Aktualisierung fehlgeschlagen":"Prüfung fehlgeschlagen");
      if (saving) downloadError = error.message''')
    change('const link = document.createElement("a");',
           '''report116.status("Download angefordert · Installation manuell",true);
    const link = document.createElement("a");''')
    change('if (state === "browser-available") {','''if (state === "browser-available") {
      report116.status(hosted?"Dokumente werden gespeichert …":"Browser-Version angefordert");''')
    change('forget99(resumeId99);\n        busy = false;', '''forget99(resumeId99);
        report116.status("Speichern fehlgeschlagen");
        busy = false;''')
    change('canCloseForUpdate = data.closedUpdate === true;',
           '''canCloseForUpdate = data.closedUpdate === true;
      report116.features(data);''')
    change('if (!busy) { noticeText = ""; downloadError = ""; }',
           '''if (!busy) { noticeText = ""; downloadError = ""; report116.status(""); }''')
    return header.replace("</head>", "<style>" + css + "</style></head>", 1),bundle[:start]+updater+bundle[end:]
