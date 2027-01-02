"""Insert editable text graphics and vector strokes as normal document pictures."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    target='<div class="writer-group writer-insert-media"'
    assert header.count(target)==1
    header=header.replace(target,'''<button type="button" id="writer-ink131" data-ui-icon="pencil">Zeichnen</button>
      <button type="button" id="writer-text131" data-ui-icon="type" aria-haspopup="dialog">Textfeld</button>
      '''+target)
    header=header.replace('</head>','<style data-kt-base>'+ (root/'drawing131.css').read_text()+'</style></head>',1)
    target='function xl({initial:t,defaultCategory:e="generated"'
    assert bundle.count(target)==1
    bundle=bundle.replace(target,(root/'drawing131.js').read_text()+'\n'+target)
    target='f.showModal(),W0(d)})}var dfe'
    assert bundle.count(target)==1
    bundle=bundle.replace(target,'''n||mediaDraw131(g,asset=>{if(f.open){et=r?[asset]:asset;f.close()}}),f.showModal(),W0(d)})}var dfe''')
    return header,bundle
