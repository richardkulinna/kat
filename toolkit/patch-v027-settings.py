"""Give Toolkit preferences named sections and persist the clipboard toolbar preference."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    start = header.index('<form id="toolkit-preferences-form">')
    end = header.index('</form>', start)
    form = header[start:end]
    first_field = form.index('<fieldset>')
    action_start = form.index('<div class="dialog-actions">')
    fields = re.findall(r'(<fieldset[^>]*>\s*<legend>([^<]+)</legend>[\s\S]*?</fieldset>)', form)
    by_legend = {legend: markup for markup, legend in fields}
    standards = re.search(r'<button[^>]+id="toolkit-preferences-standards".*?</button>', form)[0]
    shortcuts = re.search(r'<button[^>]+data-open-shortcuts.*?</button>', form)[0]
    tour = re.search(r'<button[^>]+id="toolkit-preferences-tour".*?</button>', form)[0]
    surface_zoom = '''<fieldset><legend>Zoom</legend>
      <label for="toolkit-ui-zoom">Größe der Bedienoberfläche</label>
      <div class="toolkit-ui-zoom-row">
        <select id="toolkit-ui-zoom" name="uiZoom">
          <option value="90">90 %</option><option value="100">100 %</option>
          <option value="110">110 %</option><option value="125">125 %</option>
          <option value="150">150 %</option>
        </select>
        <button id="toolkit-ui-zoom-reset" type="button" data-ui-icon="rotate-ccw">Auf 100 % zurücksetzen</button>
      </div>
    </fieldset>'''
    tour = re.sub(r'>[^<]+</button>$', '>Oberfläche kennenlernen</button>', tour)
    tour = '<div class="kit-setting-links">' + tour + '</div>'
    edit = '''<fieldset><legend>Zwischenablage</legend>
      <label class="kit-setting-inline"><input name="clipboardButtons" type="checkbox"> Zwischenablage-Schaltflächen in den Editoren anzeigen</label>
      <div class="kit-setting-links">''' + shortcuts + '</div></fieldset>'
    sections = [
        ('surface', 'Oberfläche', by_legend['Oberfläche'] + surface_zoom + tour + by_legend['App-Leiste']),
        ('edit', 'Bearbeiten', edit),
        ('files', 'Dokumente', by_legend['Dokumente']),
        ('standards', 'Standards', by_legend['Bildquellen'] + '<div class="kit-setting-links">' + standards + '</div>'),
        ('account', 'Konto und Updates', by_legend['Konto'] + by_legend['Softwareupdates']),
    ]
    buttons = []
    panels = []
    for index, (key, label, content) in enumerate(sections):
        tab = f'toolkit-pref-tab-{key}'
        panel = f'toolkit-pref-panel-{key}'
        current = 'false' if index else 'true'
        tab_stop = ' tabindex="-1"' if index else ''
        hidden = ' hidden' if index else ''
        buttons.append(f'<button type="button" id="{tab}" role="tab" aria-controls="{panel}" aria-selected="{current}"{tab_stop} data-toolkit-no-icon>{label}</button>')
        panels.append(f'<section id="{panel}" role="tabpanel" aria-labelledby="{tab}"{hidden}>{content}</section>')
    navigation = '<div id="toolkit-pref-tabs" class="suite-tabs" role="tablist" aria-label="Einstellungsbereiche">' + ''.join(buttons) + '</div>'
    form = form[:first_field] + navigation + ''.join(panels) + form[action_start:]
    header = header[:start] + form + header[end:]
    header, count = re.subn(r'<button[^>]+id="home-tour-open"[^>]*>.*?</button>\s*', '', header, count=1)
    if count != 1:
        raise ValueError('Missing Documents tour launcher')
    def rewrite(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Settings binding changed: {old[:90]}')
        bundle = bundle.replace(old, new, 1)
    rewrite('s=a("home-tour-open"),l=a("guided-setup")', 'l=a("guided-setup")')
    rewrite('a("home-tour-caption").textContent=r.done?"Rundgang erneut starten":r.step||r.draftName?"Rundgang fortsetzen":"Rundgang starten";', '')
    rewrite('l.close(),t("home",{focus:!1}),s.focus({preventScroll:!0}))}s.addEventListener("click",async()=>{',
            'l.close("paused"),t("home",{focus:!1}))}l.addEventListener("kulinna:surface-tour",async()=>{')
    header = header.replace('</style>', (ROOT / 'toolkit-v027-settings.css').read_text() + '\n</style>', 1)
    bundle = bundle.replace('monochrome:!1,commonsLookup:!1};function wct', 'monochrome:!1,commonsLookup:!1,clipboardButtons:false,uiZoom:"100"};function wct', 1)
    bundle = bundle.replace('gct(),hOe();let r=e("toolkit-preferences-form")', 'gct(),hOe(),yd(e("toolkit-pref-tabs"));let r=e("toolkit-preferences-form")', 1)
    bundle = bundle.replace('document.body.dataset.commonsLookup=i.commonsLookup===!0?', 'document.body.dataset.clipboardButtons=i.clipboardButtons===true?"show":"hide",document.body.dataset.commonsLookup=i.commonsLookup===!0?', 1)
    rewrite('i={...HY,...i};let d=', '''i={...HY,...i};
    const scaleChoices = [...e("toolkit-ui-zoom").options].map(option => option.value);
    const validZoom = () => scaleChoices.includes(i.uiZoom) ? i.uiZoom : "100";
    i.uiZoom = validZoom();
    e("toolkit-ui-zoom-reset").onclick = () => { e("toolkit-ui-zoom").value = "100"; };
    let d=''')
    rewrite('function p(){f(),document.body.dataset.clipboardButtons',
            'function p(){f(),document.documentElement.style.setProperty("--toolkit-interface-scale", Number(validZoom()) / 100),document.body.dataset.clipboardButtons')
    rewrite('let d=8;o.style.left=Math.max(d,Math.min(t,innerWidth-o.offsetWidth-d))+"px",o.style.top=Math.max(d,Math.min(e,innerHeight-o.offsetHeight-d))+"px",o.style.setProperty("--popup-origin",t-o.offsetLeft+"px "+(e-o.offsetTop)+"px"),JU=u',
            """const scale = toolkitInterfaceScale(), edge = 8;
    t /= scale; e /= scale;
    o.style.left = Math.max(edge, Math.min(t, innerWidth / scale - o.offsetWidth - edge)) + "px";
    o.style.top = Math.max(edge, Math.min(e, innerHeight / scale - o.offsetHeight - edge)) + "px";
    o.style.setProperty("--popup-origin", t - o.offsetLeft + "px " + (e - o.offsetTop) + "px"); JU=u""")
    rewrite('let o=e.getBoundingClientRect(),a=t.offsetWidth,s=Math.max(6,Math.min(o.right-a+20,innerWidth-a-6)),l=Math.max(6,Math.min(o.bottom+7,innerHeight-t.offsetHeight-6));',
            'let o=toolkitInterfaceRect(e),scale=toolkitInterfaceScale(),a=t.offsetWidth,s=Math.max(6,Math.min(o.right-a+20,innerWidth/scale-a-6)),l=Math.max(6,Math.min(o.bottom+7,innerHeight/scale-t.offsetHeight-6));')
    return header, bundle
