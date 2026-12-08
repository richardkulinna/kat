"""Add a local Documents full-text view and reuse editor opening routes for its results."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f'Full-text search expected one match for {old[:105]!r}')
    return value.replace(old, new, 1)


def apply(header, bundle):
    header = replace(header, 'aria-label="Dokumente durchsuchen" placeholder="Dokumente durchsuchen"',
                     'aria-label="Dateinamen filtern" placeholder="Dateinamen filtern"')
    anchor = '<select id="home-format" aria-label="Nach App filtern">'
    header = replace(header, anchor, '''<button type="button" id="toolkit-fulltext-open" data-ui-icon="scan-search" aria-label="Volltextsuche" title="Volltextsuche · Strg+Umschalt+F" aria-haspopup="dialog" aria-controls="toolkit-fulltext">Volltext</button>
          ''' + anchor)
    anchor = '  <div id="toolkit-feedback"'
    header = replace(header, anchor, '''  <dialog id="toolkit-fulltext" class="toolkit-dialog" aria-labelledby="toolkit-fulltext-title">
    <header class="toolkit-fulltext-heading">
      <h2 id="toolkit-fulltext-title">Volltextsuche</h2>
      <button type="button" data-fulltext-close data-ui-icon="x" class="toolkit-icon-only" aria-label="Volltextsuche schließen" title="Volltextsuche schließen"></button>
    </header>
    <label class="toolkit-fulltext-query"><span data-ui-icon="search" aria-hidden="true"></span><input type="search" aria-label="Dateinamen und Inhalte durchsuchen" maxlength="160" placeholder="Dateinamen und Inhalte durchsuchen" autocomplete="off" autofocus></label>
    <div class="toolkit-fulltext-filters">
      <select name="project" aria-label="Projekt"><option value="">Alle Projekte</option></select>
      <select name="app" aria-label="App"><option value="">Alle Apps</option></select>
      <select name="extension" aria-label="Dateityp"><option value="">Alle Dateitypen</option></select>
    </div>
    <div class="toolkit-fulltext-feedback"><p role="status" aria-live="polite"></p><button type="button" data-fulltext-stop data-ui-icon="x" hidden>Suche stoppen</button></div>
    <ol aria-label="Suchergebnisse"></ol>
  </dialog>

''' + anchor)
    styles = (ROOT / 'toolkit-v044-fulltext.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '</style>\n</head>')
    code = '\n'.join((ROOT / ('toolkit-v044-fulltext' + suffix + '.js')).read_text(encoding='utf-8') for suffix in ('-index', ''))
    anchor = 'function ict({go:t,'
    bundle = replace(bundle, anchor, code + '\n' + anchor)
    anchor = 'zip.addEventListener("click",()=>toolkitOpenDocumentsZip(m,zip).catch(error=>z(error.message)));'
    bundle = replace(bundle, anchor, anchor + '''
    toolkitInstallFullText({apps:r,catalog:i,go:n,openArchive:async (record,hit)=>A(record.workspace,await y(record),record,hit)});''')
    bundle = replace(bundle, 'async function A(q,_,ne){let re=r[q];if(q==="external")', 'async function A(q,_,ne,searchHit){let re=r[q];if(q==="external")')
    bundle = replace(bundle, 'if(me){await Fm(me,r,n);return}if(await toolkitSendWorkspaceFile(q,_,{...ne,archiveEntryId:',
                     'if(me){if(searchHit)toolkitFullTextOpenLive(me,searchHit,r,n);else await Fm(me,r,n);return}if(await toolkitSendWorkspaceFile(q,_,{...ne,searchHit,archiveEntryId:')
    bundle = replace(bundle, 'const fileResult=await re.openFile(_,{restoreId:ne.documentId});if(fileResult===toolkitRemoteFileReused)return;', '''const fileResult=await re.openFile(_,{restoreId:ne.documentId});if(fileResult===toolkitRemoteFileReused){
  if(searchHit){const key=await toolkitBrowserFileKey(_);const target=sp(r).find(item=>item.workspace===q&&item.browserFileKey===key);if(target)toolkitFullTextOpenLive(target,searchHit,r,n);}
  return;
}''')
    bundle = replace(bundle, 's.hidden||n(q,{focus:!1})}l.addEventListener("input",H)',
                     's.hidden||n(q,{focus:!1});if(searchHit&&opened)toolkitFullTextJump(q,opened.id,searchHit)}l.addEventListener("input",H)')
    bundle = replace(bundle, 'editorTab: details.editorTab, activateSlide: details.activateSlide,',
                     'editorTab: details.editorTab, activateSlide: details.activateSlide, searchHit:details.searchHit,')
    bundle = replace(bundle, 'app.openDocument(documentId, {focus: true});\n    if (launch.handoff)',
                     'app.openDocument(documentId, {focus: true});\n    toolkitFullTextJump(launch.workspace, documentId, record.searchHit);\n    if (launch.handoff)')
    anchor = 'if (tab && workspace.contains(tab) && tab.matches(\'[role="tab"]\')) tab.click();'
    bundle = replace(bundle, anchor, anchor + '\n  if(active)toolkitFullTextJump(launch.workspace,active.id,record.searchHit);')
    return header, bundle
