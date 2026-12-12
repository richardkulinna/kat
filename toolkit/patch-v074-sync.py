"""Install local device cryptography before the collaboration workspace."""
from pathlib import Path


def apply(header, bundle):
    marker = '/* KT_HUB70_REGISTER */'
    if bundle.count(marker) != 1:
        raise ValueError('Missing Hub 0.70 registration anchor')
    js = Path(__file__).with_name('toolkit-v074-sync.js').read_text(encoding='utf-8')
    return header, bundle.replace(marker, js + '\n' + marker, 1)
