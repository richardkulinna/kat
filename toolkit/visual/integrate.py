from pathlib import Path
import base64, json
root = Path(__file__).parent
def read(n):
    return (root / n).read_text(encoding="utf-8")
def icon(style,name):
    return 'data:image/svg+xml;base64,'+base64.b64encode((root.parent/'app-icons'/style/(name+'.svg')).read_bytes()).decode()
def apply(header,bundle,tail):
    if 'data-toolkit-website-preview' not in bundle or bundle.count('const toolkitWebsiteSamples = {')!=1:
        raise ValueError('Visual Update requires the complete editor bundle')
    bundle=bundle.replace('documents:"open",motion:"system",appIconStyle:null','documents:"open",motion:"full",appIconStyle:null')
    bundle=bundle.replace('const toolkitWebsiteSamples = {',read('launch.js')+'\n'+read('examples.js')+'\nconst toolkitWebsiteSamples = {')
    names='documents write present data design motion pdf code references rechnungen'.split()
    variants={style:[icon(style,n) for n in names] for style in ('glass','original','symbols')}
    assets='window.ktVisualIcons='+json.dumps(variants)+';window.ktLogo='+json.dumps({style:icon(style,'kulinna-toolkit') for style in variants})+';'
    css='\n'.join(read(n+'.css') for n in 'editors at nocturne ribbon scenes writer visual autosave glass forms interaction'.split())
    for name in ("toolbar", "intro", "glass"):
        css += "\n" + (root.parent / f"toolkit-v083-{name}.css").read_text(encoding="utf-8")
    for name in ("motion","preview","ui"):
        css += "\n" + (root.parent / f"toolkit-v084-{name}.css").read_text(encoding="utf-8")
    shell = (root.parent/'src/compiled/shell.js').read_text(encoding='utf-8')
    js=shell+';'+ '\n;'.join(read(n+'.js') for n in 'covers scenes at nocturne ribbon writer visual navigation forms interaction'.split())
    i=tail.rindex('</body>')
    tail=tail[:i]+'''<style media="print">#at-rail,#at-covers,#at-samples,#at-actions,#at-bar,#at-tools,#kt-peek{display:none!important}</style>
<style id="kt-screen" media="not all">'''+css+'''</style><script>
if(!document.documentElement.hasAttribute('data-toolkit-website-preview') || document.documentElement.hasAttribute('data-portal-visuals')) {
document.getElementById("kt-screen").media="screen";
'''+assets+js+'\n}</script>'+tail[i:]
    return header,bundle,tail
