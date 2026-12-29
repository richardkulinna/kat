"""Cross-check a moved, rotated comment and two levels of replies in the exported PDF."""
import sys
import subprocess
from pathlib import Path
import fitz
from pypdf import PdfReader

pdf=Path(sys.argv[1])
ref={}
reader=PdfReader(pdf)
for i,page in enumerate(reader.pages):
    for item in page.get("/Annots", []):
        obj=item.get_object()
        if obj["/Subtype"] not in ("/Highlight","/Text"):continue
        parent=obj.get("/IRT")
        if parent:assert obj.get("/RT","/R")=="/R"
        ref[str(obj.get("/Contents"))]=(i,item.idnum,parent.idnum if parent else 0)
thread=["Standort prüfen","Erledigt","Danke"]
root=ref[thread[0]]
assert root[0]==1 and root[2]==0 and reader.pages[root[0]].rotation==90,ref
for a,b in zip(thread,thread[1:]):
    assert ref[b][0]==root[0] and ref[b][2]==ref[a][1],ref
with fitz.open(pdf) as doc:
    page=doc[root[0]]
    marks={n.info["content"]:n for n in page.annots()}
    for key in thread:
        n=marks[key]
        assert (n.xref,n.irt_xref)==ref[key][1:],(key,n.xref,n.irt_xref,ref)
    vertices=marks[thread[0]].vertices
    points=[fitz.Point(p) for p in vertices]
    x=min(p.x for p in points);y=min(p.y for p in points)
    right=max(p.x for p in points);bottom=max(p.y for p in points)
    expected=page.search_for("Kuppel bleibt")[0]
    found=fitz.Rect(x,y,right,bottom)
    print("Match",found,expected)
    assert found.intersects(expected)
    assert abs(found.x0-expected.x0)<4 and abs(found.x1-expected.x1)<4
    assert abs((found.y0+found.y1-expected.y0-expected.y1)/2)<5
    assert page.get_pixmap(annots=True).samples!=page.get_pixmap(annots=False).samples
subprocess.run(["pdftoppm","-f","2","-l","2","-scale-to","800","-png","-singlefile",str(pdf),str(pdf.with_suffix(""))],check=True)
print("pypdf and PyMuPDF agree on page, parent links and reply order. Rendered with Poppler.")
