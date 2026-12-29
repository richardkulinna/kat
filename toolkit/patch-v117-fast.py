"""Limit document scans during workspace switches and repeat layout work."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('''    if(!document.querySelector(".toolkit-home-filename[data-filename]"))return;
    toolkitHomeNameCanvas ??= Po("canvas").getContext("2d");
    const measurements82 = Array.from(document.querySelectorAll(".toolkit-home-filename[data-filename]"), name=>{''',
         '''    const labels117=document.querySelectorAll(".toolkit-home-filename[data-filename]");
    if(!labels117.length)return;
    toolkitHomeNameCanvas ??= Po("canvas").getContext("2d");
    const measurements82 = Array.from(labels117, name=>{''')
    edit('  if (wh?.[_u]?.documents?.().length) lastEditor87 = _u;',
         '''  if ((_u==="writer" && De && !De.placeholder) || (_u==="text" && nt) ||
      wh?.[_u]?.documents?.().length) lastEditor87 = _u;''')
    edit('''    for (const workspace of document.querySelectorAll('[id$="-workspace"]:not([hidden])')) {''',
         '''    const current117=document.getElementById(document.body.dataset.activeWorkspace+"-workspace");
    const active117=current117&&!current117.hidden?[current117]:document.querySelectorAll('[id$="-workspace"]:not([hidden])');
    for (const workspace of active117) {''')
    edit('let i=$k[t];document.title="Kulinna Toolkit \\u2013 "+i.name;', '''let i=$k[t];
      const title117="Kulinna Toolkit \\u2013 "+i.name;
      if(document.title!==title117)document.title=title117;''')
    edit('if (toolkitAccountHasAccess(button.dataset.workspace)) button.removeAttribute("aria-disabled");\n    else button.setAttribute("aria-disabled", "true");',
         '''if (toolkitAccountHasAccess(button.dataset.workspace)) {
      if(button.hasAttribute("aria-disabled"))button.removeAttribute("aria-disabled");
    } else if(button.getAttribute("aria-disabled")!=="true")button.setAttribute("aria-disabled","true");''')
    return header,bundle
