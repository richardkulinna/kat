"""Give Toolkit preferences named sections and persist the clipboard toolbar preference."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    start = header.index('<form id="toolkit-preferences-form">')
    end = header.index('</form>', start)
    form = header[start:end]
    first_field = form.index('<fieldset>')
    action_start = form.index('<div class="dialog-actions">')
    fields = re.findall(r'(<fieldset[^>]*>\s*<legend>([^<]+)</legend>[\s\S]*?</fieldset>)', form)
    by_legend = {legend: markup for markup, legend in fields}
    standards = re.search(r'<button[^>]+id="toolkit-preferences-standards".*?</button>', form)[0]
    shortcuts = re.search(r'<button[^>]+data-open-shortcuts.*?</button>', form)[0]
    tour = re.search(r'<button[^>]+id="toolkit-preferences-tour".*?</button>', form)[0]
    edit = '''<fieldset><legend>Zwischenablage</legend>
      <label class="kit-setting-inline"><input name="clipboardButtons" type="checkbox"> Zwischenablage-Schaltflächen in den Editoren anzeigen</label>
      <div class="kit-setting-links">''' + shortcuts + '</div></fieldset>'
    sections = [
        ('surface', 'Oberfläche', by_legend['Oberfläche'] + by_legend['App-Leiste']),
        ('edit', 'Bearbeiten', edit),
        ('files', 'Dokumente', by_legend['Dokumente'] + '<div class="kit-setting-links">' + tour + '</div>'),
        ('standards', 'Standards', by_legend['Bildquellen'] + '<div class="kit-setting-links">' + standards + '</div>'),
        ('account', 'Konto und Updates', by_legend['Konto'] + by_legend['Softwareupdates']),
    ]
    buttons = []
    panels = []
    for index, (key, label, content) in enumerate(sections):
        tab = f'toolkit-pref-tab-{key}'
        panel = f'toolkit-pref-panel-{key}'
        current = 'false' if index else 'true'
        tab_stop = ' tabindex="-1"' if index else ''
        hidden = ' hidden' if index else ''
        buttons.append(f'<button type="button" id="{tab}" role="tab" aria-controls="{panel}" aria-selected="{current}"{tab_stop} data-toolkit-no-icon>{label}</button>')
        panels.append(f'<section id="{panel}" role="tabpanel" aria-labelledby="{tab}"{hidden}>{content}</section>')
    navigation = '<div id="toolkit-pref-tabs" class="suite-tabs" role="tablist" aria-label="Einstellungsbereiche">' + ''.join(buttons) + '</div>'
    form = form[:first_field] + navigation + ''.join(panels) + form[action_start:]
    header = header[:start] + form + header[end:]
    header = header.replace('</style>', (ROOT / 'toolkit-v027-settings.css').read_text() + '\n</style>', 1)
    bundle = bundle.replace('monochrome:!1,commonsLookup:!1};function wct', 'monochrome:!1,commonsLookup:!1,clipboardButtons:false};function wct', 1)
    bundle = bundle.replace('gct(),hOe();let r=e("toolkit-preferences-form")', 'gct(),hOe(),yd(e("toolkit-pref-tabs"));let r=e("toolkit-preferences-form")', 1)
    bundle = bundle.replace('document.body.dataset.commonsLookup=i.commonsLookup===!0?', 'document.body.dataset.clipboardButtons=i.clipboardButtons===true?"show":"hide",document.body.dataset.commonsLookup=i.commonsLookup===!0?', 1)
    return header, bundle
