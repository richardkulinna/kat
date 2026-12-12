from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    marker='/* KT_HUB70_REGISTER */'
    if bundle.count(marker)!=1 or header.count('</head>')!=1:
        raise ValueError('Notes requires the 0.70 Hub')
    css=(root/'toolkit-v070-notes.css').read_text()
    js=(root/'toolkit-v070-notes.js').read_text()
    return header.replace('</head>','<style>'+css+'</style></head>'),bundle.replace(marker,js+'\n'+marker)
