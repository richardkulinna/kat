"""Linked excerpts and ordered batches, reusing the hub's persistence and Flow permissions."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "links-114.css").read_text(encoding="utf-8")
    sections = (root / "links-114.js").read_text(encoding="utf-8").split("// @section114")
    common, notes, boards, flow = sections

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"{bundle.count(key)} matches: {key}")
        bundle = bundle.replace(key, replacement)

    anchor = 'toolkitHub70.register("notes", (container, requested) => {'
    edit(anchor, common + '\n' + anchor)
    edit('<div class="nt-metrics"></div>', '''<div class="nt-transfer114"><div class="nt-metrics"></div>
        <button type="button" data-nt="paragraph114" title="Eine verknüpfte Karte pro markiertem Absatz">Absätze an Boards</button></div>''')
    edit('  action("board").onclick=()=>transfer();', notes + '\n  action("board").onclick=()=>transfer();')
    edit('current=byId(requested||toolkitHub70.lastNote)', '''const wanted114=requested?.docId||requested;
  current=byId(wanted114||toolkitHub70.lastNote)''')
    edit('requested&&!byId(requested)?"Die verknüpfte Notiz', 'requested&&!byId(wanted114)?"Die verknüpfte Notiz')
    edit('  body.focus();\n  let forced=false;', '  body.focus();\n  jump114();\n  let forced=false;')
    edit('<button data-b="edit">Bearbeiten</button>', '''<button data-b="edit">Bearbeiten</button>
        <button type="button" data-b="batch114" aria-haspopup="dialog" data-toolkit-no-icon title="Karten für Flow auswählen"><span>Flow</span></button>''')
    edit('    function descendants105(id){', boards + '\n    function descendants105(id){')
    edit('      board=book.boards.find(b=>b.id===id)||book.boards[0];', '      marked114.clear();\n      board=book.boards.find(b=>b.id===id)||book.boards[0];')
    edit('      controls();fields();paint();', '      ranks114();controls();fields();paint();')
    edit('body.textContent=c.body.slice(0,340);', """body.textContent=c.body.slice(0,340);
        if(c.note114&&c.title===c.body){
          node.dataset.short114="true";body.textContent="";
        }""")
    edit('node.dataset.card=c.id;', 'node.dataset.card=c.id;stamp114(node);')
    edit('        choose(node.dataset.card);\n        gesture=', '''        choose(node.dataset.card);
        if(e.ctrlKey||e.metaKey){e.preventDefault();toggle114(node);return}
        gesture=''')
    edit('      if(node)choose(node.dataset.card);', '''      if(node)choose(node.dataset.card);
      if(node&&(e.ctrlKey||e.metaKey)&&e.key===" "){
        e.stopPropagation();e.preventDefault();if(!e.repeat)toggle114(node);return;
      }''')
    edit('if(board.id===request.board94&&card(request.id)){choose(request.id);focusCard();edit()}', '''if(board.id===request.board94&&request.selection114){
          marked114=new Set(request.selection114.map(row=>row.id));
          picked=board.cards.find(c=>marked114.has(c.id))?.id||board.cards[0]?.id;
          render();focusCard();
          if(order114.size<marked114.size)tell("Nicht alle Karten sind noch verfügbar.");
        }else if(board.id===request.board94&&card(request.id)){choose(request.id);focusCard();edit()}''')
    edit('      }else if(request?.copy94)add("",request);', '''      }else if(request?.noteId&&request.paragraphs114?.length)import114(request);
      else if(request?.copy94)add("",request);''')
    edit('if(notes105()?.some(n=>n.id===c.note))toolkitHub70.open("notes",c.note);',
         'if(notes105()?.some(n=>n.id===c.note))toolkitHub70.open("notes",c.note114?.docId===c.note?c.note114:c.note);')
    edit('const task=!!linked&&!!c.task;', '''if(linked&&c.note114?.docId===n.id){
          const at=locateNote114(n.text,c.note114);
          if(at<0){
            ui.hint105.textContent="Der markierte Absatz ist nicht mehr eindeutig zu finden. Öffne Notes und verknüpfe die neue Auswahl.";
            return;
          }
          values.title=c.note114.text.slice(0,120);values.body=c.note114.text;
        }
        const task=!!linked&&!!c.task;''')
    edit('if(!linked){c.note=n.id;delete c.detachedNote94;', 'if(!linked){c.note=n.id;delete c.note114;delete c.detachedNote94;')
    edit('c.copied94?"Kopie aus Notes · unabhängig von der Notiz":c.task?', 'c.copied94?"Kopie aus Notes · unabhängig von der Notiz":c.note114?"Absatz aus Notes":c.task?')
    edit('missing||c.copied94||c.excerpt105&&linked||c.task&&linked', 'missing||c.copied94||c.excerpt105&&linked||c.task&&linked||c.note114&&linked')
    edit('    origin94.textContent=source?.board94?', '''    origin94.textContent=source?.selection114?
      (source.selection114.length===1?"1 Karte":source.selection114.length+" Karten in Board-Reihenfolge")+" · Eine Eingabe. Änderungen bleiben in Flow.":source?.board94?''')
    edit('  const links94=[];', '  const links94=[];\n'+flow)
    edit('if(active94?.board94===b.id&&active94.id===c.id)', 'if(!active94?.selection114&&active94?.board94===b.id&&active94.id===c.id)')
    edit('links94.findIndex(x=>x.board94===active94?.board94&&x.id===active94?.id)', 'links94.findIndex(x=>!!x.selection114===!!active94?.selection114&&x.board94===active94?.board94&&x.id===active94?.id)')
    return header.replace('</head>', '<style>'+css+'</style></head>', 1),bundle
