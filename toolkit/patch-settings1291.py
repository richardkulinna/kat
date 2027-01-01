"""Autosave settings in place, keeping workspace actions separate from form submissions."""
def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Autoprefs anchor mismatch {old[:90]} ({bundle.count(old)})')
        bundle = bundle.replace(old,new,1)
    # Keep the existing footer geometry and the explicit Done action for keyboard users.
    old='<button type="button" id="toolkit-preferences-cancel">Abbrechen</button>'
    if header.count(old)!=1: raise ValueError('Missing settings footer')
    header=header.replace(old,'').replace('class="primary">Einstellungen speichern</button>', 'class="primary">Fertig</button>')
    edit('e("toolkit-preferences-cancel").addEventListener("click",()=>requestSettingsClose());','')
    edit('      await toolkitDocumentVersions.configure(changed);\n      read();',
         '''      const submitted=values();
      await toolkitDocumentVersions.configure(changed);
      original=toolkitDocumentVersions.settings();
      if (interval.value===String(submitted.interval)) interval.set(original.interval);
      if (retention.value===String(submitted.retention)) retention.set(original.retention);''')
    edit('e("toolkit-ui-zoom-reset").onclick = () => { zoomSetting.set("100"); };',
         'e("toolkit-ui-zoom-reset").onclick = () => { zoomSetting.set("100"); autoSave(); };')
    edit('const requestExit = toolkitMenuExit({dirty:dirtySettings,save:saveSettings,name:()=>"Einstellungen"});\nn.toolkitSaveSettingsForExit = () => n.hidden || !dirtySettings() || saveSettings();', '''function requestExit(leave, unused, cancel) {
  if (!savingSettings && !dirtySettings()) return false;
  saveSettings().then(ok => { if(ok && !n.hidden) leave(); else if(!ok) cancel?.(); });
  return true;
}
n.toolkitSaveSettingsForExit = () => n.hidden || saveSettings();''')
    start=bundle.index('function saveSettings() {\n  if (savingSettings)')
    end=bundle.index('e("toolkit-preferences-standards").addEventListener',start)
    bundle=bundle[:start]+'''const doneButton = r.querySelector('[type="submit"]');
function autoSave(){
  if (n.hidden || (!dirtySettings() && !savingSettings)) return;
  // Apply to the live shell before the next paint, even if another window holds the lock.
  const stored=i;
  try { i={...i,...Object.fromEntries(s.map(key=>[key,c(key)]))}; p(); }
  finally { i=stored; }
  void saveSettings();
}
function saveSettings() {
  if (savingSettings) return savingSettings;
  if (!dirtySettings()) return Promise.resolve(true);
  const status=e("toolkit-settings-save-status");
  status.textContent="Wird gespeichert …";
  savingSettings=Promise.resolve().then(async()=>{
    try {
      // Read the latest controls inside the lock. A rapid change back to the original
      // value must never be replaced by an older snapshot awaiting the same lock.
      while (dirtySettings()) {
        const persist = () => {
          const layout = n.toolkitAppLayoutDraft?.();
          const changed = Object.fromEntries(s.filter(key=>c(key)!==a[key]).map(key=>[key,c(key)]));
          if (!layout && !Object.keys(changed).length) return;
          const before=toolkitPreferenceSnapshot();
          const stored=JSON.parse(localStorage.getItem(zC)) ?? i;
          const updated=toolkitIconPreferences({...HY,...stored,...changed});
          if (layout) updated.appBar={layout,folders86:true};
          localStorage.setItem(zC,JSON.stringify(updated));
          for (const key of s) if (!(key in changed) && a[key]!==updated[key]) u(key,updated[key]);
          i=updated;
          a={...i};
          toolkitRememberPreferences(before,toolkitPreferenceSnapshot());
          n.dispatchEvent(new Event("kulinna:settings-saved"));
          p();
        };
        if (navigator.locks) await navigator.locks.request(zC,persist);
        else persist();
        if(versionPreferences.changed()) await versionPreferences.save();
      }
      status.textContent="Automatisch gespeichert";
      return true;
    } catch {
      status.textContent="Speichern fehlgeschlagen. Mit „Fertig“ erneut versuchen.";
      e4("Die Einstellungen konnten nicht gespeichert werden.");
      return false;
    } finally { savingSettings=undefined; }
  });
  return savingSettings;
}
for (const type of ["input","change"]) r.addEventListener(type,autoSave);
n.addEventListener("kulinna:layout-edited",autoSave);
r.addEventListener("submit",event=>{event.preventDefault(); autoSave();});
doneButton.addEventListener("click",event=>{
  event.preventDefault();
  if (event.detail || document.activeElement===doneButton) requestSettingsClose();
  else autoSave();
});
'''+bundle[end:]
    edit('  function renderSettings() {\n    const fixed = buttonFor("home",','''  function renderSettings() {
    if (JSON.stringify(pending)!==layoutAtOpen)
      settingsPage.dispatchEvent(new Event("kulinna:layout-edited"));
    const fixed = buttonFor("home",''')
    edit('const message = submit.disabled ? "Einstellungen werden gespeichert …" : dirty() ? "Ungespeicherte Änderungen" : "";',
         '''const message = dirty() ? "Wird gespeichert …" : "Automatisch gespeichert";''')
    return header,bundle
