"""Install per-workspace typing pairs in Code, Write and native text fields."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Text pair anchor differs: {old[:110]!r}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    styles = (ROOT / 'toolkit-v038-text-pairs.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '\n</style>\n</head>')
    helpers = (ROOT / 'toolkit-v038-text-pairs.js').read_text(encoding='utf-8')
    start = 'const toolkitCodePairs = new Map('
    end = 'function toolkitCodeConvenience(stored)'
    if bundle.count(start) != 1 or bundle.count(end) != 1:
        raise ValueError('Previous Code pair extension anchor differs')
    bundle = bundle[:bundle.index(start)] + helpers + '\n' + bundle[bundle.index(end):]
    bundle = replace(bundle, '''jf.closeBrackets ? [toolkitCodeAutoClosers, toolkitCodeAutoPairInput,
      Vf.high(a2.of([{key: 'Backspace', run: toolkitCodeDeleteAutoPair}]))] : [],''',
                     '''toolkitCodeAutoClosers, toolkitCodeAutoPairInput,
    Vf.high(a2.of([{key: 'Backspace', run: toolkitCodeDeleteAutoPair}])),''')
    bundle = replace(bundle, "        ['closeBrackets', 'Klammern automatisch schließen'],\n", '')
    bundle = replace(bundle, 'function hot(){return[_it.configure',
                     'function hot(){return[toolkitWriterTextPairs(),_it.configure')
    bundle = replace(bundle, 'r.length===1&&(n.preventDefault(),KZ(r))',
                     'r.length===1&&(n.preventDefault(),toolkitDataSeedTextPair(e,r,KZ))')
    return header, bundle
