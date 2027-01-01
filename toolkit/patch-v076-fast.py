"""Keep inactive applications out of the launcher."""
def apply(header,bundle):
    for old,new in [
        (',forms:"Forms"};', '};'),
        (',["forms","list-checks","Formulare erstellen"]]', ']'),
        ('["boards","notes","flow","forms"].includes(new URLSearchParams','["boards","notes","flow"].includes(new URLSearchParams'),
    ]:
        if bundle.count(old)!=1: raise ValueError(old)
        bundle=bundle.replace(old,new)
    return header,bundle
