"""Install common keyboard commands and per-workspace ribbon sizing."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    header = header.replace('</style>', (ROOT / 'toolkit-v028-controls.css').read_text() + '\n</style>', 1)
    header = header.replace('<div class="studio-utilities">', '''<div class="studio-utilities">
      <button type="button" class="toolkit-icon-only" id="toolkit-browser-fullscreen" aria-label="Vollbild" hidden></button>''', 1)
    header = header.replace('<dialog id="command-palette"', '''<dialog id="toolkit-diagnostics" class="toolkit-dialog" aria-labelledby="toolkit-diagnostics-title">
      <h2 id="toolkit-diagnostics-title">Toolkit-Status</h2>
      <pre id="toolkit-diagnostics-summary" style="white-space:pre-wrap;user-select:text;font:inherit"></pre>
      <p id="toolkit-diagnostics-feedback" role="status"></p>
      <div class="dialog-actions">
        <button type="button" id="toolkit-diagnostics-copy" data-ui-icon="copy">Kopieren</button>
        <button type="button" id="toolkit-diagnostics-close" data-ui-icon="x" aria-label="Schließen" title="Schließen" autofocus></button>
      </div>
    </dialog>
    <dialog id="command-palette"''', 1)
    files = '\n'.join((ROOT / file).read_text(encoding="utf-8") for file in (
        'toolkit-v028-controls.js', 'toolkit-v049-workspace.js'))
    definitions = 'var va=t=>document.getElementById(t),yct='
    install = 'p7e();installToolkitViewZoom();'
    for anchor in (definitions, install):
        if bundle.count(anchor) != 1:
            raise ValueError(f'Cannot add Toolkit controls at {anchor}')
    bundle = bundle.replace(definitions, files + '\n' + definitions, 1)
    return header, bundle.replace(install, install + 'installToolkitGlobalKeys();installToolkitRibbonSizing();toolkitInstallBrowserFullscreen();toolkitInstallDiagnosticSummary();', 1)
