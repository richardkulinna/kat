"""Synchronize an explicit subset of local preferences through the account API."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    setting = '''<fieldset><legend>Einstellungen synchronisieren</legend>
      <label class="kit-setting-inline">
        <input id="toolkit-sync-enabled" class="toolkit-setting-switch" role="switch" type="checkbox" checked>
        Einstellungen mit dem Konto abgleichen
      </label>
      <p>Dieser Schalter gilt für diese Installation. Synchronisiert werden Oberfläche, App-Leiste, Bearbeitung und Sicherungsintervalle.</p>
      <div class="kit-setting-links">
        <button type="button" id="toolkit-sync-now" data-ui-icon="refresh-cw">Jetzt abgleichen</button>
        <button type="button" id="toolkit-persist-browser" data-ui-icon="shield" hidden>Browser-Speicher schützen</button>
      </div>
      <p id="toolkit-sync-status" role="status"></p>
      <p id="toolkit-persist-browser-status" role="status"></p>
    </fieldset>'''
    account = header.index('<section id="toolkit-pref-panel-account"')
    fieldset_end = header.index('</fieldset>', account) + len('</fieldset>')
    header = header[:fieldset_end] + setting + header[fieldset_end:]
    dialog = '''<dialog id="toolkit-sync-import" class="toolkit-dialog" aria-labelledby="toolkit-sync-import-title">
      <form method="dialog">
        <h2 id="toolkit-sync-import-title">Einstellungen aus dem Konto übernehmen?</h2>
        <p>Du hast Einstellungen lokal geändert, bevor du dich angemeldet hast.</p>
        <div class="dialog-actions">
          <button type="submit" value="local" data-ui-icon="monitor">Lokale Änderungen behalten</button>
          <button type="submit" value="account" class="primary" data-ui-icon="download" autofocus>Kontoeinstellungen übernehmen</button>
        </div>
      </form>
    </dialog>
'''
    anchor = '<dialog id="account-dialog"'
    if header.count(anchor) != 1:
        raise ValueError("Toolkit account dialog changed.")
    header = header.replace(anchor, dialog + anchor, 1)
    source = (ROOT.parent / "web" / "toolkit-preferences-schema.mjs").read_text(encoding="utf-8").split("\nexport ", 1)[0]
    script = (ROOT / "toolkit-v057-preference-sync.js").read_text(encoding="utf-8")
    anchor = "installToolkitOverviewScenes();"
    if bundle.count(anchor) != 1:
        raise ValueError("Toolkit preference sync startup anchor changed.")
    return header, bundle.replace(anchor, anchor + "\n" + source + "\n" + script + "\ntoolkitInstallPreferenceSync();", 1)
