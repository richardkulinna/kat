"""Toolkit 0.87 – local update checks, recovery and return to the active editor."""
SESSION = r"""
let lastEditor87;
document.addEventListener("kulinna:workspace-changed", () => {
  if (wh?.[_u]?.documents?.().length) lastEditor87 = _u;
});

function updateFocus87(version) {
  try {
    const store = go ? localStorage : sessionStorage;
    const key = "kulinna.update-focus87." + toolkitDocumentVersionScope();
    if (version) {
      store.removeItem(key);
      const workspace = wh[_u]?.documents?.().length ? _u : lastEditor87;
      const doc = wh[workspace]?.documents?.().find(d=>d.active);
      if (doc) store.setItem(key,JSON.stringify({workspace,id:doc.id,version,at:Date.now()}));
      return;
    }
    const raw = store.getItem(key);
    if (!raw) return;
    const target = JSON.parse(raw);
    if (Date.now()-target.at > 900000) { store.removeItem(key); return; }
    if (target.version !== document.querySelector('meta[name="kulinna-version"]')?.content) return;
    const {workspace,id} = target;
    if (!wh[workspace]?.documents?.().some(d=>d.id===id)) return;
    store.removeItem(key);
    if (document.querySelector("dialog:modal") || toolkitIsWebsitePreview()) return;
    us(workspace,{focus:false});
    wh[workspace].openDocument(id,{focus:true});
    if (go) kE({owner:nb,workspace,id},"select");
    else window.focus();
  } catch { /* Optional focus recovery cannot block updates or launch. */ }
}

function updateProblem87(area, record, retry) {
  const name = record.title || record.filename || "Ohne Titel";
  return {label:(wh[area]?.name || area) + " · " + name, retry};
}

function updateError87(problems) {
  const error = new Error("Sicherung fehlgeschlagen für " + problems.map(p=>p.label).join(", "));
  error.problems87 = problems;
  return error;
}

async function updateSnapshot87(area, record) {
  try { return await jG(area,record.id); }
  catch (error) {
    if (!document.body.inert) throw error;
    throw updateError87([updateProblem87(area, record, async()=>{
      if (!wh[area].documents().some(d=>d.id===record.id)) throw new Error("Dokument geschlossen");
      if (await toolkitDocumentVersions.pin(area,record.id) == null) throw new Error("Sicherung nicht verfügbar");
    })]);
  }
}

async function checkMirrors87() {
  const problems = [];
  for (const [area, app] of Object.entries(wh)) {
    for (const record of app.documents()) {
      if (!record.dirty || !toolkitDocumentAutosave.enabled(area,record.id)) continue;
      const retry = async()=>{
        if (!app.documents().some(d=>d.id===record.id) ||
            !toolkitDocumentAutosave.enabled(area,record.id) ||
            !await toolkitDocumentVersions.flush(area,record.id)) throw new Error("Sicherung ausstehend");
      };
      try { await retry(); }
      catch { problems.push(updateProblem87(area,record,retry)); }
    }
  }
  if (problems.length) throw updateError87(problems);
}

function showUpdateProblems87(error) {
  const dialog = document.createElement("dialog");
  dialog.id = "update-retry87";
  dialog.setAttribute("aria-label","Sicherung prüfen");
  dialog.style.cssText = "margin:auto;width:min(92vw,520px);max-height:80vh;overflow:auto;padding:24px;border:0;border-radius:20px;background:Canvas;color:CanvasText;box-shadow:0 12px 60px #0003";
  const add = (parent,tag,text)=>{
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  add(dialog,"h2","Sicherung prüfen");
  add(dialog,"p","Das Update wurde angehalten. Prüfe den Speicherort und starte das Update nach der Sicherung erneut.");
  // A cloned tab shares the initiator's session key. Only the complete
  // update protocol can allocate and commit a separate slot for it.
  const cloned = !go && toolkitBrowserUpdateLease?.instance;
  const problems = error.problems87 || (cloned ? [] : [{label:"Lokale Sitzung",retry:()=>toolkitCheckpointForUpdate(hk)}]);
  if (!problems.length) add(dialog,"p","Öffne das Update im ursprünglichen Fenster erneut, um diese Sitzung getrennt zu sichern.");
  for (const problem of problems) {
    const row = add(dialog,"div","");
    row.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;overflow-wrap:anywhere";
    add(row,"span",problem.label);
    const button = add(row,"button","Erneut sichern");
    button.style.flexShrink="0";
    button.setAttribute("aria-live","polite");
    button.onclick = async()=>{
      button.disabled = true;
      button.textContent = "Sichere …";
      try { await problem.retry(); button.textContent = "Gesichert"; }
      catch { button.textContent = "Fehler · Noch einmal"; button.disabled = false; }
    };
  }
  add(dialog,"button","Schließen").onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
"""

def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        assert bundle.count(old)==1,old
        bundle=bundle.replace(old,new)
    start=bundle.index('  for (const [area, app]',bundle.index('// Wait for opted-in mirrors'))
    end=bundle.index('  // Serialize after any pending',start)
    edit(bundle[start:end],'  await checkMirrors87();\n')
    marker='async function toolkitCheckpointForUpdate(checkpoint)'
    edit(marker,SESSION+marker)
    edit('let h=await jG(s,c.id);toolkitDocumentVersions.observe','let h=await updateSnapshot87(s,c);toolkitDocumentVersions.observe')
    edit('const snapshot = await jG(workspace, originalId);','const snapshot = await updateSnapshot87(workspace, record);')
    edit('    toolkitReleaseSuiteExit();\n    throw error;', '    toolkitReleaseSuiteExit();\n    if (forUpdate) showUpdateProblems87(error);\n    throw error;')
    edit('try { await toolkitSaveBrowserWindowsForUpdate(); }','try { updateFocus87(release.version); await toolkitSaveBrowserWindowsForUpdate(); }')
    marker='return canCloseForUpdate ? request("save-update", true) : openSetup();'
    edit(marker,'if (canCloseForUpdate) updateFocus87(release.version);\n      '+marker)
    marker='}installToolkitPolish();installToolkitCodeFormatting();'
    edit(marker,'}void toolkitLaunchView.then(()=>updateFocus87(),()=>{});installToolkitPolish();installToolkitCodeFormatting();')
    return header,bundle
