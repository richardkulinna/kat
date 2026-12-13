"""Apply the three dark Toolkit themes and their matching app icons."""

import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).parent
ICON_NAMES = ('boards', 'notes', 'flow', 'code', 'data', 'design', 'documents', 'kulinna-toolkit', 'motion',
              'pdf', 'present', 'rechnungen', 'references', 'write')


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f'App icons expected one match for {old[:120]!r}')
    return value.replace(old, new, 1)


def apply(header, bundle):
    mono = re.search(r'<label class="kit-setting-inline"><input\b[^>]*\bname="monochrome"[^>]*>[^<]+</label>', header)
    if not mono:
        raise ValueError('The previous icon preference could not be located.')
    header = replace(header, mono[0], '')
    theme = re.search(r'<div class="toolkit-setting-segments">\s*<span id="toolkit-setting-label-theme">.*?</div>\s*</div>',
                      header, re.DOTALL)
    if not theme:
        raise ValueError('The previous color-scheme selector could not be located.')
    header = replace(header, theme[0], '''<div class="toolkit-setting-segments toolkit-theme-setting">
        <span id="toolkit-setting-label-theme">Theme</span>
        <div role="group" aria-labelledby="toolkit-setting-label-theme">
          <label><input type="radio" name="appIconStyle" value="original"><span>2D</span></label>
          <label><input type="radio" name="appIconStyle" value="glass" aria-describedby="toolkit-theme-glass-help"><span>3D</span></label>
          <label><input type="radio" name="appIconStyle" value="symbols"><span>Minimalistisch</span></label>
        </div>
      </div>
      <p class="toolkit-interface-help toolkit-theme-help" id="toolkit-theme-glass-help">3D kann ältere oder leistungsschwächere Geräte stärker beanspruchen.</p>''')
    header = replace(header, '<meta name="color-scheme" content="dark light">', '<meta name="color-scheme" content="dark">')
    header = replace(header, '''const theme = JSON.parse(localStorage.getItem('kulinna-toolkit-preferences-v1'))?.theme;
        if (theme === 'light' || theme === 'system' && !matchMedia('(prefers-color-scheme: dark)').matches) shell.dataset.theme = 'light';''',
                     '''const settings = JSON.parse(localStorage.getItem('kulinna-toolkit-preferences-v1'));
        const style = settings?.appIconStyle;
        shell.dataset.toolkitTheme = ['original', 'glass', 'symbols'].includes(style) ? style : settings?.monochrome === true ? 'symbols' : settings?.monochrome === false ? 'original' : 'glass';''')
    header = replace(header, '</head>', '<style>\n' + (ROOT / 'toolkit-v055-app-icons.css').read_text(encoding='utf-8') + '</style>\n</head>')

    assets = {name: {variant: base64.b64encode((ROOT / 'app-icons' / variant / f'{name}.svg').read_bytes()).decode('ascii')
                     for variant in ('glass', 'symbols', 'original')} for name in ICON_NAMES}
    script = 'const toolkitIconAssets = ' + json.dumps(assets, separators=(',', ':')) + ';\n'
    script += (ROOT / 'toolkit-v055-app-icons.js').read_text(encoding='utf-8')
    bundle = replace(bundle, 'function BF(t,{standalone:e=!1,monochrome:n=!1}={}){', script + '\nfunction BF(t,{standalone:e=!1,monochrome:n=!1}={}){')
    bundle = replace(bundle, '.replaceAll(\'"\',"&quot;")+\'"/>\').join("")+"</svg>"}',
                     '.replaceAll(\'"\',"&quot;")+\'"/>\').join("")+toolkitIconLayers(t)+"</svg>"}')
    bundle = replace(bundle, 'monochrome:!1,commonsLookup:!1,', 'appIconStyle:null,commonsLookup:!1,')
    bundle = replace(bundle, 'documents:"open",theme:"dark",motion:"system",', 'documents:"open",motion:"system",')
    bundle = replace(bundle, 'i={...HY,...i};', 'i=toolkitIconPreferences({...HY,...i});')
    bundle = replace(bundle, 'i={...HY,...JSON.parse(localStorage.getItem(zC))}', 'i=toolkitIconPreferences({...HY,...JSON.parse(localStorage.getItem(zC))})')
    bundle = replace(bundle, 'const updated = {...HY,...stored,...changed};', 'const updated = toolkitIconPreferences({...HY,...stored,...changed});')
    bundle = replace(bundle, 'document.body.dataset.logos=i.monochrome?"mono":"color",', 'toolkitApplyAppIconStyle(i.appIconStyle),')
    bundle = replace(bundle, 'let d=matchMedia("(prefers-color-scheme: dark)"),h=matchMedia', 'let h=matchMedia')
    bundle = replace(bundle, 'document.documentElement.dataset.theme=i.theme==="dark"||i.theme!=="light"&&d.matches?"dark":"light"',
                     'document.documentElement.dataset.theme="dark"')
    bundle = replace(bundle, 'd.addEventListener("change",f),h.addEventListener("change",f),', 'h.addEventListener("change",f),')
    return header, bundle
