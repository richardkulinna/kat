"""Organize settings and editor tools, and animate their existing UI state changes."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f"Interface patch expected a single occurrence: {old[:105]!r}")
    return value.replace(old, new, 1)


def apply(header, bundle):
    start = header.index('<section id="toolkit-pref-panel-surface"')
    end = header.index('</section>', start)
    surface = header[start:end]
    motion = re.search(r'<label>Bewegung der Oberfläche <select name="motion">.*?</select></label>', surface)[0]
    surface = replace(surface, motion, '')
    icons = re.search(r'<label class="kit-setting-inline"><input name="monochrome"[^>]*>[^<]+</label>\s*<label class="kit-setting-inline"><input name="icons"[^>]*>[^<]+</label>', surface)[0]
    surface = replace(surface, icons, '')
    surface = replace(surface, '<legend>Oberfläche</legend>', '<legend>Darstellung</legend>')
    surface = replace(surface, '</fieldset><div class="kit-setting-links">', '''</fieldset>
    <fieldset><legend>Bewegung</legend>
      ''' + motion + '''
      <label class="kit-setting-inline"><input name="ambientMotion" type="checkbox" aria-describedby="toolkit-ambient-help"> Automatische Bewegung auf Übersichtsseiten</label>
      <p class="toolkit-interface-help" id="toolkit-ambient-help">Steuert die animierten Hintergründe und den automatischen Wechsel der Documents-Vorschau.</p>
    </fieldset>
    <fieldset><legend>Symbole</legend>
      ''' + icons + '''
    </fieldset>
    <fieldset><legend>Hilfe</legend><div class="kit-setting-links">''')
    surface = replace(surface, 'Oberfläche kennenlernen</button></div><fieldset>', 'Oberfläche kennenlernen</button></div></fieldset><fieldset>')
    header = header[:start] + surface + header[end:]
    start = header.index('<form id="toolkit-preferences-form">')
    end = header.index('</form>', start)
    form = header[start:end]
    form = replace(form, '<legend>Zoom</legend>', '<legend>Größe der Oberfläche</legend>')
    form = replace(form, '<legend>Dokumente</legend>', '<legend>Startansicht</legend>')
    form = replace(form, 'value="library">Lokal abgelegt', 'value="library">Lokal')
    form = replace(form, 'Zwischenablage-Schaltflächen in den Editoren anzeigen</label>', 'Zwischenablage-Schaltflächen in den Editoren anzeigen</label></fieldset>\n      <fieldset><legend>Tastatur</legend>')
    form = replace(form, 'Bei neuen Bildern ohne Quellenlink die Datei-Prüfsumme an Wikimedia Commons senden und eindeutige, kommerziell nutzbare Quellen übernehmen</label>',
                   '''Commons-Abgleich für neue Bilder</label>
        <p class="toolkit-interface-help" id="toolkit-commons-help">Bei Bildern ohne Quellenlink sendet das Toolkit die Datei-Prüfsumme an Wikimedia Commons. Es übernimmt eindeutige, kommerziell nutzbare Quellen.</p>''')
    form = replace(form, 'name="commonsLookup" type="checkbox"', 'name="commonsLookup" type="checkbox" aria-describedby="toolkit-commons-help"')
    form = re.sub(r'<input\b(?=[^>]*(?:name="(?:ambientMotion|monochrome|icons|clipboardButtons|commonsLookup|spellEnabled)"|id="toolkit-auto-save"))(?=[^>]*type="checkbox")([^>]*)>',
                  r'<input role="switch" class="toolkit-setting-switch"\1>', form)
    header = header[:start] + form + header[end:]
    css = (ROOT / 'toolkit-v040-interface.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + css + '</style>\n</head>')

    code = (ROOT / 'toolkit-v040-interface.js').read_text(encoding='utf-8')
    bundle = replace(bundle, 'function installToolkitSpeech() {', code + '\nfunction installToolkitSpeech() {')
    bundle = replace(bundle, '  parking.before(drawer);', '  parking.before(drawer);\n  const movement = toolkitAdvancedMovement(drawer, () => parking.append(options, speech));')
    bundle = replace(bundle, '    panel.hidden = true;\n    drawer.hidden = true;\n    workspace.removeAttribute("data-toolkit-advanced-viewport");\n    drawerLayout.unobserve(workspace);\n    parking.append(options, speech);',
                     '    movement.close(panel);\n    workspace.removeAttribute("data-toolkit-advanced-viewport");\n    drawerLayout.unobserve(workspace);')
    start = bundle.index('      options.replaceChildren();', bundle.index('toolkitAdvancedOpen = (nextArea'))
    end = bundle.index('      drawerBody.scrollTop = 0;', start)
    bundle = bundle[:start] + '''      toolkitMountAdvancedGroups(options, speech, area);
      panel.append(options);
      panel.hidden = false;
      movement.open(panel);
''' + bundle[end:]
    bundle = replace(bundle, 'const target = [...options.children].find(child => child.dataset.toolkitAdvancedOption === focusPanel);',
                     'const target = [...options.querySelectorAll("[data-toolkit-advanced-option]")].find(child => child.dataset.toolkitAdvancedOption === focusPanel);')
    bundle = replace(bundle, 'target?.querySelector("h3") ?? route.panel', 'target?.querySelector("h4") ?? route.panel')
    bundle = replace(bundle, '    routes.set(workspace, {ribbon, button, panel, workspace: viewport});',
                     '    viewport.classList.add("toolkit-advanced-surface");\n    routes.set(workspace, {ribbon, button, panel, workspace: viewport});')
    bundle = replace(bundle, 'clipboardButtons:false,uiZoom:"100",', 'clipboardButtons:false,uiZoom:"100",ambientMotion:true,')
    bundle = replace(bundle, 'function p(){f(),toolkitSpellConfigure(',
                     'function p(){f(),document.documentElement.dataset.toolkitAmbientMotion=i.ambientMotion===false?"off":"on",toolkitSpellConfigure(')
    bundle = replace(bundle, 'root.dataset.motion !== "reduce" && !unavailable;',
                     'root.dataset.motion !== "reduce" && root.dataset.toolkitAmbientMotion !== "off" && !unavailable;')
    bundle = replace(bundle, 'attributeFilter: ["data-motion", "data-theme"]',
                     'attributeFilter: ["data-motion", "data-theme", "data-toolkit-ambient-motion"]')
    bundle = replace(bundle, 'new MutationObserver(scheduleAdvance).observe(document.documentElement, {attributes: true, attributeFilter: ["data-motion"]});',
                     'new MutationObserver(scheduleAdvance).observe(document.documentElement, {attributes: true, attributeFilter: ["data-motion", "data-toolkit-ambient-motion"]});')
    bound = bundle.index('  function scheduleAdvance() {', bundle.index('function installToolkitHomeFeature('))
    following = bundle.index('\n  }', bound)
    schedule = bundle[bound:following]
    schedule = replace(schedule, 'const paused = offscreen || !toolkitHomeMotionAllowed(reduced)',
                       'const paused = offscreen || document.documentElement.dataset.toolkitAmbientMotion === "off" || !toolkitHomeMotionAllowed(reduced)')
    bundle = bundle[:bound] + schedule + bundle[following:]
    bundle = replace(bundle, 'transition = target.animate([{opacity: .62}, {opacity: 1}], {duration: 200, easing: "ease-out"});',
                     'transition = target.animate([{opacity: .85}, {opacity: 1}], {duration: 160, easing: "ease-out"});')
    return header, bundle
