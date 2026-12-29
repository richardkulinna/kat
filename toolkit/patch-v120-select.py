"""Compare the active archive folder with the actual Documents destination."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError(f'120 archive hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    edit('return Object.freeze({open:inspect,plan,copy});',(root/'compare120.js').read_text()+
         '\n    return Object.freeze({open:inspect,plan,copy,compare120,apply120});')
    edit('Schreibgeschützte Ansicht. Kopien landen in Documents auf der obersten Ebene. Bestehende Dateien und Einstellungen bleiben erhalten.',
         'Lege ganze Ordner als Kopie auf der obersten Ebene ab oder vergleiche einzelne Dateien mit dem geöffneten Ordner.')
    edit('''<p data-folder-info></p>''','''<div><p data-folder-info></p>
        <button data-compare120>Mit aktuellem Ordner vergleichen</button></div>''')
    edit('''<section data-review hidden>
      <strong data-summary>''','''<section data-compareview120 hidden>
      <h3 data-target120></h3>
      <p data-source120></p>
      <div data-differences120></div>
      <p data-plan120></p>
    </section>
    <section data-review hidden>
      <strong data-summary>''')
    edit('''<button data-copy hidden>Als Kopie wiederherstellen</button>''','''<button data-back120 hidden>Zur Ordnerauswahl</button>
      <button data-apply120 hidden>Auswahl übernehmen</button>
      <button data-copy hidden>Als Kopie wiederherstellen</button>''')
    edit('  function planSelection(){',(root/'select120.js').read_text()+'\n  function planSelection(){')
    edit('''if(kind==="copy")review();''','''if(kind==="copy"&&!comparing120)review();''')
    edit('''if(completed)control("done").focus();''','''if(completed)control("done").focus();
      else if(comparing120)control("back120").focus({preventScroll:true});''')
    edit('''if(active||completed||!input)return;''','''if(active||completed||comparing120||!input)return;''')
    edit('''current=id;row.button.setAttribute("aria-current","true");''','''current=id;row.button.setAttribute("aria-current","true");
    control("compare120").disabled=!(grouped.get(id)?.length);''')
    return header.replace('</head>','<style>'+(root/'select120.css').read_text()+'</style></head>',1),bundle
