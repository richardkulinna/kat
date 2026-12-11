"""Offer the original, monochrome and glass icon families throughout Toolkit."""

import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).parent
ICON_NAMES = ('code', 'data', 'design', 'documents', 'kulinna-toolkit', 'motion',
              'pdf', 'present', 'rechnungen', 'references', 'write')


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f'App icons expected one match for {old[:120]!r}')
    return value.replace(old, new, 1)


def apply(header, bundle):
    caption = '<span id="toolkit-app-icon-style-label">Stil der App-Symbole</span>'
    choice = '<label><input type="radio" name="appIconStyle" value="{}"><span>{}</span></label>'
    options = ''.join(choice.format(value, text) for value, text in
                      (('original', 'Original (2D)'), ('symbols', 'Symbole'), ('glass', 'Glas')))
    icon_style = ('<div class="toolkit-setting-segments">' + caption +
                  '<div role="group" aria-labelledby="toolkit-app-icon-style-label">' + options + '</div></div>')
    mono = re.search(r'<label class="kit-setting-inline"><input\b[^>]*\bname="monochrome"[^>]*>[^<]+</label>', header)
    if not mono:
        raise ValueError('The previous icon preference could not be located.')
    header = replace(header, mono[0], icon_style)
    header = replace(header, '</head>', '<style>\n' + (ROOT / 'toolkit-v055-app-icons.css').read_text(encoding='utf-8') + '</style>\n</head>')

    assets = {name: {variant: base64.b64encode((ROOT / 'app-icons' / variant / f'{name}.svg').read_bytes()).decode('ascii')
                     for variant in ('glass', 'symbols')} for name in ICON_NAMES}
    script = 'const toolkitIconAssets = ' + json.dumps(assets, separators=(',', ':')) + ';\n'
    script += (ROOT / 'toolkit-v055-app-icons.js').read_text(encoding='utf-8')
    bundle = replace(bundle, 'function BF(t,{standalone:e=!1,monochrome:n=!1}={}){', script + '\nfunction BF(t,{standalone:e=!1,monochrome:n=!1}={}){')
    bundle = replace(bundle, '.replaceAll(\'"\',"&quot;")+\'"/>\').join("")+"</svg>"}',
                     '.replaceAll(\'"\',"&quot;")+\'"/>\').join("")+toolkitIconLayers(t)+"</svg>"}')
    bundle = replace(bundle, 'monochrome:!1,commonsLookup:!1,', 'appIconStyle:null,commonsLookup:!1,')
    bundle = replace(bundle, 'i={...HY,...i};', 'i=toolkitIconPreferences({...HY,...i});')
    bundle = replace(bundle, 'i={...HY,...JSON.parse(localStorage.getItem(zC))}', 'i=toolkitIconPreferences({...HY,...JSON.parse(localStorage.getItem(zC))})')
    bundle = replace(bundle, 'const updated = {...HY,...stored,...changed};', 'const updated = toolkitIconPreferences({...HY,...stored,...changed});')
    bundle = replace(bundle, 'document.body.dataset.logos=i.monochrome?"mono":"color",', 'toolkitApplyAppIconStyle(i.appIconStyle),')
    return header, bundle
