"""Add a local Documents full-text view and reuse editor opening routes for its results."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f'Full-text search expected one match for {old[:105]!r}')
    return value.replace(old, new, 1)


def apply(header, bundle):
    header = replace(header, 'aria-label="Dokumente durchsuchen" placeholder="Dokumente durchsuchen"',
                     'aria-label="Dokumente durchsuchen" placeholder="Name oder Inhalt suchen" maxlength="160" '
                     'aria-controls="toolkit-fulltext" title="Dokumente durchsuchen · Strg+Umschalt+F"')
    fields = """<div class="toolkit-documents-row-head" aria-hidden="true"><span><span>Name</span><span>Typ</span><span>Status</span></span><span>Pfad</span></div>"""
    for list_id in ('home-active-documents', 'home-archived-documents', 'home-download-list'):
        anchor = f'<ul class="home-document-list" id="{list_id}">'
        header = replace(header, anchor, fields + anchor)
    anchor = '        <div id="home-open-pane"'
    header = replace(header, anchor, """        <section id="toolkit-fulltext" role="region" aria-label="Suchergebnisse" hidden>
          <div class="toolkit-fulltext-filters">
            <select name="project" aria-label="Projekt"><option value="">Alle Projekte</option></select>
            <select name="extension" aria-label="Dateityp"><option value="">Alle Dateitypen</option></select>
          </div>
          <div class="toolkit-fulltext-feedback"><p role="status" aria-live="polite"></p><button type="button" data-fulltext-stop data-ui-icon="x" hidden>Suche stoppen</button></div>
          <div class="toolkit-fulltext-results">
            <section hidden><h3>Dateiname</h3><ol class="home-document-list" data-fulltext-names aria-label="Treffer im Dateinamen"></ol></section>
            <section hidden><h3>Inhalt</h3><ol class="home-document-list" data-fulltext-content aria-label="Treffer im Inhalt"></ol></section>
          </div>
        </section>
""" + anchor)
    styles = (ROOT / 'toolkit-v044-fulltext.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '</style>\n</head>')
    code = '\n'.join((ROOT / ('toolkit-v044-fulltext' + suffix + '.js')).read_text(encoding='utf-8') for suffix in ('-index', ''))
    anchor = 'function ict({go:t,'
    bundle = replace(bundle, anchor, code + '\n' + anchor)
    anchor = 'zip.addEventListener("click",()=>toolkitOpenDocumentsZip(m,zip).catch(error=>z(error.message)));'
    bundle = replace(bundle, anchor, anchor + '''
    toolkitInstallFullText({apps:r,catalog:i,go:n,openArchive:async (record,hit)=>A(record.workspace,await y(record),record,hit)});''')
    bundle = replace(bundle, 'clearSearch:()=>{l.value="";c.value=""}',
                     'clearSearch:()=>{l.value="";c.value="";l.dispatchEvent(new Event("input"))}')
    bundle = replace(bundle, 'function N(q){let _=l.value.trim().toLocaleLowerCase("de");return q.filter(ne=>(!c.value||ne.workspace===c.value)&&[ne.title,toolkitHomeName(ne,false)].some(name=>name?.toLocaleLowerCase("de").includes(_)))}',
                     'function N(q){return q.filter(ne=>!c.value||ne.workspace===c.value)}')
    bundle = replace(bundle, 'm.records(p,l.value)', 'm.records(p,"")')
    bundle = replace(bundle, '  row.append(path);\n  const items = actions.map', '''  row.append(path);
  const descriptions = [main.querySelector(".toolkit-home-file-status"), path].filter(Boolean);
  for (const note of descriptions) note.id ||= "toolkit-document-row-" + $e();
  main.setAttribute("aria-describedby", descriptions.map(note => note.id).join(" "));
  const items = actions.map''')
    bundle = replace(bundle, 'async function A(q,_,ne){let re=r[q];if(q==="external")', 'async function A(q,_,ne,searchHit){let re=r[q];if(q==="external")')
    bundle = replace(bundle, 'if(me){await Fm(me,r,n);return}if(await toolkitSendWorkspaceFile(q,_,{...ne,archiveEntryId:',
                     'if(me){if(searchHit)toolkitFullTextOpenLive(me,searchHit,r,n);else await Fm(me,r,n);return}if(await toolkitSendWorkspaceFile(q,_,{...ne,searchHit,archiveEntryId:')
    bundle = replace(bundle, 'const fileResult=await re.openFile(_,{restoreId:ne.documentId});if(fileResult===toolkitRemoteFileReused)return;', '''const fileResult=await re.openFile(_,{restoreId:ne.documentId});if(fileResult===toolkitRemoteFileReused){
  if(searchHit){const key=await toolkitBrowserFileKey(_);const target=sp(r).find(item=>item.workspace===q&&item.browserFileKey===key);if(target)toolkitFullTextOpenLive(target,searchHit,r,n);}
  return;
}''')
    bundle = replace(bundle, 's.hidden||n(q,{focus:!1})}l.addEventListener("input",H),c.addEventListener',
                     's.hidden||n(q,{focus:!1});if(searchHit&&opened)toolkitFullTextJump(q,opened.id,searchHit)}c.addEventListener')
    bundle = replace(bundle, 'editorTab: details.editorTab, activateSlide: details.activateSlide,',
                     'editorTab: details.editorTab, activateSlide: details.activateSlide, searchHit:details.searchHit,')
    bundle = replace(bundle, 'app.openDocument(documentId, {focus: true});\n    if (launch.handoff)',
                     'app.openDocument(documentId, {focus: true});\n    toolkitFullTextJump(launch.workspace, documentId, record.searchHit);\n    if (launch.handoff)')
    anchor = 'if (tab && workspace.contains(tab) && tab.matches(\'[role="tab"]\')) tab.click();'
    bundle = replace(bundle, anchor, anchor + '\n  if(active)toolkitFullTextJump(launch.workspace,active.id,record.searchHit);')
    return header, bundle
