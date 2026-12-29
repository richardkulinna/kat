"""Keep generic tool chrome independent of the selected workspace."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    # Presence is stable for the lifetime of the app. Avoid rematching every
    # generic shell rule whenever only the active application name changes.
    header=header.replace('body[data-active-workspace]','body[data-workbench118]')
    edit('_u=t,document.body.dataset.activeWorkspace!==t', '''_u=t,
      document.body.hasAttribute("data-workbench118")||document.body.setAttribute("data-workbench118",""),
      document.body.dataset.activeWorkspace!==t''')
    # Never mask live document text or newly selected formatting with display
    # glyphs. Leave the rolling digits for deliberate status changes.
    edit("function switching98() {", """window.switching118=0;
function switching98() {
  const turn118=++window.switching118;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(turn118===window.switching118)window.switching118=0;
  }));""")
    edit("if(reduced.matches||document.documentElement.dataset.motion==='reduce'||document.hidden){clear();return}",
         "if(window.switching118||reduced.matches||document.documentElement.dataset.motion==='reduce'||document.hidden){clear();return}")
    edit("const a=groups(old),b=groups(text);", """if(el.closest('.toolkit-document-peek,[data-peek-user-scroll],.app-ribbon-tabs,.writer-tools,.text-ribbon-tools,.slides-ribbon-panels,[role=tab],.cm-content,.ProseMirror'))return;
    if(!el.closest('[data-fall109]')&&(text.length>64||old.replace(/[0-9]+/g,'#')!==text.replace(/[0-9]+/g,'#')))return;
    const a=groups(old),b=groups(text);""")
    return header,bundle

def chrome118(tail):
    # The only consumers of this variable are within Code or the active
    # editor. Changing it at body level recalculated all ten open documents.
    target=':root[data-theme] body:is([data-active-workspace="text"], [data-overview="text"]),\n      :root[data-theme] #text-workspace'
    if tail.count(target)!=1: raise ValueError('Code glass selector')
    return tail.replace(target,':root[data-theme] #text-workspace').replace('body[data-active-workspace]','body[data-workbench118]')
