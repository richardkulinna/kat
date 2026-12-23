"""Round-trip Write's two-page exchange fixture, render DOCX independently and compare both outputs."""
import subprocess
import sys
import tempfile
from pathlib import Path
import fitz

root=Path(__file__).parent
out=Path(sys.argv[2]).resolve()
rendered=out/'rendered'
rendered.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(root/'docx-091.browser.py'),sys.argv[1],str(out)],check=True)
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['soffice','-env:UserInstallation='+Path(tmp).as_uri(),'--headless','--convert-to','pdf',
                    '--outdir',str(rendered),str(out/'sample91.docx')],check=True,timeout=75)
for kind,folder in [('PDF',out),('DOCX',rendered)]:
    path=folder/'sample91.pdf'
    with fitz.open(path) as doc:
        assert len(doc)==2,(kind,len(doc))
        for i,page in enumerate(doc):
            words=page.get_text()
            titles=('Licht und Schatten','Der Weg ins Freie')
            notes=('514a–515c','515c–516b')
            assert titles[i] in words and notes[i] in words,(kind,i,words)
            assert titles[1-i] not in words and notes[1-i] not in words
            assert page.search_for(notes[i])[0].y0>page.search_for(titles[i])[0].y1
            if i==1:assert 'Stephanus-Zählung' in words
    subprocess.run(['pdftoppm','-png','-scale-to','650',str(path),str(folder/'page')],check=True)
    print(kind,'page breaks and footnotes verified on pages 1 and 2')
