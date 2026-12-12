"""Bundle the local-only Chromium popup without a separate network dependency."""
import base64
import io
from pathlib import Path
import zipfile


def apply(header,bundle):
    root=Path(__file__).parent
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as archive:
        for name in ('manifest.json','popup.html','popup.css','popup.js'):
            entry=zipfile.ZipInfo(name,(2026,1,1,0,0,0))
            archive.writestr(entry,(root/'references-extension'/name).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    js=(root/'toolkit-v071-refs.js').read_text(encoding='utf-8').replace('__REFERENCES_EXTENSION__',base64.b64encode(out.getvalue()).decode('ascii'))
    css=(root/'toolkit-v071-refs.css').read_text(encoding='utf-8')
    anchor='function toolkitOpenPortalAppLink() {'
    if bundle.count(anchor)!=1:
        raise ValueError('Missing References integration point')
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle.replace(anchor,js+'\n'+anchor,1)
