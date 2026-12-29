"""Keyboard ordering in Boards and a local input comparison for Flow."""
from pathlib import Path


def apply(header,bundle):
    def edit(anchor,replacement):
        nonlocal bundle
        if bundle.count(anchor)!=1:
            raise ValueError(f'114 order hook not unique: {anchor}')
        bundle=bundle.replace(anchor,replacement,1)

    def source(name):
        return Path(__file__).with_name(name).read_text(encoding="utf-8")

    key='const cmd=e.ctrlKey||e.metaKey;\n      if(cmd&&!e.altKey&&e.key.toLowerCase()==="y")ui.redo.click();'
    edit(key,'''if(node&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&["ArrowUp","ArrowDown"].includes(e.key)){
        e.preventDefault();e.stopPropagation();
        if(!gesture)reorder114(e.key==="ArrowUp"?-1:1);
        return;
      }
      '''+key)
    key='node.dataset.color=c.color;'
    edit(key,key+'''
        node.setAttribute("aria-keyshortcuts","Alt+ArrowUp Alt+ArrowDown");
        node.title="Reihenfolge ändern · Alt + ↑ oder ↓";''')
    key='function descendants105(id){'
    edit(key,source("boards-order114.js")+key)
    key='Doppelklick zum Bearbeiten · Pfeiltasten zum Verschieben · N für neue Karte";'
    edit(key,'''Doppelklick zum Bearbeiten · Pfeiltasten zum Verschieben · N für neue Karte";
      if(!drawing)ui.tip.textContent+=" · Alt + ↑/↓ zum Sortieren";''')
    key='toolkitHub70.register("flow",(container,source94)=>{'
    edit(key,'let linkedInput114=null;\n'+key)
    key='function describe105(){'
    edit(key,source("flow-input114.js")+key+'\n    if(panel.isConnected)describe114();')
    key='function checkCard105(source,boards){'
    edit(key,key+'\n    if(source.selection114?.length)return checkSelection114(source,boards);')
    key='forgetOutput105();\n      results=next;'
    edit(key,'''rememberInput114();
      '''+key)
    key='<p class="affected105" aria-live="polite"></p>'
    edit(key,key+'\n      <div class="changes114" role="status" hidden></div>')
    key='<div hidden class="source105">'
    edit(key,key+'\n        <div class="remote114" hidden></div>')
    # Switching back to a single input must not retain an earlier multi-card prompt.
    key='get(".source105").hidden=true;active94=source;'
    edit(key,'get(".remote114").hidden=true;\n    '+key)
    key='action("use105").onclick=()=>{\n      if(active94!==source||!card)return;'
    edit(key,'''get(".remote114").hidden=true;
    '''+key)
    edit('dialog.addEventListener("cancel",event=>{event.preventDefault();close();});',
         'dialog.addEventListener("cancel",event=>{if(event.target!==dialog)return;event.preventDefault();close();});')
    css=source("flow-input114.css")
    if '</head>' not in header:raise ValueError('114 header')
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle
