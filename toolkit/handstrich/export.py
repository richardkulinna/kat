"""Reproduce the portal subset, or export the synchronized SVG library and index."""
from pathlib import Path
import json
import sys
import runpy
import zipfile
import xml.etree.ElementTree as ET

root = Path(__file__).parent
icons = json.loads((root / "catalog.json").read_text())
index = json.loads((root / "index.json").read_text())
assert len(index) == len(icons) == len(set(i["id"] for i in index))
for item in index:
    svg = ET.fromstring(icons[item['id']])
    assert svg.attrib['viewBox'] == '0 0 24 24'
    assert all(e.tag.split('}')[-1] in ('svg','path','circle','line','rect','g','ellipse','polyline','polygon') for e in svg.iter())

portal = dict(comment='chat',play='play',pause='pause',rewind='skip-back',team='group',
    flow='network',forms='list',boards='grid',notes='file',add='plus',search='search',
    clear='close',browser='globe',download='download',account='user',arrow='arrow-right',
    previous='chevron-left',next='chevron-right',expand='expand',shrink='collapse',
    external='external-link',file='file',colors='brush',type='type',write='edit',enter='login',
    grid='grid',reset='reset',sun='sun',moon='moon',print='print',minus='minus',check='check',**{'eye-off':'eye-off','eye':'eye'})

def sync(write):
    path = root.parents[1] / 'web' / 'tools-site.mjs'
    code = path.read_text()
    start, end = code.index('const productIcon = '), code.index('function icon(name)')
    # The website follows the default action style. Still export Handstrich
    # unchanged to ZIP. The same renderer supplies both the app and portal.
    source = root.parent / 'updated-bundle.js'
    if not source.exists():
        source = root.parent / 'kulinna-toolkit.html'
    if not source.exists():
        sys.exit("Build Toolkit before synchronizing website icons")
    _, classic = runpy.run_path(str(root.parent/'patch-v105-icons.py'))['classic_icons'](source.read_text())
    symbols = {}
    for key,name in portal.items():
        opening = icons[name].split('>',1)[0].replace('<svg ',f'<svg aria-hidden="true" focusable="false" data-action105="{name}" ')
        symbols[key] = opening + '>' + classic(name) + '</svg>'
    new = code[:start]+'const productIcon = '+json.dumps(symbols,indent=2)+';\n\n'+code[end:]
    if write:
        path.write_text(new)
    elif code != new:
        sys.exit("Run toolkit/handstrich/export.py --sync after updating the catalog")

sync('--sync' in sys.argv)
if '--zip' in sys.argv:
    with zipfile.ZipFile(sys.argv[sys.argv.index('--zip')+1],'w',zipfile.ZIP_DEFLATED) as out:
        for name in ['index.json','catalog.json']:
            out.write(root/name,name)
        for key, svg in icons.items():
            out.writestr('svg/'+key+'.svg',svg)
