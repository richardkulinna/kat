"""Add opt-in web research to the References source inspector."""

from pathlib import Path
import re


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
    image = '<button type="button" id="refs-image-review" data-ui-icon="image" hidden>Bildquelle prüfen…</button>'
    identifier = '<button type="button" id="refs-lookup-identifier" data-ui-icon="search" hidden><span>Metadaten nachschlagen…</span></button>'
    header = replace(header, '\n          ' + image, '')
    header = replace(header, '\n          ' + identifier, '')
    for field in ('ISBN', 'DOI', 'URL'):
        header = replace(header, f'<label>{field} <input name="{field}" type="text"></label>', f'''<div class="refs-source-link-field">
              <label for="refs-source-{field.lower()}">{field}</label>
              <div><input id="refs-source-{field.lower()}" name="{field}" type="text">
                <a class="refs-source-link" data-refs-open-link="{field}" data-ui-icon="external-link" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label="{field} im Browser öffnen" title="{field} im Browser öffnen" hidden></a>
              </div>
            </div>''')
    anchor = '<h2 id="refs-title-heading"></h2>'
    header = replace(header, anchor, anchor + '''
          <div class="refs-research" id="refs-research">
            <button type="button" id="refs-source-finder" data-ui-icon="search" aria-expanded="false" aria-controls="refs-source-finder-panel"><span>Quellenfinder</span></button>
            <div id="refs-source-finder-panel" role="region" aria-label="Quellenfinder" hidden>
              <div class="refs-research-actions refs-research-web">
                <p class="refs-research-caution">KI kann Fehler machen. Prüfe die Fundstelle und die Angaben vor dem Zitieren.</p>
                <button type="button" id="refs-research-options" data-ui-icon="settings" aria-haspopup="dialog" aria-label="KI-Suche einstellen" title="KI-Suche einstellen"></button>
              </div>
              <div id="refs-research-progress-wrap" hidden>
                <progress id="refs-research-progress" aria-label="Geschätzter Suchfortschritt" value="0" max="100"></progress>
                <span id="refs-research-progress-label">Fortschritt geschätzt · 0 %</span>
              </div>
              <p id="refs-research-status" role="status" aria-live="polite"></p>
              <div id="refs-research-commons" hidden>
                <p>Wikimedia Commons kann exakt gleiche Dateien prüfen. Dazu sendet References die SHA-1-Prüfsumme der Originaldatei. Das Bild bleibt auf diesem Gerät.</p>
                <div class="refs-research-actions">
                  <button type="button" id="refs-research-commons-yes" data-ui-icon="check">Prüfsumme senden</button>
                  <button type="button" id="refs-research-commons-no" data-ui-icon="arrow-right">Überspringen</button>
                </div>
              </div>
              <div class="refs-research-actions" id="refs-research-result" hidden>
                <a id="refs-research-original" data-ui-icon="external-link" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Fundstelle öffnen</a>
                <button type="button" id="refs-research-undo" data-ui-icon="undo-2">Rückgängig</button>
              </div>
              <ul id="refs-research-candidates" aria-label="Mögliche Originalquellen" hidden></ul>
              <div id="refs-research-next" hidden>
                <label for="refs-research-hints">Weitere Hinweise</label>
                <textarea id="refs-research-hints" rows="2" maxlength="600" placeholder="Titel, DOI, ISBN oder Link" aria-describedby="refs-research-hints-help"></textarea>
                <small id="refs-research-hints-help">Wenn die KI-Suche nötig wird, gehen diese Hinweise in die Anfrage ein.</small>
                <div class="refs-research-actions">
                  <button type="button" id="refs-research-search" data-ui-icon="rotate-ccw">Erneut suchen</button>
                  ''' + image + '''
                </div>
                <ul id="refs-research-links" aria-label="Links zum Weitersuchen"></ul>
              </div>
            </div>
          </div>''')
    anchor = '<section id="references-workspace"'
    header = replace(header, anchor, '''<dialog id="refs-research-dialog" class="toolkit-dialog tool-form" aria-labelledby="refs-research-title">
    <form>
      <h2 id="refs-research-title">KI-Quellensuche</h2>
      <p>Wenn die anderen Prüfungen keine Fundstelle liefern, kann References die OpenAI-Websuche nutzen. Sie erhält Publikationsangaben und bei PDFs den Dateinamen sowie einen kurzen Auszug der ersten Seite. Dabei können API-Kosten entstehen.</p>
      <label>OpenAI-API-Schlüssel <input name="apiKey" type="password" spellcheck="false" autocomplete="off" maxlength="512" placeholder="sk-…"></label>
      <label>Modell <input name="model" type="text" list="refs-research-models" spellcheck="false" autocomplete="off" maxlength="100" required placeholder="gpt-6.1-terra" aria-describedby="refs-research-model-help"></label>
      <datalist id="refs-research-models"><option value="gpt-6.1-terra"></option><option value="gpt-5.4-mini"></option></datalist>
      <p id="refs-research-model-help">Das Modell muss die Websuche der OpenAI Responses API unterstützen.</p>
      <label class="refs-research-checkbox"><input type="checkbox" name="remember"> API-Schlüssel in diesem Toolkit-Profil merken</label>
      <label class="refs-research-checkbox"><input type="checkbox" name="notes"> Notizen und importierte Textauszüge berücksichtigen</label>
      <p id="refs-research-options-status" role="status"></p>
      <div class="dialog-actions" id="refs-research-key-actions">
        <button type="button" data-ui-icon="trash-2" id="refs-research-remove-key">Schlüssel entfernen</button>
        <button type="button" data-ui-icon="x" id="refs-research-cancel">Abbrechen</button>
        <button type="submit" class="primary" data-ui-icon="save">Speichern</button>
      </div>
      <div id="refs-research-key-confirm" hidden>
        <p>Der Schlüssel kann in diesem Toolkit-Profil gespeichert werden. Ohne Häkchen gilt er bis zum Schließen dieses Fensters.</p>
        <label class="refs-research-checkbox"><input type="checkbox" name="rememberNew" checked> API-Schlüssel speichern</label>
        <div class="dialog-actions">
          <button type="button" id="refs-research-key-back" data-ui-icon="arrow-left">Zurück</button>
          <button type="button" id="refs-research-key-remember" data-ui-icon="save" class="primary">Bestätigen</button>
        </div>
      </div>
    </form>
  </dialog>

  ''' + anchor)
    files = ('toolkit-v035-reference-provider.js', 'toolkit-v035-reference-verify.js', 'toolkit-v035-reference-search.js')
    modules = '\n\n'.join((ROOT / name).read_text() for name in files)
    bundle = replace(bundle, 'function Cye(){', modules + '\nfunction Cye(){')
    bundle = replace(bundle, 'n("refs-lookup-identifier",Itn),', 'toolkitReferenceSearchSetup(),')
    bundle = replace(bundle, 'function xh(){let t=Ah();', 'function xh(){let t=Ah();toolkitReferenceSearchSelection(t?.id);')
    bundle, count = re.subn(r'(function vye\(\)\{yye\(\);let t=Ne\("refs-form"\)),e=hye\(.{1,480}?(?=let r=t\.elements\.namedItem\("title"\))',
                            r'\1;toolkitReferenceSearchControls();', bundle)
    if count != 1:
        raise ValueError('References identifier control anchor differs')
    bundle = replace(bundle, 'function Ik(t){hm=t,xye()}', 'function Ik(t){hm=t,xye(),t==="details"&&toolkitReferenceSearchControls()}')
    bundle = replace(bundle, 'async function vtn(t){let e=new Tc;try{let n=await e.open(t);',
                     'async function vtn(t,signal,onMetadata){let e=new Tc,close=()=>e.close();signal?.throwIfAborted();signal?.addEventListener("abort",close,{once:true});try{let n=await e.open(t);signal?.throwIfAborted();')
    bundle = replace(bundle, 'let{info:r,metadata:i,lines:o}=await e.sourceMetadata(),a=f=>i?.get(f),',
                     'let{info:r,metadata:i,lines:o}=await e.sourceMetadata();signal?.throwIfAborted();onMetadata?.({info:r,metadata:i,lines:o});let a=f=>i?.get(f),')
    bundle = replace(bundle, 'attachment:{name:t.name,pages:n}}}finally{e.close()}}async function btn(t)',
                     'attachment:{name:t.name,pages:n}}}finally{signal?.removeEventListener("abort",close);close()}}async function btn(t)')
    return header, bundle
