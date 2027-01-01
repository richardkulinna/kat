"""Revalidate a Windows offer without treating a missing host version as a setup request."""

def apply(bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(old)
        bundle=bundle.replace(old,new)
    edit('const waitingForWindows = go && state === "available" && canCloseForUpdate === null;',
         'const retryDirect = go && ["available","manual-available","host","setup-available"].includes(state);')
    edit('!waitingForWindows && newer(release?.version)', 'newer(release?.version)')
    edit('const needsNewUpdater = state === "available" && go && !canCloseForUpdate;',
         'const needsNewUpdater = retryDirect && (state !== "available" || !canCloseForUpdate);')
    edit('Dein Windows-Host unterstützt das Direktupdate noch nicht. Installiere einmal das aktuelle Setup. Danach kannst du hier aktualisieren.',
         'Beim Klick prüft Toolkit das Direktupdate erneut. Das Setup kannst du separat herunterladen.')
    edit('const requiresSetup = needsNewUpdater || ["manual-available", "host", "setup-available", "setup-saved"].includes(state);',
         'const requiresSetup = state === "setup-saved";')
    edit('needsNewUpdater ? "Windows-Setup herunterladen" :','needsNewUpdater ? "Speichern & Updaten" :')
    edit('    if (["manual-available", "host", "setup-available"].includes(state)) return openSetup();',
    """    if (go && ["available","manual-available","host","setup-available"].includes(state)) {
      const expected = release.version;
      const before = hostBuild99;
      if (!canCloseForUpdate) {
        busy = true;
        render();
        try {
          p7e();
          for (let i=0;i<30 && !canCloseForUpdate;i++)
            await new Promise(resolve=>setTimeout(resolve,50));
        } finally { busy = false; render(); }
      }
      if (!await request("check",true)) return;
      if (busy || release?.version !== expected || (before && before !== hostBuild99)) return;
      if (!canCloseForUpdate || !["available","staged"].includes(release.state)) {
        if (["current","restart"].includes(release.state)) return;
        downloadError = !canCloseForUpdate
          ? "Windows hat das Speichern und Schließen nicht bestätigt. Starte Toolkit neu und versuche es erneut."
          : "Windows konnte das Direktupdate nicht bestätigen. Prüfe deine Verbindung und versuche es erneut.";
        report116.status("Direktupdate nicht bestätigt");
        render();
        return;
      }
      updateFocus87(expected);
      return request("save-update",true);
    }""")
    edit('if (state === "available" || state === "staged" && canCloseForUpdate) {\n      if (canCloseForUpdate) updateFocus87(release.version);\n      return canCloseForUpdate ? request("save-update", true) : openSetup();',
         'if (state === "staged" && canCloseForUpdate) {\n      updateFocus87(release.version);\n      return request("save-update", true);')
    return bundle
