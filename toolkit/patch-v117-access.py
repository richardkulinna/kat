"""Accessible shortcuts, announcements and reflow at the shared dialog roots."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    css=(root/"access117.css").read_text(encoding="utf-8")
    runtime=(root/"access117.js").read_text(encoding="utf-8")
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError(f"117 expected one anchor: {key}")
        bundle=bundle.replace(key,replacement,1)
    hook='function show89(list,keep=false){'
    edit(hook,runtime+'\n'+hook+'\n  announce117(list.length);')
    key='A.id="command-option-"+y,'
    edit(key,key+'A.setAttribute("aria-posinset",String(y+1)),A.setAttribute("aria-setsize",String(u.length)),')
    if header.count('</head>')!=1: raise ValueError('117 header')
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle
