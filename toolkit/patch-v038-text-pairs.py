"""Install typing pairs and their central settings in Toolkit."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Text pair anchor differs: {old[:110]!r}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    edit_tab = '<section id="toolkit-pref-panel-edit" role="tabpanel" aria-labelledby="toolkit-pref-tab-edit" hidden>'
    header = replace(header, edit_tab, edit_tab + '''
      <fieldset id="toolkit-typing-settings">
        <legend>Automatische Texteingabe</legend>
        <label><input type="checkbox" class="toolkit-setting-switch" role="switch" data-toolkit-typing-setting="capitalize">
          Satzanfänge großschreiben</label>
        <label><input type="checkbox" class="toolkit-setting-switch" role="switch" data-toolkit-typing-setting="arrows" checked>
          Zeichenfolgen durch Pfeile ersetzen</label>
        <p class="toolkit-text-pair-settings-hint">Gilt beim Tippen in allen Apps. Programmcode, LaTeX-Quelltext und Tabellenformeln bleiben unverändert.</p>
      </fieldset>
      <fieldset id="toolkit-text-pairs-settings">
        <legend>Automatische Zeichenpaare</legend>
        <label for="toolkit-text-pair-settings-scope">Geltungsbereich</label>
        <select id="toolkit-text-pair-settings-scope">
          <option value="all">Alle Apps</option>
        </select>
        <p class="toolkit-text-pair-settings-hint">Änderungen in diesem Abschnitt gelten sofort.</p>
        <div id="toolkit-text-pair-settings-options"></div>
      </fieldset>''')
    styles = (ROOT / 'toolkit-v038-text-pairs.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '\n</style>\n</head>')
    helpers = "\n".join((ROOT / path).read_text(encoding="utf-8") for path in
                        ("toolkit-v042-quote-language.js", "toolkit-v038-text-pairs.js"))
    start = 'const toolkitCodePairs = new Map('
    end = 'function toolkitCodeConvenience(stored)'
    if bundle.count(start) != 1 or bundle.count(end) != 1:
        raise ValueError('Previous Code pair extension anchor differs')
    bundle = bundle[:bundle.index(start)] + helpers + '\n' + bundle[bundle.index(end):]
    bundle = replace(bundle, '''jf.closeBrackets ? [toolkitCodeAutoClosers, toolkitCodeAutoPairInput,
      Vf.high(a2.of([{key: 'Backspace', run: toolkitCodeDeleteAutoPair}]))] : [],''',
                     '''toolkitCodeAutoClosers, toolkitCodeAutoPairInput,
    toolkitCodeTypingFeedback,
    Vf.high(a2.of([{key: 'Backspace', run: toolkitCodeDeleteAutoPair}])),''')
    bundle = replace(bundle, "        ['closeBrackets', 'Klammern automatisch schließen'],\n", '')
    bundle = replace(bundle, 'function hot(){return[_it.configure',
                     'function hot(){return[toolkitWriterTextPairs(),_it.configure')
    bundle = replace(bundle, 'r.length===1&&(n.preventDefault(),KZ(r))',
                     'r.length===1&&(n.preventDefault(),toolkitDataSeedTextPair(e,r,KZ))')
    bundle = replace(bundle, 'async toolkitSpeechPageText(number, bookmark) {',
                     'async toolkitSpeechPageText(number, bookmark, cleanup = true) {')
    bundle = replace(bundle, '      } finally { page.cleanup(); }\n    }\n    async pageInfo',
                     '      } finally { if (cleanup) page.cleanup(); }\n    }\n    async pageInfo')
    return header, bundle
