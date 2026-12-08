"""Add search and stable keyboard navigation to the open document switcher."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    start = bundle.index('  const trigger = va("toolkit-open-documents");', bundle.index('function installToolkitWindowDocuments('))
    end = bundle.index('\n  update();\n}', start) + len('\n  update();')
    source = (ROOT / 'toolkit-v042-document-switcher.js').read_text(encoding='utf-8')
    bundle = bundle[:start] + '  toolkitInstallDocumentSwitcher(apps, goTo, current);' + bundle[end:]
    anchor = 'function installToolkitWindowDocuments('
    if bundle.count(anchor) != 1:
        raise ValueError('Document switcher installer changed')
    bundle = bundle.replace(anchor, source + '\n' + anchor, 1)
    styles = (ROOT / 'toolkit-v042-document-switcher.css').read_text(encoding='utf-8')
    return header.replace('</head>', '<style>\n' + styles + '</style>\n</head>', 1), bundle
