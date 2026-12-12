"""Install the public template, app deep links and the optional Windows tip."""

from pathlib import Path

ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Website experience expected one anchor: {old[:100]!r}')
    return source.replace(old,new,1)


def apply(header,bundle):
    start = bundle.index('function DCt(t){let e=mhe(t),')
    end = bundle.index('var ICt=',start)
    bundle = bundle[:start] + 'function DCt(t){return toolkitProjectWebsiteTemplate(t)}' + bundle[end:]
    marker = 'installToolkitOverviewScenes();'
    code = (ROOT / 'toolkit-v057-web-experience.js').read_text(encoding='utf-8')
    bundle = replace(bundle,marker,marker+'\n'+code+'\n')
    bundle = replace(bundle,'workspaceLight:true,','workspaceLight:true,windowsTip:true,')
    setting = 'Lichtverlauf außerhalb von Code anzeigen\n      </label>'
    header = replace(header,setting,setting+'''
      <label class="kit-setting-inline">
        <input role="switch" class="toolkit-setting-switch" name="windowsTip" type="checkbox">
        Im Windows-Browser an die Desktop-App erinnern
      </label>''')
    style = (ROOT / 'toolkit-v057-web-experience.css').read_text(encoding='utf-8')
    header = replace(header,'</head>','<style>\n'+style+'\n</style>\n</head>')
    return header,bundle
