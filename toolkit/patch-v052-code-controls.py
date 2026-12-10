"""Align Code's ribbon, mark search matches and simplify symbol controls."""

from pathlib import Path
import re


ROOT = Path(__file__).parent


def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'Code controls patch expected one match for {old[:90]!r}')
    return text.replace(old, new, 1)


def simplify_sign_buttons(html):
    def sign_button(match):
        opening, icon, caption = match.groups()
        sign = '+' if icon == 'plus' else '−'
        if caption.strip() not in ('', sign, '-' if icon == 'minus' else sign):
            return match.group()
        if 'aria-label=' not in opening:
            return match.group()
        opening = opening.replace(f' data-ui-icon="{icon}"', ' data-toolkit-sign data-toolkit-no-icon')
        return opening + sign + '</button>'

    return re.sub(r'(<button\b[^>]*\bdata-ui-icon="(plus|minus)"[^>]*>)([^<]*)</button>', sign_button, html)


def apply(header, bundle):
    style = (ROOT / 'toolkit-v052-code-controls.css').read_text(encoding='utf-8')
    source = (ROOT / 'toolkit-v052-code-controls.js').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')
    header = replace(header, '<button id="code-status-position" type="button" title="Zu Zeile springen"></button>',
                     '<span id="code-status-position"></span>')
    header = replace(header, '  <button id="code-image-add"', '''  <button id="code-preview-toggle" type="button" data-ui-icon="panel-right" aria-pressed="false" aria-controls="code-preview">Live-Vorschau</button>
</div>
<div class="code-controls code-ribbon-group code-mode-tools" role="group" aria-label="Werkzeuge für das gewählte Format">
  <button id="code-image-add"''')
    old_preview = '''  <button id="code-preview-toggle" type="button" data-ui-icon="panel-right" aria-pressed="false" aria-controls="code-preview">Live-Vorschau</button>
</div>
<div id="code-project-tools"'''
    header = replace(header, old_preview, '</div>\n<div id="code-project-tools"')

    header = simplify_sign_buttons(header)
    bundle = replace(bundle, '[[cnt,sK],[lnt,sK],[unt,Wwe]', '[[cnt,sK],[unt,Wwe]')
    for field in ('search', 'replace'):
        anchor = f'name:"{field}",form:""'
        start = bundle.index(anchor)
        end = bundle.index('})', start)
        handlers = bundle[start:end]
        bundle = replace(bundle, handlers, handlers.replace(
            'onkeyup:this.commit', 'oninput:event=>{if(!event.isComposing)this.commit()}'))

    bundle = replace(bundle, 'function xve(t,e){', source + '\nfunction xve(t,e){')
    # CodeMirror uses its native query/replace stack. A render plugin corrects contrast only on visible match marks.
    bundle = replace(bundle, 'Dt.updateListener.of(VZt),', 'Dt.updateListener.of(VZt),toolkitCodeMatchInk,')
    return header, bundle
