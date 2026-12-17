from pathlib import Path

def apply(header,bundle):
    slot='<fieldset id="desktop-update-settings"'
    anchor='const toolkitWebsiteOpenedSamples = new Set();'
    assert header.count(slot)==1 and bundle.count(anchor)==1
    header=header.replace('connect-src https://cdn.jsdelivr.net/', 'connect-src https://tools.kulinna.art/toolkit/updates/ https://cdn.jsdelivr.net/',1)
    header=header.replace(slot,'''<fieldset id="mirror88">
      <legend>Gerätewechsel</legend>
      <p>Direkttransfer speichert Dokumente, Papierkorb, Medien, Versionen, Index und Einstellungen offline als .ktransfer. Die ZIP enthält zusätzlich das Windows-Setup und einzeln lesbare Dokumentdateien. Schließe vorher weitere Toolkit-Fenster. Bewahre die unverschlüsselte Kopie sicher auf.</p>
      <div class="kit-setting-links">
        <button type="button" id="mirror-direct88">Direkttransfer (offline)</button>
        <button type="button" id="mirror-export88">ALLE Appdaten Exportieren</button>
        <button type="button" id="mirror-import88">Sicherung öffnen</button>
        <button type="button" id="mirror-undo88" hidden>Vorherigen Stand wiederherstellen</button>
        <button type="button" id="mirror-cancel88" hidden>Abbrechen</button>
        <input type="file" id="mirror-file88" accept=".ktransfer,.zip" hidden>
      </div>
      <progress hidden id="mirror-progress88" max="100" aria-label="Export aller Appdaten" aria-describedby="mirror-status88" style="width:100%;height:.65rem;accent-color:var(--studio-action)"></progress>
      <p id="mirror-status88" role="status">Nach Bestätigung ersetzt die Sicherung die lokalen Appdaten. Der vorherige Stand bleibt bis zum nächsten Import auf diesem Gerät. Kontozugänge und externe Dateirechte bleiben auf diesem Gerät.</p>
    </fieldset>'''+slot)
    return header,bundle.replace(anchor,anchor+'\n'+Path(__file__).with_name('mirror88.js').read_text()+'\n')
