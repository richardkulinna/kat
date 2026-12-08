"""Frame the Documents workspace and make the Explorer compact in narrow windows."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Expected one Documents layout anchor for {old[:90]!r}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    actions = '<div id="home-documents-explorer-actions" class="toolkit-documents-explorer-actions"></div>'
    header = replace(header, actions, actions + '''
          <button type="button" id="home-explorer-toggle" data-ui-icon="chevron-down" class="toolkit-icon-only"
            aria-label="Explorer einblenden" title="Explorer einblenden"
            aria-controls="home-documents-explorer home-documents-explorer-actions" aria-expanded="false" hidden></button>''')
    style = (ROOT / 'toolkit-v043-documents-layout.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')

    code = (ROOT / 'toolkit-v043-documents-layout.js').read_text(encoding='utf-8')
    anchor = 'function toolkitInstallDocumentsExplorer('
    bundle = replace(bundle, anchor, code + '\n' + anchor)
    anchor = 'const sidebar = document.getElementById("home-documents-explorer");'
    bundle = replace(bundle, anchor, anchor + '\n  toolkitInstallDocumentsLayout(sidebar);')
    return header, bundle
