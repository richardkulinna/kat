"""Pair each action with its original Lucide artwork, independent of the app logo pack."""
from pathlib import Path
import json,re

ROOT=Path(__file__).parent
# Keys introduced after the legacy renderer, or ambiguous in its catalogue.
REMAP={
    'bank':'landmark','bars':'chart-bar','blade':'fan','card':'credit-card',
    'group-shapes':'group','motor':'cpu','offline':'wifi-off','party':'party-popper',
    'pending':'clock','station':'train-front','stop':'square','switch-track':'git-branch',
    'polygon':'hexagon','rectangle':'rectangle-horizontal','turn-left':'rotate-ccw',
    'group':'users','grid':'grid-2x2','reset':'rotate-ccw',
}

def classic_icons(bundle):
    # Reuse the exact shapes from the licensed Lucide library already in the app.
    source=bundle[bundle.index('qne={icons:'):bundle.index('Une=qne.icons')]
    icons={k:v.split('>',1)[1] for k,v in re.findall(r'class="lucide lucide-([\w-]+)"([\s\S]{1,3000}?)</svg>',source)}
    aliases=json.loads(bundle.split('handAction103.aliases ??= ')[1].split(';')[0])
    remap=dict(REMAP)
    for name,id in aliases.items():
        if id not in icons and name in icons: remap.setdefault(id,name)
    assert all(v in icons for v in remap.values())
    def group(name):
        key=remap.get(name,name)
        return f'<g data-classic105="{key}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{icons[key]}</g>'
    return remap,group

def apply(header,bundle,tail):
    def edit(key,replacement):
        nonlocal bundle
        assert bundle.count(key)==1,key
        bundle=bundle.replace(key,replacement)
    remap,group=classic_icons(bundle)
    # Static buttons also appear inside editor templates and the launcher's trailing script.
    def pair(m):
        tag,key,paths=m.groups()
        return tag+group(key)+'<g data-ink105="">'+paths+'</g></svg>'
    def static(s):
        return re.sub(r'(<svg [^<>\n]*?data-handstrich="([a-z0-9-]+)"[^<>\n]*>)(<path [^<>\n]+/>)</svg>',pair,s)
    header,bundle,tail=map(static,(header,bundle,tail))
    edit('cache.set(name, icons[id].replace("<svg ", `<svg ${attrs} `));','''const alt=handAction103.legacy ??= __KEYS__;
    const classic=Object.hasOwn(alt,name)?alt[name]:Object.hasOwn(Une,name)?name:alt[id]||id;
    const source=Une[classic];
    const svg=icons[id].replace("<svg ", `<svg ${attrs} `);
    if(!source) return svg;
    const line=source.slice(source.indexOf(">")+1,source.lastIndexOf("</svg>"));
    const split=svg.indexOf(">")+1;
    cache.set(name,svg.slice(0,split)+`<g data-classic105="${classic}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${line}</g><g data-ink105="">`+svg.slice(split,-6)+"</g></svg>");'''.replace('__KEYS__',json.dumps(remap,separators=(',',':'))))
    edit('icons:!0,documents:"open"','icons:!0,actionStyle:"classic",documents:"open"')
    edit('icons: true, documents: "open"','icons: true, actionStyle: "classic", documents: "open"')
    edit('appIconStyle: ["original", "symbols", "glass"]','actionStyle: ["classic","ink"], appIconStyle: ["original", "symbols", "glass"]')
    edit('toolkitApplyAppIconStyle(i.appIconStyle),','toolkitApplyAppIconStyle(i.appIconStyle),document.body.dataset.actionStyle=i.actionStyle==="ink"?"ink":"classic",')
    edit('function toolkitIconPreferences(settings) {','function toolkitIconPreferences(settings) {\n  if(settings.actionStyle!=="ink") settings.actionStyle="classic";')
    anchor=re.search(r'<p class="toolkit-interface-help [^>]+id="toolkit-theme-glass-help"[^>]*>.*?</p>',header)
    if not anchor: anchor=re.search(r'<p [^>]*id="toolkit-theme-glass-help"[^>]*>.*?</p>',header)
    anchor=anchor[0]
    header=header.replace('id="toolkit-setting-label-theme">Theme<','id="toolkit-setting-label-theme">App-Logos<')
    assert header.count(anchor)==1
    sample=json.loads((ROOT/'handstrich/catalog.json').read_text())['star']
    label='<div class="toolkit-setting-segments actions105"><span id="action-label105">Bedienicons</span><div role="group" aria-labelledby="action-label105">'
    for key,name,shape in [('classic','Klassisch','<svg viewBox="0 0 24 24">'+group('star').replace('data-classic105','data-sample105')+'</svg>'),('ink','Handstrich',sample)]:
        label+=f'<label><input type="radio" name="actionStyle" value="{key}"><span>'+shape.replace('<svg ','<svg aria-hidden="true" focusable="false" ')+name+'</span></label>'
    header=header.replace(anchor,anchor+label+'</div></div>')
    return header.replace('</head>','<style id="surface105">'+(ROOT/'surface105.css').read_text()+'</style></head>'),bundle,tail
