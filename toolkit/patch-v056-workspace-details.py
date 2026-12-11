"""Refine document navigation and decoration on the active editor surface."""

from pathlib import Path
import re

ROOT = Path(__file__).parent


def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'Workspace details expected one occurrence of {old[:100]!r}')
    return text.replace(old, new, 1)


def apply(header, bundle):
    project_tab = re.search(r'          <button type="button" role="tab" id="home-tab-projects"[^>]+>Projekte</button>\n', header)[0]
    header = replace(header, project_tab, '')
    local_tab = '          <button type="button" role="tab" id="home-tab-library"'
    header = replace(header, local_tab, project_tab + local_tab)
    local_choice = '<label><input type="radio" name="docs" value="library"><span>Lokal</span></label>'
    project_choice = '<label><input type="radio" name="docs" value="projects"><span>Projekte</span></label>'
    header = replace(header, local_choice, project_choice + local_choice)
    label = 'e(i.documents==="library"?"home-tab-library":"home-tab-open").click()'
    bundle = replace(bundle, label, 'e(({library:"home-tab-library",projects:"home-tab-projects"})[i.documents]??"home-tab-open").click()')
    menu = 'toolkitCommentReviewCommand(v,k),'
    bundle = replace(bundle, menu, menu + '''
      !document.documentElement.hasAttribute("data-toolkit-website-preview") && document.getElementById("home-tab-projects") ?
        {label:"Projekte öffnen",icon:"folder-kanban",category:"Documents",terms:"projekt projektbereich ablage",
          run:()=>{
            us("home",{focus:false});
            const tab = document.getElementById("home-tab-projects");
            tab.click();
            tab.focus({preventScroll:true});
          }} : null,''')
    styles = (ROOT / 'toolkit-v056-workspace-details.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '\n</style>\n</head>')
    return header, bundle
