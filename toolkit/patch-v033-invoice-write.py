"""Connect invoice-template standards and add native, editable Write export."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Invoice Write patch expected one occurrence of {old[:100]!r}.")
    return source.replace(old, new, 1)


def apply(header, bundle):
    source = (ROOT / "toolkit-v033-invoice-write.js").read_text(encoding="utf-8")
    anchor = "var va=t=>document.getElementById(t),yct="
    bundle = replace(bundle, anchor, source + "\n" + anchor)
    bundle = replace(bundle, 'Y?"Dokumentstandard anpassen":"Gestaltungsstandards"',
                     'G==="invoice-template"?(y.id?.startsWith("invoice-draft-")?"Standard für diese Rechnung":"Standard für die Rechnungsvorlage"):Y?"Dokumentstandard anpassen":"Gestaltungsstandards"')
    bundle = replace(bundle, 'pe.hidden=Y&&!["writer","slides"].includes(G),i.useMargins.closest("fieldset").hidden=Y&&G!=="writer"',
                     'pe.hidden=Y&&!["writer","slides","invoice-template"].includes(G),i.useMargins.closest("fieldset").hidden=Y&&!["writer","invoice-template"].includes(G)')
    bundle = replace(bundle, r'Y?"\xC4nderungen werden mit diesem Dokument gespeichert.',
                     r'G==="invoice-template"?(y.id?.startsWith("invoice-draft-")?"W\xE4hle ein Profil f\xFCr das Layout dieser Rechnung.":"W\xE4hle ein Profil als Ausgangspunkt und speichere anschlie\xDFend die Rechnungsvorlage."):Y?"\xC4nderungen werden mit diesem Dokument gespeichert.')
    bundle = replace(bundle, r'Y?"Im Dokument \xFCbernehmen":"Profil aktivieren"',
                     r'G==="invoice-template"?(y.id?.startsWith("invoice-draft-")?"Ins Layout \xFCbernehmen":"In Vorlage \xFCbernehmen"):Y?"Im Dokument \xFCbernehmen":"Profil aktivieren"')
    return header, bundle
