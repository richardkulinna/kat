"""Compile shell controls with Handstrich. Explicitly exclude document artwork."""
from pathlib import Path
import json,re

root=Path(__file__).parent
icons=json.loads((root/'handstrich/catalog.json').read_text())
mapping=json.loads((root/'handstrich/mapping.json').read_text())
assert not set(mapping.values()).difference(icons)
commands={'bold':'bold','italic':'italic','underline':'underline','strike':'strikethrough',
          'sub':'subscript','sup':'superscript','clear':'eraser'}
signs={'+':'plus','−':'minus','×':'close','↶':'undo','↷':'redo','←':'chevron-left','→':'chevron-right','⊞':'grid'}
labels={'+ Karte':'plus','+ Zweig':'network','↗ Zur Notiz':'notebook-pen','＋ Schnellnotiz':'file-plus',
        '↗ Mit Boards verknüpfen':'link','☑ Zeilen als Aufgaben':'list-checks','− Löschen':'trash',
        '＋ Verknüpfen':'link','✓ Skript prüfen':'check','↓ Plugin als JSON':'download','＋ Lokal speichern':'save',
        '− Ablauf löschen':'trash','↗ Zur Karte':'arrow-left','↳ Beispiel einsetzen':'clipboard-paste','↓ Smart Export':'download'}

def symbol(key):
    return icons[key].replace('<svg ',f'<svg class="handstrich action104" data-handstrich="{key}" aria-hidden="true" focusable="false" ')

def button(match):
    tag,text=match.groups()
    if 'data-ui-icon=' in tag or 'data-icon=' in tag: return match[0]
    cmd=re.search(r'data-cmd="([a-z-]+)"',tag)
    key=None
    label=''
    if text in labels:
        key=labels[text]
        label=' '+text[2:]
    elif text in signs and 'aria-label=' in tag:
        key=signs[text]
        if text in ('+','−') and ('Vergrößern' in tag or 'Verkleinern' in tag):
            key='zoom-in' if text=='+' else 'zoom-out'
    elif cmd and cmd[1] in commands and 'aria-label=' in tag:
        key=commands[cmd[1]]
    if not key:return match[0]
    return tag+symbol(key)+label+'</button>'

def apply(header,bundle):
    def edit(key,replacement,count=1):
        nonlocal bundle
        assert bundle.count(key)==count,(key,bundle.count(key))
        bundle=bundle.replace(key,replacement)
    # Merge aliases once at compile time. No document-wide observer on tab changes.
    prefix='const aliases = handAction103.aliases ??= '
    old=bundle.split(prefix,1)[1].split(';',1)[0]
    aliases={**json.loads(old),**mapping,'remove-formatting':'eraser','turn-left':'rotate-ccw'}
    edit(prefix+old,prefix+json.dumps(aliases,separators=(',',':')))
    edit('case "pdf-rotate-left": return "pdf-turn-left";','''case "design-context-group":return "group-shapes";
    case "pdf-rotate-left":return "turn-left";''')
    edit('name==="pdf-turn-left" ? _t("rotate-ccw","currentColor") : _t(name)','_t(name)')
    edit('n==="turn"?_t("rotate-ccw","currentColor")','n==="turn"?_t("turn-left")')
    edit('button.replaceChildren(sign);','button.innerHTML = _t(sign==="+"?"zoom-in":"zoom-out");')
    header=header.replace('id="slides-group" data-icon="group"','id="slides-group" data-icon="group-shapes"')
    header=header.replace('data-icon="group"><input type="checkbox" id="slides-snap-objects"','data-icon="magnet"><input type="checkbox" id="slides-snap-objects"')
    pattern=r'(<button\b[^>\n]{0,290}>)([^<\n]{1,39}|<[bius]>[BIUS]</[bius]>)</button>'
    header=re.sub(pattern,button,header)
    bundle=re.sub(pattern,button,bundle)
    css="""<style id="handstrich104">
      html:root body button>svg.action104,
      html:root body button[data-toolkit-sign]>svg.handstrich {
        display:inline-block!important;width:1.13rem!important;height:1.13rem!important;
        flex:none;pointer-events:none;vertical-align:middle;line-height:1;
      }
      html:root body button.corner86>svg.action104 {width:78%!important;height:78%!important}
      html:root body #writer-workspace .writer-command-line button[data-cmd]>svg.action104 {
        width:1rem!important;height:1rem!important;margin:0!important;
      }
      html:root body button:has(>svg.action104):not([aria-label]) {column-gap:var(--x)}
    </style>"""
    return header.replace('</head>',css+'</head>'),bundle
