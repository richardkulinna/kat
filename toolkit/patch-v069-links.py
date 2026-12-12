"""Install Smart Objects in the existing advanced drawer for five editors."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v069-links.css").read_text(encoding="utf-8")
    js = (root / "toolkit-v069-links.js").read_text(encoding="utf-8")
    anchor = "function toolkitOpenAdvanced(area = document.body.dataset.activeWorkspace, options = {}) {"
    if bundle.count(anchor) != 1:
        raise ValueError("Missing advanced panel anchor")
    replacements = [
        ('return {range: fc(range), revision, sources: toolkitDataSources(sources, range),',
         'return {range: fc(range), sourceName: toolkitChartSourceName(sheet.file?.name || sheet.filename || sheet.title), revision, sources: toolkitDataSources(sources, range),'),
        ('range: fc(range), sources, sourceCount: Math.max(sources.length, sourceCount)',
         'range: fc(range), ...link.kind==="chart" && toolkitChartSourceName(link.sourceName) && {sourceName:toolkitChartSourceName(link.sourceName)}, sources, sourceCount: Math.max(sources.length, sourceCount)'),
        ('return qm({...link, range: value.range || link.range, sources:',
         'return qm({...link, sourceName:value.sourceName || link.sourceName, range: value.range || link.range, sources:'),
        ('return{...r,title:i,kind:n?"Piktogramm":"Bild"}',
         'return{...r,title:toolkitChartSourceTitle(t,i),kind:n?"Piktogramm":"Bild"}'),
    ]
    for old, new in replacements:
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected chart source anchor {old[:55]}")
        bundle = bundle.replace(old, new, 1)
    return header.replace("</head>", "<style>" + css + "</style></head>", 1), bundle.replace(anchor, js + "\n" + anchor, 1)
