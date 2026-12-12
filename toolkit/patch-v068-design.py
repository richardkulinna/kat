"""Integrate the design inspector with native layer history and SVG rendering."""
from pathlib import Path

ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Unexpected Design anchor: {old[:80]}')
        bundle = bundle.replace(old, new)

    css = (ROOT / 'toolkit-v068-design.css').read_text(encoding='utf-8')
    js = (ROOT / 'toolkit-v068-design.js').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + css + '\n</style></head>')
    marker = '<button type="button" data-design-add="rectangle"'
    if header.count(marker) != 1:
        raise ValueError('Missing design insertion ribbon')
    header = header.replace(marker,
        '<button type="button" id="design-brand" aria-haspopup="dialog" data-ui-icon="palette">Marke &amp; Layout</button>' + marker)
    patch('function Qm(t){', js + '\nfunction Qm(t){')
    patch('...n&&{htmlItem:n},...e&&{nodes:e,closed:e.length>=3', '...ktDesignAttributes(t),...n&&{htmlItem:n},...e&&{nodes:e,closed:e.length>=3')
    patch('n.append(j3t(t)),n}function HT', 'n.append(ktDesignAppearance(t,j3t(t))),n}function HT')
    patch('"font-weight":t.bold?800:400,', '"font-weight":t.brandWeight||(t.bold?800:400),')
    patch('let a={...i,[n]:o[n]};ec(a)', 'let a={...i,[n]:o[n]};ec(ktDesignResize(i,a))')
    patch('let i=Qm({...r,...e});if(!i)return;let o=n.document.layers.map',
          'let i=Qm({...r,...e,...Object.hasOwn(e,"bold")&&{brandWeight:undefined},...Object.hasOwn(e,"fill")&&{mesh:undefined}});if(!i)return;let o=n.document.layers.map')
    return header, bundle
