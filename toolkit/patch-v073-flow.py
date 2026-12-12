"""Insert the declarative Flow runner in the shared local workspace."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    marker='/* KT_HUB70_REGISTER */'
    if bundle.count(marker)!=1 or header.count('</head>')!=1:
        raise ValueError('Flow requires the Hub registration anchor')
    css=(root/'toolkit-v073-flow.css').read_text(encoding='utf-8')
    js=(root/'toolkit-v073-flow.js').read_text(encoding='utf-8')
    return header.replace('</head>','<style>'+css+'</style></head>'),bundle.replace(marker,js+'\n'+marker)
