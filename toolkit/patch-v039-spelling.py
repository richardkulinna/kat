"""Add local DE/EN spelling on prose surfaces using independently licensed dictionary data."""

import base64
import gzip
import json
from pathlib import Path


ROOT = Path(__file__).parent
SPELLING = ROOT / "spelling"


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected one spelling anchor: {old[:120]}")
    return source.replace(old, new, 1)


def pack(path):
    return base64.b64encode(gzip.compress(path.read_text(encoding="utf-8").encode("utf-8"), compresslevel=9, mtime=0)).decode("ascii")


def apply(header, bundle):
    style = (ROOT / "toolkit-v039-spelling.css").read_text(encoding="utf-8")
    header = replace(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')
    panel = '<section id="toolkit-pref-panel-edit" role="tabpanel" aria-labelledby="toolkit-pref-tab-edit" hidden>'
    header = replace(header, panel, panel + '''
    <fieldset>
      <legend>Rechtschreibprüfung</legend>
      <label class="kit-setting-inline">
        <input id="toolkit-pref-spell-enabled" name="spellEnabled" type="checkbox">
        Fehler beim Bearbeiten markieren
      </label>
      <label for="toolkit-pref-spell-language">Prüfsprache</label>
      <select id="toolkit-pref-spell-language" name="spellLanguage">
        <option value="document">Automatisch · Deutsch und Englisch</option>
        <option value="de-DE">Deutsch</option>
        <option value="en-US">Englisch (USA)</option>
      </select>
      <label class="kit-setting-inline">
        <input id="toolkit-pref-spell-duplicates" name="spellDuplicates" type="checkbox">
        Wortdopplungen prüfen
      </label>
      <details class="toolkit-spell-personal">
        <summary>Persönliches Wörterbuch</summary>
        <label for="toolkit-spell-personal-input">Wort</label>
        <div class="toolkit-spell-personal-actions">
          <input id="toolkit-spell-personal-input" type="text" spellcheck="false" maxlength="48" autocomplete="off">
          <button type="button" class="toolkit-icon-only" id="toolkit-spell-personal-add" data-ui-icon="plus" aria-label="Wort hinzufügen" title="Wort hinzufügen"></button>
        </div>
        <div class="toolkit-spell-personal-actions">
          <select id="toolkit-spell-personal-list" size="4" aria-label="Gespeicherte Wörter"></select>
          <button type="button" class="toolkit-icon-only" id="toolkit-spell-personal-remove" data-ui-icon="trash-2" aria-label="Wort entfernen" title="Wort entfernen" disabled></button>
        </div>
        <p id="toolkit-spell-personal-empty">Noch keine eigenen Wörter.</p>
        <p id="toolkit-spell-personal-status" role="status"></p>
      </details>
      <details id="toolkit-pref-spell-licenses">
        <summary>Wörterbuchlizenzen</summary>
        <p>Deutsch: <a href="https://www.j3e.de/ispell/igerman98/" target="_blank" rel="noopener noreferrer">igerman98</a> · GPL 2 oder 3.
        Englisch: <a href="https://wordlist.aspell.net/dicts/" target="_blank" rel="noopener noreferrer">SCOWL</a> · MIT und BSD.</p>
      </details>
    </fieldset>''')

    writer_toggle = '<label><input type="checkbox" id="writer-spellcheck" checked> Rechtschreibprüfung</label>'
    header = replace(header, writer_toggle, '''<button type="button" id="toolkit-writer-proofing-open" data-ui-icon="spell-check" title="Korrekturen prüfen (F7)">Korrekturen prüfen</button>
      ''' + writer_toggle)

    dictionary = {locale: {suffix: pack(SPELLING / locale / ("hunspell." + suffix)) for suffix in ("aff", "dic")}
                  for locale in ("de-DE", "en-US")}
    worker = (SPELLING / "worker.min.js").read_text(encoding="utf-8")
    licenses = "\n\n".join((SPELLING / name).read_text(encoding="utf-8") for name in
                           ("LICENSE-nspell.txt", "LICENSE-is-buffer.txt", "de-DE/LICENSE", "de-DE/GPL-2.0.txt", "en-US/LICENSE"))
    worker = "/*\n" + licenses.replace("*/", "* /") + "\n*/\n" + worker
    payload = (f"const toolkitSpellPack = {json.dumps(dictionary, separators=(',', ':'))};\n"
               f"const toolkitSpellWorkerSource = {json.dumps(worker).replace('<', chr(92) + 'u003c')};\n")
    code = "\n".join((ROOT / filename).read_text(encoding="utf-8") for filename in
                     ("toolkit-v039-spelling.js", "toolkit-v040-spelling-menu.js", "toolkit-v041-proofing.js"))
    marker = 'function wct({goHome:t,view,restore})'
    bundle = replace(bundle, marker, payload + code + '\n' + marker)
    bundle = replace(bundle, 'clipboardButtons:false,uiZoom:"100"',
                     'clipboardButtons:false,uiZoom:"100",spellEnabled:true,spellLanguage:"document",spellDuplicates:true')
    bundle = replace(bundle, 'function p(){f(),document.documentElement.style.setProperty("--toolkit-interface-scale"',
                     'function p(){f(),toolkitSpellConfigure(i.spellEnabled,i.spellLanguage,i.spellDuplicates),document.documentElement.style.setProperty("--toolkit-interface-scale"')
    bundle = replace(bundle, 'n.view.dom.spellcheck=e.spellcheck,ft("writer-page-format")',
                     'n.view.dom.spellcheck=toolkitSpellWriterNative(e),ft("writer-page-format")')
    bundle = replace(bundle, 'w.name=m.name,w.setAttribute("aria-label",m.label),w.value=m.value',
                     'w.name=m.name,w.setAttribute("aria-label",m.label),toolkitSpellMarkFormField(w,m.name,m.label),w.value=m.value')
    bundle = replace(bundle, 'Dt.updateListener.of(VZt)]})}',
                     'Dt.updateListener.of(VZt),Dt.updateListener.of(update=>{if(update.docChanged||update.viewportChanged)toolkitSpellSchedule()})]})}')
    bundle = replace(bundle, 'r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));JU?.(!1);',
                     'r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));const spelling=toolkitSpellConsumeMenu();if(spelling)r=toolkitSpellMenuItems(r,spelling);presentSelection=toolkitSpellMenuSelection(spelling,presentSelection);JU?.(!1);')
    bundle = replace(bundle, 'if(document.body.append(o),n&&!t&&!e)',
                     'if((spelling?.host??document.body).append(o),n&&!t&&!e)')
    bundle = replace(bundle, 'JU=u,toolkitKeepPresentContextFocus(o,a,presentSelection,u,l)||a[0].focus(),',
                     'JU=u,toolkitKeepPresentContextFocus(o,a,presentSelection,u,l)||a[0].focus(),toolkitSpellFillMenu(spelling,o,a,u,t,e),')
    bundle = replace(bundle, 'n.addEventListener("input",cke),n.addEventListener("blur",()=>Uk(!0))',
                     'n.addEventListener("input",cke),toolkitBindPresentTextCommit(n,()=>Uk(!0))')
    bundle = replace(bundle, 'a.addEventListener("blur",()=>l()),a.addEventListener("keydown",c=>{let u=c.ctrlKey||c.metaKey',
                     'toolkitBindPresentTextCommit(a,()=>l()),a.addEventListener("keydown",c=>{let u=c.ctrlKey||c.metaKey')
    return header, bundle
