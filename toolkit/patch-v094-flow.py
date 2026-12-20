"""Show the whole sample input and use the singular for one result."""
def apply(header,bundle):
    for old,new in (('<textarea rows="5" name="text" placeholder="Zeile für Zeile einfügen">','<textarea rows="8" name="text" placeholder="Zeile für Zeile einfügen">'),
                    ('results.length+" Ergebnisse · "+size','(results.length===1?"1 Ergebnis":results.length+" Ergebnisse")+" · "+size')):
        assert bundle.count(old)==1,old
        bundle=bundle.replace(old,new)
    return header,bundle
