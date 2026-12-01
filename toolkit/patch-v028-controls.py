"""Install common keyboard commands and per-workspace ribbon sizing."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    header = header.replace('</style>', (ROOT / 'toolkit-v028-controls.css').read_text() + '\n</style>', 1)
    files = (ROOT / 'toolkit-v028-controls.js').read_text()
    definitions = 'var va=t=>document.getElementById(t),yct='
    install = 'p7e();installToolkitViewZoom();'
    for anchor in (definitions, install):
        if bundle.count(anchor) != 1:
            raise ValueError(f'Cannot add Toolkit controls at {anchor}')
    bundle = bundle.replace(definitions, files + '\n' + definitions, 1)
    return header, bundle.replace(install, install + 'installToolkitGlobalKeys();installToolkitRibbonSizing();', 1)
