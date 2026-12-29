"""Keep live counters clear of the rolling-letter observer during playback."""
def apply(header,bundle):
    needle="const skip='#csv93 [role=status],"
    if bundle.count(needle)!=1: raise ValueError('Live text filter missing')
    return header,bundle.replace(needle,"const skip='#slides-present-root,#slides-presentation,#csv93 [role=status],")
