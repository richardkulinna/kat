"""Install the pair picker inside the tab controller and use the normal tab actions."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(key)
        bundle = bundle.replace(key, replacement)

    anchor = '  let pending98;'
    edit(anchor, (root / 'pair108.js').read_text() + anchor)
    groups = '{label:"Tabgruppen",icon:"save",action:tabGroups88},toolkitForceDocumentItem'
    edit(groups, '''!toolkitIsWebsitePreview()&&{label:"Dokumentenpaar …",icon:"link",action:()=>document.dispatchEvent(new CustomEvent("kulinna:pair108",{detail:w.record.documentKey}))},''' + groups)
    anchor = '  column.append(recentButton98);'
    edit(anchor, anchor + '''
  if (!toolkitIsWebsitePreview()) {
    const pairButton108=Po("button","Dokumentenpaar","pair-trigger108");
    pairButton108.type="button";
    pairButton108.setAttribute("aria-haspopup","dialog");
    pairButton108.setAttribute("aria-keyshortcuts","Shift+F8");
    pairButton108.append(Po("kbd","⇧ F8"));
    pairButton108.prepend(kv("link"));
    pairButton108.onclick=()=>{
      panel.hidePopover();
      document.dispatchEvent(new Event("kulinna:pair108"));
    };
    column.append(pairButton108);
  }''')
    style = '<style id="pair108-style">' + (root / 'pair108.css').read_text() + '</style>'
    return header.replace('</head>', style + '</head>', 1), bundle
