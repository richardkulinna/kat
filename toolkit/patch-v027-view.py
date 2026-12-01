"""Expose the editor's existing zoom commands consistently under Ansicht."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def insert(source, tag, content, after=False):
    match = re.search(tag, source)
    if match is None:
        raise ValueError(f'Cannot add Ansicht controls at {tag}')
    index = match.end() if after else match.start()
    return source[:index] + content + source[index:]


def panel(id, tab, content):
    return f'<div class="suite-toolbar app-ribbon-actions" id="{id}" role="tabpanel" aria-labelledby="{tab}" hidden>{content}</div>\n    '


def extend_ribbon(header, tab_before, panel_before, name, content):
    tab = f'{name}-tab-ansicht'
    id = f'{name}-view-zoom'
    header = insert(header, rf'<button[^>]+id="{tab_before}"',
        f'<button type="button" id="{tab}" role="tab" aria-selected="false" tabindex="-1" aria-controls="{id}">Ansicht</button>\n    ')
    return insert(header, rf'<div[^>]+id="{panel_before}"', panel(id, tab, content))


def controls(area):
    return f'''<div class="toolkit-view-zoom" data-view-zoom="{area}" role="group" aria-label="Zoom">
      <button type="button" data-view-step="-1" data-ui-icon="minus" aria-label="Verkleinern" title="Verkleinern"></button>
      <output data-view-level aria-label="Aktueller Zoom" aria-live="polite">100 %</output>
      <button type="button" data-view-step="1" data-ui-icon="plus" aria-label="Vergrößern" title="Vergrößern"></button>
      <button type="button" data-view-step="0" data-ui-icon="rotate-ccw">Zoom zurücksetzen</button>
    </div>'''


def apply(header, bundle):
    reset = '<button type="button" data-zoom="0" data-ui-icon="rotate-ccw">Zoom zurücksetzen</button>'
    header = insert(header, r'<button[^>]+data-cmd="fit"[^>]+data-ui-icon="scan-line"', reset + '\n      ')
    header = header.replace('title="An Fenster anpassen (Strg+0)">Einpassen</button>', 'title="Zoom zurücksetzen (Strg+0)">Zoom zurücksetzen</button>', 1)
    header = re.sub(r'(<button id="pdf-tab-view"[^>]*>)Lesen(</button>)', r'\1Ansicht\2', header, count=1)
    header = insert(header, r'<button id="pdf-pages-toggle"', reset.replace('data-zoom="0"', 'data-zoom="0" data-pdf-needs-document disabled') + '\n      ')

    anchors = [
        ('design-tab-references', 'design-references', 'design', 'design'),
        ('motion-tab-references', 'motion-tools-references', 'motion', 'motion'),
        ('refs-ribbon-library', 'refs-ribbon-tools', 'refs', 'references'),
        ('text-tab-view', 'text-tools-view', 'text', 'text'),
    ]
    for tab, old_panel, name, area in anchors:
        header = extend_ribbon(header, tab, old_panel, name, controls(area))
    # The code ribbon has its own existing zoom controls, which remain in the status bar.
    start = header.index('<div class="suite-toolbar app-ribbon-actions" id="text-tools-view"')
    zoom = header.index('<div class="kit-zoom" aria-label="Dokumentzoom">', start)
    end = header.index('</div>', zoom) + len('</div>')
    original_zoom = header[zoom:end].replace('data-zoom="0"', 'data-zoom="0" data-ui-icon="rotate-ccw"', 1)
    header = header[:zoom] + header[end:]
    header = header.replace(controls('text'), original_zoom, 1)
    header = header.replace('      <span class="kit-control-divider" aria-hidden="true"></span>\n      \n    </div>', '\n    </div>', 1)

    for area, before in [('home', 'home-import'), ('invoice', 'invoice-new')]:
        view = f'toolkit-view-{area}'
        markup = f'''<button type="button" data-ui-icon="eye" data-view-trigger="{area}" popovertarget="{view}" aria-controls="{view}" aria-expanded="false">Ansicht</button>
      <div id="{view}" class="toolkit-view-popover" popover>{controls(area)}</div>
      '''
        header = insert(header, rf'<button[^>]+id="{before}"', markup)
    header = header.replace('</style>', (ROOT / 'toolkit-v027-view.css').read_text() + '\n</style>', 1)
    anchor = 'p7e();toolkitStartActionSetup()'
    if bundle.count(anchor) != 1:
        raise ValueError('Missing Toolkit View install point')
    bundle = bundle.replace('var va=t=>document.getElementById(t),yct=', (ROOT / 'toolkit-v027-view.js').read_text() + '\nvar va=t=>document.getElementById(t),yct=', 1)
    return header, bundle.replace(anchor, 'p7e();installToolkitViewZoom();toolkitStartActionSetup()', 1)
