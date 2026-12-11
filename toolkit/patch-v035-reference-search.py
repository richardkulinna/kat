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
                     'connect-src https://api.datacite.org/dois/ '
                     'https://www.youtube.com/oembed https://tools.kulinna.art/api/toolkit/')
    privacy_start = header.find('<p>Wenn die KI-Suche mit einem hinterlegten Schlüssel läuft,')
    if privacy_start >= 0:
        privacy_end = header.index('</p>', privacy_start) + len('</p>')
        header = header[:privacy_start] + (
            '<p>Bei einer freigegebenen KI-Suche verarbeitet der kulinna.art-Suchdienst die Quellenangaben '
            'und deine Suchhinweise. Je nach Quelle kommen ein kurzer PDF-Textauszug oder eine auf höchstens '
            '384 Pixel an der längsten Seite verkleinerte Bildkopie hinzu. Der Suchdienst übermittelt diese '
            'Angaben an OpenAI. Die Originaldatei bleibt bei dir. '
            '<a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener">'
            'Datenschutzerklärung von OpenAI</a></p>') + header[privacy_end:]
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
                <p class="refs-research-caution">Die freigegebene KI-Suche verwendet Quellenangaben, kurze PDF-Textauszüge oder eine verkleinerte Bildkopie. Prüfe gefundene Angaben vor dem Zitieren.</p>
              </div>
              <p id="refs-research-status" role="status" aria-live="polite"></p>
              <div class="refs-research-actions" id="refs-research-result" hidden>
                <a id="refs-research-original" data-ui-icon="external-link" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Fundstelle öffnen</a>
                <button type="button" id="refs-research-undo" data-ui-icon="undo-2">Rückgängig</button>
              </div>
              <ul id="refs-research-candidates" aria-label="Mögliche Originalquellen" hidden></ul>
              <div id="refs-research-next" hidden>
                <label for="refs-research-hints">Weitere Hinweise</label>
                <textarea id="refs-research-hints" rows="2" maxlength="600" placeholder="Titel, DOI, ISBN oder Link" aria-describedby="refs-research-hints-help"></textarea>
                <small id="refs-research-hints-help">Die Hinweise können in die Commons-Suche und die freigegebene KI-Suche eingehen.</small>
                <div class="refs-research-actions">
                  <button type="button" id="refs-research-search" data-ui-icon="rotate-ccw">Erneut suchen</button>
                  ''' + image + '''
                </div>
                <ul id="refs-research-links" aria-label="Links zum Weitersuchen"></ul>
              </div>
              <div id="refs-research-progress-wrap" hidden>
                <progress id="refs-research-progress" aria-label="Geschätzter Suchfortschritt" aria-describedby="refs-research-status" value="0" max="100"></progress>
                <span id="refs-research-progress-label">Fortschritt geschätzt · 0 %</span>
              </div>
            </div>
          </div>''')
    provider = (ROOT / 'toolkit-v035-reference-provider.js').read_text().split('async function toolkitReferenceWebSearch(', 1)[0].rstrip()
    files = ('toolkit-v035-reference-verify.js', 'toolkit-v035-reference-image.js', 'toolkit-v035-reference-search.js')
    modules = '\n\n'.join([provider, *((ROOT / name).read_text() for name in files)])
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
