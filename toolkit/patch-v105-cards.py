"""Linked cards keep their own text. Only an explicit field selection changes it."""
import json
from pathlib import Path

root = Path(__file__).parent
icons = json.loads((root / "handstrich/catalog.json").read_text())


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"{bundle.count(key)} matches: {key}")
        bundle = bundle.replace(key, replacement)

    def icon(key):
        return icons[key].replace('<svg ', f'<svg class="handstrich action104" data-handstrich="{key}" aria-hidden="true" focusable="false" ')

    edit('<button data-b="note"', f'''<small data-b="origin105" hidden></small>
          <button data-b="compare105" aria-expanded="false" data-toolkit-no-icon>{icon('split')} <span>Quelle vergleichen</span></button>
          <div class="compare105" data-b="changes105" hidden>
            <p data-b="hint105" role="status"></p>
            <label hidden>Andere Notiz auswählen<select data-b="picker105"></select></label>
            <div data-b="diff105"></div>
            <button data-b="apply105" data-toolkit-no-icon>{icon('check')} <span>Auswahl übernehmen</span></button>
          </div>
          <button data-b="note"''')
    edit('ui.note.onclick=()=>toolkitHub70.open("notes",current().note);', (root/'cards105.js').read_text())
    edit('ui.open.hidden=!c.doc;ui.note.hidden=!c.note;', 'ui.open.hidden=!c.doc;source105(c);')
    edit('c.copied94&&"Kopie"', 'c.copied94&&"Kopie aus Notes"')
    edit('if(field==="doc"){c.docTitle=', '''if(field==="body"||field==="title")closeCompare105();
        if(field==="doc"){c.docTitle=''')
    edit('if(e.key==="Escape"&&(drawing||!ui.editor.hidden)){','''if(e.key==="Escape"&&!ui.editor.hidden&&!ui.changes105.hidden){
        e.preventDefault();e.stopPropagation();closeCompare105();ui.compare105.focus();return;
      }
      if(e.key==="Escape"&&(drawing||!ui.editor.hidden)){''')
    edit('noteId:copy94?"":current.id,title:label(current),text,tasks,completed',
         'noteId:copy94?"":current.id,title:label(current),text,tasks,completed,excerpt105:!tasks&&!!selection.trim()')
    edit('copied94:!!note?.copy94,doc:"",','copied94:!!note?.copy94,excerpt105:!!note?.noteId&&!!note?.excerpt105,doc:"",')
    edit('<p hidden class="origin94"></p>', f'''<p hidden class="origin94"></p>
      <div hidden class="source105">
        <p role="status"></p>
        <label>Karte im Board<textarea name="remote105" rows="3" readonly></textarea></label>
        <button data-flow="use105" data-toolkit-no-icon>{icon('refresh')} Karte übernehmen</button>
        <button data-flow="copy105" data-toolkit-no-icon>{icon('copy')} Eingabe als Kopie behalten</button>
      </div>''')
    edit('<h3>Freigabe für diesen Lauf</h3>', '''<h3>Freigabe für diesen Lauf</h3>
      <p class="affected105" aria-live="polite"></p>''')
    edit('<div class="flow-empty">', '''<div class="previous105" hidden>
        <strong>Letztes erfolgreiches Ergebnis</strong>
        <p>Bleibt bis zur nächsten erfolgreichen Vorschau erhalten.</p>
        <label>Vorherige Datei<select name="oldFile105"></select></label>
        <label>Vorherige Ausgabe<textarea name="oldOutput105" readonly rows="9"></textarea></label>
      </div>
      <div class="flow-empty">''')
    edit('  function reset(){\n    version++;results=[];', (root/'cards105-flow.js').read_text()+'''
  function reset(){
    keepOutput105();
    queueMicrotask(describe105);
    version++;results=[];''')
    edit('get(".flow-result").hidden=true;get(".flow-empty").hidden=false;', 'get(".flow-result").hidden=true;get(".flow-empty").hidden=!!last105.length;')
    edit('const pasted=field("source").value==="paste";','''if(active94?.board94){
        const source=active94;
        const boards=await toolkitHub70.flowCards94();
        if(ticket!==version)return;
        if(!checkCard105(source,boards))fail("Die verknüpfte Karte hat sich geändert. Prüfe die Eingabe vor dem Start.");
      }
      const pasted=field("source").value==="paste";''')
    edit('      results=next;', '''      forgetOutput105();
      results=next;''')
    edit('active94=source;\n    field("source")', 'get(".source105").hidden=true;active94=source;\n    field("source")')
    edit('active94=null;action("back94")','get(".source105").hidden=true;active94=null;action("back94")')
    edit('return ()=>{version++;results=[];panel.remove()};', 'return ()=>{version++;last105=[];results=[];panel.remove()};')
    css=(root/'cards105.css').read_text()
    return header.replace('</head>', '<style id="cards105">'+css+'</style></head>'),bundle
