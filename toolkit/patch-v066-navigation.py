"""Use the current app order in menus whose listeners close over the old order."""

def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"App navigation anchor changed: {old}")
        bundle = bundle.replace(old, new, 1)

    edit('if (!r[area]) continue;\n      const card=Po("button","","home-create-card");',
         'if (!r[area] && area !== "references") continue;\n      const card=Po("button","","home-create-card");')
    edit('label.append(Po("strong",workspace.newLabel),Po("small",workspace.name));',
         'label.append(Po("strong",workspace.newLabel ?? "Quelle"),Po("small",workspace.name));')
    edit('M(!1),o(q.dataset.homeCreate)', 'M(!1),q.dataset.homeCreate==="references" ? (t("references"),va("refs-new").click()) : o(q.dataset.homeCreate)')
    edit('function M(q){T?.(),q&&(T=m2(j,S,', '''function M(q){
      if (q) O = [...j.querySelectorAll("[data-home-create]")];
      T?.(),q&&(T=m2(j,S,''')
    edit('...Object.entries(e).filter(([y])=>!toolkitIsolationArea()',
         '''...(document.querySelector(".workspace-switch").toolkitMenuLayout?.() ?? Object.keys(e))
        .filter(id => Object.hasOwn(e,id)).map(id => [id,e[id]]).filter(([y])=>!toolkitIsolationArea()''')
    return header, bundle
