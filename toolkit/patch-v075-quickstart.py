"""Install the on-demand storage check alongside the version settings."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / 'toolkit-v075-quickstart.css').read_text(encoding='utf-8')
    js = (root / 'toolkit-v075-quickstart.js').read_text(encoding='utf-8')
    panel = '<fieldset id="toolkit-version-preferences">'
    anchor = 'function toolkitOpenPortalAppLink() {'
    if header.count(panel) != 1 or bundle.count(anchor) != 1:
        raise ValueError('Missing local storage check integration point')
    markup = """<fieldset id="kt-check75">
      <legend>Speicher und Wiederherstellung</legend>
      <div class="toolkit-settings-group-rows">
        <p class="toolkit-interface-help">Prüfe mit einem kurzen Testtext, ob Toolkit lokal speichern und den Text wiederherstellen kann. Deine Dokumente bleiben unverändert.</p>
        <div class="kt-check75-actions">
          <button type="button" id="kt-check75-run">Speicher prüfen</button>
          <button type="button" id="kt-check75-download" hidden>Diagnose herunterladen</button>
        </div>
        <p role="status" aria-live="polite"></p>
        <dl hidden></dl>
        <p class="toolkit-interface-help" hidden>Die JSON-Diagnose enthält nur Prüfergebnisse, keine Inhalte, Dateinamen oder Kennungen. Sie wird nicht automatisch versendet.</p>
      </div>
    </fieldset>"""
    header = header.replace(panel, markup + panel, 1)
    header = header.replace('</head>', '<style media="screen">' + css + '</style></head>', 1)
    return header, bundle.replace(anchor, js + '\n' + anchor, 1)
