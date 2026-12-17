"""Toolkit window overview, uncluttered settings and inline sample document previews."""

STYLE = """
@media screen and (forced-colors:none) {
 html:root[data-theme] body #home-workspace #toolkit-preferences:not([hidden]),
 html:root[data-theme] body #toolkit-preferences:not([hidden]) #toolkit-preferences-form,
 html:root[data-theme] body #toolkit-preferences:not([hidden]) #toolkit-preferences-form
 :is(fieldset, .toolkit-settings-group-rows, .toolkit-setting-segments > [role=group], #toolkit-pref-tabs, [role=tabpanel], .toolkit-settings-header, .dialog-actions, #toolkit-settings-results, .toolkit-settings-section-title) {
   background:none!important; border-color:transparent!important; box-shadow:none!important;
   backdrop-filter:none!important;
 }
 html:root[data-theme] body #toolkit-preferences #toolkit-preferences-form #toolkit-pref-tabs [role=tab]:not(:hover,:focus-visible) {
   background:none!important;box-shadow:none!important;border-color:transparent!important;
 }
 html:root[data-theme] body #toolkit-preferences #toolkit-preferences-form #toolkit-pref-tabs [aria-selected=true]{
   border-inline-start:3px solid #fb0c7f!important; font-weight:700!important;
 }
}
html:root body .toolkit-document-peek[data-inline86] .toolkit-document-peek-scroll {
 color:#171923!important;line-height:1.35;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=writer] {
 padding:12px 15px; font-size:13px;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=writer] > img:first-child {
 display:block;width:48%!important;height:auto!important;margin:0 auto 10px;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=writer] :is(h2,h3) {
 color:#171923!important;margin-block:8px 4px!important; font-size:1.3em;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=data] :is(td,th,caption) {
 padding:2px!important;font-size:10px!important;line-height:1.3!important;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=data] tr:is(:first-child,:nth-child(2),:last-child) {
 background:#e2f6ec;font-weight:600;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=references] ul {
 list-style:none;padding:0 16px;margin:0;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=references] li {
 padding-block:12px;border-bottom:1px solid #ddd6ed;font-size:14px;
}
html:root body .toolkit-document-peek[data-inline86] [data-area=slides] {
 text-align:center;
}
#kt-peek .kt-open90 {max-height:60vh;overflow:hidden;padding:0 16px 12px}
#kt-peek .kt-open90 p {overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin:5px 0}
"""
SCRIPT = """
// Use the same live local and remote records as the document switcher.
window.ktWindowPreview90 = () => {
  const panel = document.createElement('section');
  panel.className='kt-open90';
  const records = toolkitStripDocuments(Ls);
  const limit = Math.max(1,Math.floor(innerHeight * .5 / 28));
  for (const record of records.slice(0,limit)) {
    const row = document.createElement('p');
    row.textContent = (Ls[record.workspace]?.name || record.workspace) + ' · ' +
      (record.title || toolkitHomeName(record,false) || 'Unbenannt') + (record.dirty ? ' •' : '');
    panel.append(row);
  }
  if (!records.length) panel.textContent='Keine Dokumente geöffnet.';
  if (records.length > limit) panel.append('+'+(records.length-limit)+' weitere');
  return panel;
};
"""

def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError('090 UI anchor '+a[:75])
        bundle=bundle.replace(a,b)
    if header.count('</head>')!=1: raise ValueError('090 UI head')
    header=header.replace('</head>','<style>'+STYLE+'</style></head>')
    anchor='function toolkitStripDocuments(apps) {'
    edit(anchor,SCRIPT+anchor)
    edit('''    if (!go && !forceOverview && !details.sourceId && Ls[workspace]?.documents().length)
      toolkitPulseWindow(workspace);''','')
    edit('function toolkitPulseWindow(workspace) {','''function toolkitPulseWindow(workspace) {
  if (document.hidden || !document.hasFocus()) return;''')
    edit('go||window.focus(),Fm(d,t,r),toolkitFlashDocumentWindow(d.workspace)','go||window.focus(),Fm(d,t,r)')
    edit('''      Fm(target, apps, goTo);
      if (!target.nativeWindow) toolkitPulseWindow(target.workspace);''','''      const visible90 = !target.nativeWindow && document.body.dataset.activeWorkspace === target.workspace &&
        !document.body.dataset.overview && va("toolkit-preferences").hidden && target.active;
      Fm(target, apps, goTo);
      if (visible90) toolkitPulseWindow(target.workspace);''')
    edit('''          Fm(existing, apps, goTo);
          if (existing.nativeWindow) return toolkitRemoteFileReused;
          if (document.body.dataset.activeWorkspace === workspace) toolkitPulseWindow(workspace);''','''          const visible90 = existing.active && document.body.dataset.activeWorkspace === workspace &&
            !document.body.dataset.overview && va("toolkit-preferences").hidden;
          Fm(existing, apps, goTo);
          if (existing.nativeWindow) return toolkitRemoteFileReused;
          if (visible90) toolkitPulseWindow(workspace);''')
    return header,bundle
