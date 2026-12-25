"""Run the local accessibility check only on an explicit request."""
from pathlib import Path
ROOT = Path(__file__).parent

def apply(header, bundle):
    def edit(anchor, text):
        nonlocal bundle
        if bundle.count(anchor) != 1:
            raise ValueError(f'Access 107 anchor changed: {anchor}')
        bundle = bundle.replace(anchor, text + anchor)
    edit('function pct({apps:t,workspaces:e,go:n,current:r}){', (ROOT / 'access107.js').read_text() + '\n')
    edit('{label:"Toolkit-Status anzeigen",', '''x&&{label:"Bedienung prüfen",icon:"eye",category:k,terms:"barrierefreiheit bedienprüfung kontrast tastatur erreichbar",run:()=>accessCheck107(x,k)},''')
    edit('    heading.parentElement.append(exit);', '''    heading.parentElement.append(toolkitDocumentsControl("Bedienung prüfen","eye",()=>accessCheck107(dialog,labels[area]),true));
''')
    css = (ROOT / 'access107.css').read_text()
    return header.replace('</head>', f'<style id="audit107">{css}</style></head>', 1),bundle
