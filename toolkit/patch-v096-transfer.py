"""Explain the two transfer formats at the file picker, with a single narrow column."""
def apply(header,bundle):
    i=header.index('<fieldset id="mirror88">')
    j=header.index('</fieldset>',i)
    body=header[i:j]
    a=body.index('<p>')
    b=body.index('</p>',a)+4
    body=body[:a]+'''<p id="formats96"><strong>Direkttransfer</strong> sichert Dokumente, Papierkorb, Medien, Versionen, Index und Einstellungen offline als .ktransfer. Der Export „<strong>Alle Appdaten</strong>“ enthält zusätzlich das Windows-Setup und einzeln lesbare Dateien in einer ZIP.</p>
      <p>Schließe weitere Toolkit-Fenster und bewahre die unverschlüsselte Kopie sicher auf.</p>'''+body[b:]
    body=body.replace('id="mirror-import88"', 'id="mirror-import88" aria-describedby="restore-tip96"')
    body=body.replace('<progress hidden id="mirror-progress88"', '''<p id="restore-tip96">Zum Wiederherstellen wähle unter „Sicherung öffnen“ die ganze .ktransfer- oder ZIP-Datei. Lass die ZIP gepackt.</p>
      <progress hidden id="mirror-progress88"''')
    header=header[:i]+body+header[j:]
    size="(zip.size/1048576).toFixed(1)+' MiB'"
    assert bundle.count(size)==1
    bundle=bundle.replace(size, """(zip.size<1024?zip.size+' Byte':
        (zip.size<(1<<20)?zip.size/1024:zip.size/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+
        (zip.size<(1<<20)?' KiB':' MiB'))""")
    return header.replace('</head>','''<style>
    html:root body #toolkit-preferences #mirror88 .kit-setting-links {
      gap:max(6px,1.2vmin);flex-wrap:wrap
    }
    @media(max-width:720px){
      html:root body #toolkit-preferences #mirror88 .kit-setting-links {
        display:grid!important;grid-template-columns:minmax(0,1fr);width:100%
      }
      html:root body #toolkit-preferences #mirror88 .kit-setting-links button:not([hidden]){
        display:flex!important;align-items:center;justify-content:center;min-height:44px;height:auto!important;
        width:100%!important;white-space:normal!important;text-align:center;overflow-wrap:anywhere
      }
    }
    </style></head>''',1),bundle
