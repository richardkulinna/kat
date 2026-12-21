"""Host/HTML identity, explicit recovery after interrupted update transactions."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'Update 0.99: {key}')
        bundle=bundle.replace(key,replacement)
    anchor='document.getElementById("desktop-version").textContent = platform + " " + installed;'
    edit(anchor,(root/"update-099.js").read_text(encoding="utf-8"))
    edit("      canRestart = data.restartForUpdate === true;",'''      if (validVersion(data.hostVersion)) {
        const previous = read("host");
        hostBuild99=data.hostVersion;
        host99.textContent="Windows-Host "+hostBuild99;
        if (previous && previous!==hostBuild99) {
          reset99(); release=null; attemptedAt=0; queueMicrotask(automatic);
        }
        write("host",hostBuild99);
      }
      canRestart = data.restartForUpdate === true;''')
    edit('        e4(downloadError);','''        failure99=true;
        resume99();
        e4(downloadError);''')
    edit('Installiere das aktuelle Windows-Setup für den neuen Update-Ablauf.',
         'Dein Windows-Host unterstützt das Direktupdate noch nicht. Installiere einmal das aktuelle Setup. Danach kannst du hier aktualisieren.')
    edit('      const result = await (go ? nativeUpdate(action) : browserUpdate());',
         '''      const hostAtStart99 = hostBuild99;
      const result = await (go ? nativeUpdate(action) : browserUpdate());
      if (action==="check" && hostAtStart99 && hostBuild99!==hostAtStart99) return false;''')
    edit('    let restarting = false;\n    try {','''    let restarting = false;
    const resumeId99 = saving ? checkpoint99(release?.version) : null;
    try {''')
    edit('    } finally { busy = restarting; saving = restarting;', '''    } finally {
      if (!restarting) forget99(resumeId99);
      busy = restarting; saving = restarting;''')
    edit('      try { updateFocus87(release.version); await toolkitSaveBrowserWindowsForUpdate(); }\n      catch (error) {','''      let resumeId99;
      try {
        updateFocus87(release.version);
        resumeId99=checkpoint99(release.version);
        await toolkitSaveBrowserWindowsForUpdate();
      } catch (error) {
        forget99(resumeId99);''')
    css=(root/"update-099.css").read_text(encoding="utf-8")
    return header.replace("</head>","<style>"+css+"</style></head>",1),bundle
