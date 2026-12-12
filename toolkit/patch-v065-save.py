"""Install document-scoped autosave before the version service."""
from pathlib import Path


def apply(header, bundle):
    source = Path(__file__).with_name("toolkit-v065-save.js").read_text(encoding="utf-8")
    anchor = "const toolkitDocumentVersions = (() => {"
    for old, new in [
        # Leave the archived blob untouched until the first actual save.
        # toolkitBindSavedArchive already associates the open tab with its file.
        ("""if(ne.id && ne.blob instanceof Blob && opened && ne.documentId !== opened.id) {
  await dr([{table:"documents",key:ne.id,value:{...ne,documentId:opened.id}}]);
  await le();
}""", ""),
        (anchor, source + "\n" + anchor),
        ("spellDuplicates: true, autosave: true, interval: 60,", "spellDuplicates: true, interval: 60,"),
    ]:
        if bundle.count(old) != 1:
            raise ValueError(f"Autosave integration anchor changed: {old}")
        bundle = bundle.replace(old, new, 1)
    return header, bundle
