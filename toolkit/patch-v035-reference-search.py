"""Add opt-in web research to the References source inspector."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"References search anchor differs: {old[:100]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    styles = (ROOT / 'toolkit-v035-reference-search.css').read_text()
    header = replace(header, '</head>', f'<style>\n{styles}</style>\n</head>')
    header = replace(header, 'connect-src https://tools.kulinna.art/api/toolkit/',
                     'connect-src https://api.openai.com/v1/responses https://api.datacite.org/dois/ '
                     'https://www.youtube.com/oembed https://tools.kulinna.art/api/toolkit/')
    anchor = '<h2 id="refs-title-heading"></h2>'
    header = replace(header, anchor, anchor + '''
          <div class="refs-research" id="refs-research">
            <div class="refs-research-actions">
              <button type="button" id="refs-research-search" data-ui-icon="sparkles"><span>Originalquelle suchen</span></button>
              <button type="button" id="refs-research-options" data-ui-icon="settings" aria-haspopup="dialog" aria-label="KI-Suche einstellen" title="KI-Suche einstellen"></button>
            </div>
            <p id="refs-research-status" role="status" aria-live="polite"></p>
            <div class="refs-research-actions" id="refs-research-result" hidden>
              <a id="refs-research-original" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Fundstelle öffnen</a>
              <button type="button" id="refs-research-undo" data-ui-icon="undo-2">Rückgängig</button>
            </div>
            <ul id="refs-research-candidates" aria-label="Mögliche Originalquellen" hidden></ul>
          </div>''')
    anchor = '<section id="references-workspace"'
    header = replace(header, anchor, '''<dialog id="refs-research-dialog" class="toolkit-dialog tool-form" aria-labelledby="refs-research-title">
    <form>
      <h2 id="refs-research-title">KI-Quellensuche</h2>
      <p>References sendet Publikationsangaben und bei PDFs den Dateinamen sowie einen kurzen Auszug der ersten Seite direkt an OpenAI. Die Websuche kann API-Kosten verursachen.</p>
      <label>OpenAI-API-Schlüssel <input name="apiKey" type="password" spellcheck="false" autocomplete="off" maxlength="512" placeholder="sk-…"></label>
      <label>Modell <input name="model" type="text" list="refs-research-models" spellcheck="false" autocomplete="off" maxlength="100" required placeholder="gpt-6.1-terra" aria-describedby="refs-research-model-help"></label>
      <datalist id="refs-research-models"><option value="gpt-6.1-terra"></option><option value="gpt-5.4-mini"></option></datalist>
      <p id="refs-research-model-help">Das Modell muss die Websuche der OpenAI Responses API unterstützen.</p>
      <label class="refs-research-checkbox"><input type="checkbox" name="remember"> API-Schlüssel in diesem Toolkit-Profil merken</label>
      <label class="refs-research-checkbox"><input type="checkbox" name="notes"> Notizen und importierte Textauszüge berücksichtigen</label>
      <p id="refs-research-options-status" role="status"></p>
      <div class="dialog-actions">
        <button type="button" data-ui-icon="trash-2" id="refs-research-remove-key">Schlüssel entfernen</button>
        <button type="button" data-ui-icon="x" id="refs-research-cancel">Abbrechen</button>
        <button type="submit" class="primary" data-ui-icon="save">Speichern</button>
      </div>
    </form>
  </dialog>

  ''' + anchor)
    files = ('toolkit-v035-reference-provider.js', 'toolkit-v035-reference-verify.js', 'toolkit-v035-reference-search.js')
    modules = '\n\n'.join((ROOT / name).read_text() for name in files)
    bundle = replace(bundle, 'function Cye(){', modules + '\nfunction Cye(){')
    bundle = replace(bundle, 'n("refs-lookup-identifier",Itn),', 'n("refs-lookup-identifier",Itn),toolkitReferenceSearchSetup(),')
    bundle = replace(bundle, 'function xh(){let t=Ah();', 'function xh(){let t=Ah();toolkitReferenceSearchSelection(t?.id);')
    return header, bundle
