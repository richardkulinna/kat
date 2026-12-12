"""Keyboard access for the local workspace group and school workflow."""
from pathlib import Path


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected workspace anchor {old[:75]}")
        bundle = bundle.replace(old, new, 1)

    css = Path(__file__).with_name("toolkit-v075-usability.css").read_text(encoding="utf-8")
    edit('    mounted=true;\n    resume();', '''    tools.addEventListener("keydown",event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      const keys=["ArrowLeft","ArrowRight","Home","End"];
      if(!keys.includes(event.key))return;
      const items=Array.from(tools.children).filter(el=>!el.disabled&&el.getClientRects().length);
      const index=items.indexOf(event.target);
      if(index<0)return;
      event.preventDefault();event.stopPropagation();
      const last=items.length-1;
      items[event.key==="Home"?0:event.key==="End"?last:
        (index+(event.key==="ArrowLeft"?last:1))%items.length].focus();
    });
    mounted=true;
    resume();''')
    # Never steal focus after the user has moved into an asynchronously loaded workspace.
    edit('        if (active===state) state.cleanup=cleanup;', '''        if (active===state) {
          state.cleanup=cleanup;
          const target={flow:'select[name="recipe"]',forms:'select',team:'h3'}[area];
          if(target && document.activeElement===exit){
            const entry=container.querySelector(target);
            if(entry && area==="team")entry.tabIndex=-1;
            entry?.focus({preventScroll:true});
          }
        }''')
    edit('      root.inert=false;tell(stored?"Lokal gespeichert":"");', '''      root.inert=false;tell(stored?"Lokal gespeichert":"");
      if(!request?.noteId && document.activeElement?.id==="kt-hub70-close")focusCard();''')
    edit('      if(cmd&&e.key.toLowerCase()==="z")(e.shiftKey?ui.redo:ui.undo).click();', '''      if(cmd&&!e.altKey&&e.key.toLowerCase()==="y")ui.redo.click();
      else if(cmd&&e.key.toLowerCase()==="z")(e.shiftKey?ui.redo:ui.undo).click();''')
    edit('data-b="redo" aria-label="Wiederholen" title="Wiederholen (Strg+Umschalt+Z)"',
         'data-b="redo" aria-label="Wiederholen" aria-keyshortcuts="Control+Y Control+Shift+Z" title="Wiederholen (Strg+Y oder Strg+Umschalt+Z)"')
    edit('  search.oninput=renderList;', '''  search.oninput=renderList;
  search.setAttribute("aria-keyshortcuts","Control+F Meta+F");
  search.title="Notizen durchsuchen (Strg+F) · Eingabe öffnet den ersten Treffer";
  search.onkeydown=e=>{
    if(!e.isComposing && e.key==="Enter" && !e.ctrlKey && !e.metaKey && !e.altKey){
      e.preventDefault();e.stopPropagation();
      list.querySelector("button")?.click();
    }
  };''')
    edit('    if(!(e.ctrlKey||e.metaKey)||e.isComposing||e.target===search)return;', '''    if(!(e.ctrlKey||e.metaKey)||e.isComposing||e.altKey||e.target.closest(".nt-confirm"))return;
    if(e.key.toLowerCase()==="f"&&!e.shiftKey){
      e.preventDefault();e.stopPropagation();search.focus();search.select();return;
    }
    if(e.target===search)return;''')
    # Make a manual save a distinct undo boundary even when the editor stays focused.
    edit('if(k==="s"){persist();buttons()}', 'if(k==="s"){typing="";persist();buttons()}')
    return header.replace("</head>", "<style media=\"screen\">"+css+"</style>\n</head>", 1), bundle
