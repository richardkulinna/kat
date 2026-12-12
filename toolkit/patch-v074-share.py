"""Local project handoff. No files are sent in the background."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    for a,b in [
        ('flow:"Flow",forms:"Forms"};', 'flow:"Flow",forms:"Forms",team:"Team"};'),
        ('["forms","list-checks","Formulare erstellen"]]', '["forms","list-checks","Formulare erstellen"],["team","users","Ein Projekt gemeinsam bearbeiten"]]'),
        ('if (["boards","notes","flow","forms"].includes(new URLSearchParams','if (["boards","notes","flow","forms","team"].includes(new URLSearchParams')
    ]:
        assert bundle.count(a)==1,a
        bundle=bundle.replace(a,b)
    marker='/* KT_HUB70_REGISTER */'
    assert bundle.count(marker)==1
    def source(ext):
        return '\n'.join((root/('toolkit-v074-'+name+'.'+ext)).read_text() for name in ['files','share'])
    return header.replace('</head>','<style>'+source('css')+'</style></head>'),bundle.replace(marker,source('js')+'\n'+marker)
