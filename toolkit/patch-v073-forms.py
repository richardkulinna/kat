from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    marker='/* KT_HUB70_REGISTER */'
    if bundle.count(marker)!=1:
        raise ValueError('Missing workspace registry')
    css=(root/'toolkit-v073-forms.css').read_text()
    js=(root/'toolkit-v073-forms.js').read_text()
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle.replace(marker,js+'\n'+marker)
