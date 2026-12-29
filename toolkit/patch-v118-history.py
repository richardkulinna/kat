"""Recall recent editor locations using existing selections and document identities."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def insert(key,value):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'118 location hook changed {key}')
        bundle=bundle.replace(key,value,1)
    hook='const toolkitTourKey = "kulinna-tour-v1";'
    insert(hook,(root/'history118.js').read_text()+'\n'+hook)
    hook='onTransaction:()=>{a===De&&sye()}'
    insert(hook,'onTransaction:({transaction})=>{trackWriter118(a,transaction);a===De&&sye()}')
    hook='function VZt(t){toolkitCodeHandleUpdate(t)}'
    insert(hook,'function VZt(t){trackCode118(t);toolkitCodeHandleUpdate(t)}')
    hook='{label:"Zwischenablage · Verlauf und Favoriten", category:"Toolkit"'
    insert(hook,'''window===top && !toolkitIsWebsitePreview() && {label:"Letzte Bearbeitungsstellen",category:"Toolkit",icon:"history",
      terms:"zurück rücksprung verlauf auswahl cursor position zoom zuletzt",run:places118},
    '''+hook)
    hook='{label:"Tabgruppen",icon:"save",action:tabGroups88},toolkitForceDocumentItem'
    insert(hook,'''!toolkitIsWebsitePreview()&&{label:"Letzte Bearbeitungsstellen",icon:"history",action:places118},'''+hook)
    css=(root/'history118.css').read_text()
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle
