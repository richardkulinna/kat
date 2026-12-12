"""Connect the first-run tour to preferences and existing native file openers."""
from pathlib import Path

ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected tour anchor {old[:70]}")
        bundle = bundle.replace(old, new, 1)

    css = (ROOT / 'toolkit-v067-tour.css').read_text(encoding='utf-8')
    js = (ROOT / 'toolkit-v067-tour.js').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style media="screen">\n' + css + '\n</style></head>', 1)
    header = header.replace('>Oberfläche kennenlernen</button>', '>Einrichtung und App-Rundgang starten</button>')
    patch('function toolkitInstallSettingsLayout(settings, dirty) {',js+'\nfunction toolkitInstallSettingsLayout(settings, dirty) {')
    patch('    const tab = tabs[index];\n    if (!vertical())', '''    const tab = tabs[index];
    try { localStorage.setItem("kulinna-settings-tab",tab.id); } catch {}
    if (!vertical())''')
    patch('    select(Math.max(0, active));', '''    let saved;
    try { saved = localStorage.getItem("kulinna-settings-tab"); } catch {}
    const previous = tabs.findIndex(tab=>tab.id===saved&&!tab.hidden&&!tab.disabled);
    select(previous>=0?previous:Math.max(0,active));''')
    start = bundle.index('  const tour = e("guided-setup");')
    end = bundle.index('  tour.dispatchEvent(new Event("kulinna:surface-tour"));', start)
    end += len('  tour.dispatchEvent(new Event("kulinna:surface-tour"));')
    bundle = bundle[:start]+'''  toolkitStartTour(true);'''+bundle[end:]
    patch('toolkitInstallSettingsLayout(n, dirtySettings);','''toolkitInstallSettingsLayout(n, dirtySettings);
n.toolkitTourLayout = async layout => {
  const persist=()=>{
    const stored=JSON.parse(localStorage.getItem(zC))??i;
    const updated={...stored,appBar:{...stored.appBar,layout}};
    localStorage.setItem(zC,JSON.stringify(updated));
    i={...i,appBar:updated.appBar};
  };
  if(navigator.locks)await navigator.locks.request(zC,persist);
  else persist();
  n.dispatchEvent(new Event("kulinna:settings-saved"));
};''')
    return header, bundle
