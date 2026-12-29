"""One name per result, keyboard hints in the input description, and a way out of empty filters."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'127 search anchor: {key}')
        bundle=bundle.replace(key,replacement,1)
    edit('o.setAttribute("aria-describedby",help117.id);','a.setAttribute("aria-describedby",help117.id);')
    start=bundle.index('    const text=document.createElement("span");',bundle.index("const hint117="))
    end=bundle.index("hint117.append(text);",start)+len("hint117.append(text);")
    edit(bundle[start:end],(root/"search127.js").read_text(encoding="utf-8"))
    edit('A.id="command-option-"+y,','''A.id="command-option-"+y,
      A.setAttribute("aria-label",x.label),''')
    edit('return j.textContent=x.category,A.innerHTML=', '''j.id=A.id+"-scope";
      if(x.category)A.setAttribute("aria-describedby",j.id);
      if(y<9)A.dataset.jump127=String(y+1);
      return j.textContent=x.category,A.innerHTML=''')
    edit('announce117(list.length);','''announce117(list.length);
      o.toggleAttribute("data-empty127",!list.length);''')
    edit('k&&y.scrollIntoView({block:"nearest"})','k&&y.scrollIntoView({block:"nearest",behavior:"instant"})')
    edit('panel.setAttribute("aria-labelledby","access107-heading");',
         '''panel.setAttribute("aria-labelledby","access107-heading");
  panel.setAttribute("aria-describedby","scope127");''')
    edit('id="access107-heading">Bedienung prüfen</h2></header><p class="scope">',
         'id="access107-heading">Bedienung prüfen</h2></header><p id="scope127" class="scope">')
    # Orca concatenates adjacent static dialog labels without inserting spaces.
    header=header.replace('Befehl, Dokument oder Arbeitsbereich suchen</span>', 'Befehl, Dokument oder Arbeitsbereich suchen.</span>')
    edit('Bedienung prüfen</h2></header><p id="scope127"', 'Bedienung prüfen<span class="sr117">.</span></h2></header><p id="scope127"')
    edit('  scan();\n  document.body.append(panel);\n  panel.showModal();',
         '  status.setAttribute("aria-live","off");\n  scan();\n  document.body.append(panel);\n  panel.showModal();')
    edit('"Erneut prüfen","refresh-cw",scan);', '"Erneut prüfen","refresh-cw",()=>{status.setAttribute("aria-live","polite");scan()});')
    if header.count('</head>')!=1: raise ValueError("127 missing head")
    return header.replace('</head>','<style>'+(root/'search127.css').read_text(encoding="utf-8")+'</style></head>'),bundle
