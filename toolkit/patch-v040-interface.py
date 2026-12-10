"""Organize settings and editor tools, and animate their existing UI state changes."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def replace(value, old, new):
    if value.count(old) != 1:
        raise ValueError(f"Interface patch expected a single occurrence: {old[:105]!r}")
    return value.replace(old, new, 1)


def segment(form, name, caption, titles):
    old = re.search(r'<label>[^<]+<select name="' + name + r'">(.*?)</select></label>', form)
    options = re.findall(r'<option value="([^"]+)">[^<]+</option>', old[1])
    choices = ''.join(f'<label><input type="radio" name="{name}" value="{value}"><span>{title}</span></label>'
                      for value, title in zip(options, titles, strict=True))
    control = f'''<div class="toolkit-setting-segments">
        <span id="toolkit-setting-label-{name}">{caption}</span>
        <div role="group" aria-labelledby="toolkit-setting-label-{name}">{choices}</div>
      </div>'''
    return replace(form, old[0], control)


def slider(form, control_id, caption, stops, default, *, named=False, legacy=False):
    select = re.search(r'<select id="' + control_id + r'"[^>]*>\s*.*?</select>', form, flags=re.DOTALL)
    options = [(value, label) for value, label in re.findall(r'<option value="([^"]+)">([^<]+)</option>', select[0]) if value != '0']
    ticks = ''.join(f'<span data-setting-value="{value}" data-setting-text="{label}" style="--toolkit-tick-position: {position / (len(options)-1):.2%}">{tick}</span>'
                    for position, ((value, label), tick) in enumerate(zip(options, stops, strict=True)))
    dots = ''.join(f'<i class="toolkit-setting-slider-dot" style="--toolkit-tick-position: {position / (len(options)-1):.2%}"></i>'
                   for position in range(len(options)))
    index = [value for value, _ in options].index(default)
    use_name = ' name="uiZoom"' if named else ''
    previous_setting = f'''<p id="{control_id}-legacy" class="toolkit-interface-help" data-setting-legacy hidden>Automatische Sicherungen sind bisher ausgeschaltet. Wähle ein Intervall, um sie einzuschalten.</p>
        <button type="button" data-setting-enable data-ui-icon="clock" hidden>Stündliches Sichern einstellen</button>''' if legacy else ''
    reset = '' if named else f'<button type="button" data-setting-reset data-ui-icon="rotate-ccw" aria-label="{caption} zurücksetzen" title="{caption} zurücksetzen" disabled></button>'
    markup = f'''<div class="toolkit-setting-slider">
        <div class="toolkit-setting-slider-label"><label for="{control_id}">{caption}</label><div class="toolkit-setting-slider-current"><span id="{control_id}-current" aria-hidden="true">{options[index][1]}</span>{reset}</div></div>
        <div class="toolkit-setting-slider-track">
          <div class="toolkit-setting-slider-rail" aria-hidden="true"><span class="toolkit-setting-slider-fill"></span>{dots}<span class="toolkit-setting-slider-thumb"></span></div>
          <input id="{control_id}" type="range" min="0" max="{len(options) - 1}" step="1" value="{index}" data-toolkit-setting-range aria-valuetext="{options[index][1]}">
        </div>
        <div class="toolkit-setting-slider-ticks" aria-hidden="true">{ticks}</div>
        <input type="hidden" value="{default}" data-setting-value-field{use_name}>
        {previous_setting}
      </div>'''
    anchor = select[0] if named else f'<label>{caption} {select[0]}</label>'
    if named:
        anchor = f'<label for="{control_id}">{caption}</label>\n      <div class="toolkit-ui-zoom-row">\n        {select[0]}'
        markup = f'<div class="toolkit-ui-zoom-row">{markup}'
    return replace(form, anchor, markup)


def settings_layout(form):
    search = re.search(r'<div class="toolkit-settings-search".*?</div>', form, flags=re.DOTALL)[0]
    clear = '''<button type="button" class="toolkit-icon-only" id="toolkit-settings-clear" data-ui-icon="x" aria-label="Suche löschen" title="Suche löschen" hidden></button>'''
    form = replace(form, search, '')
    form = replace(form, '<button id="toolkit-settings-close"', search.replace('</div>', clear + '</div>') + '\n        <button id="toolkit-settings-close"')
    form = replace(form, '<section id="toolkit-settings-results" aria-label="Suchergebnisse" hidden>',
                   '<section id="toolkit-settings-results" aria-labelledby="toolkit-settings-result-title" hidden>\n      <h2 class="toolkit-settings-section-title" id="toolkit-settings-result-title">Suchergebnisse</h2>')
    form = replace(form, '<div class="dialog-actions">',
                   '<div class="dialog-actions">\n        <p id="toolkit-settings-save-status" role="status" aria-atomic="true"></p>')

    sections = {'surface': 'monitor', 'edit': 'keyboard', 'files': 'folder-open', 'standards': 'palette', 'account': 'user-round'}
    for key, icon in sections.items():
        tab = re.search(r'<button[^>]*id="toolkit-pref-tab-' + key + r'"[^>]*>([^<]+)</button>', form)
        text = tab[1]
        form = replace(form, tab[0], tab[0].replace('>' + text, f'><span class="toolkit-settings-nav-icon" data-ui-icon="{icon}" aria-hidden="true"></span><span>{text}</span>'))
        panel = re.search(r'<section id="toolkit-pref-panel-' + key + r'"[^>]*>', form)[0]
        form = replace(form, panel, panel + f'<h2 class="toolkit-settings-section-title">{text}</h2>')

    form = re.sub(r'(<label for="[^"]+">[^<]+</label>\s*<select[^>]*>.*?</select>)',
                  r'<div class="toolkit-settings-select-row">\1</div>', form, flags=re.DOTALL)
    form = re.sub(r'(<fieldset[^>]*>\s*<legend>[^<]+</legend>)(.*?)(</fieldset>)',
                  r'\1<div class="toolkit-settings-group-rows">\2</div>\3', form, flags=re.DOTALL)
    return form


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
    form = replace(form, '<legend>Dokumente</legend>', '<legend>Startansicht</legend>')
    form = replace(form, 'value="library">Lokal abgelegt', 'value="library">Lokal')
    form = replace(form, 'Zwischenablage-Schaltflächen in den Editoren anzeigen</label>', 'Zwischenablage-Schaltflächen in den Editoren anzeigen</label></fieldset>\n      <fieldset><legend>Tastatur</legend>')
    form = replace(form, 'Bei neuen Bildern ohne Quellenlink die Datei-Prüfsumme an Wikimedia Commons senden und eindeutige, kommerziell nutzbare Quellen übernehmen</label>',
                   '''Commons-Abgleich für neue Bilder</label>
        <p class="toolkit-interface-help" id="toolkit-commons-help">Bei Bildern ohne Quellenlink sendet das Toolkit die Datei-Prüfsumme an Wikimedia Commons. Es übernimmt eindeutige, kommerziell nutzbare Quellen.</p>''')
    form = replace(form, 'name="commonsLookup" type="checkbox"', 'name="commonsLookup" type="checkbox" aria-describedby="toolkit-commons-help"')
    form = re.sub(r'<input\b(?=[^>]*(?:name="(?:ambientMotion|monochrome|icons|clipboardButtons|commonsLookup|spellEnabled|spellDuplicates)"|id="toolkit-auto-save"))(?=[^>]*type="checkbox")([^>]*)>',
                  r'<input role="switch" class="toolkit-setting-switch"\1>', form)
    form = segment(form, 'theme', 'Farbschema', ('System', 'Hell', 'Dunkel'))
    form = segment(form, 'density', 'Platz in Werkzeugleisten', ('Normal', 'Kompakt'))
    form = segment(form, 'motion', 'Bewegung der Oberfläche', ('System', 'Reduziert', 'Voll'))
    form = segment(form, 'docs', 'Beim Start anzeigen', ('Geöffnete Dokumente', 'Lokal'))
    form = slider(form, 'toolkit-ui-zoom', 'Größe der Bedienoberfläche', ('90 %', '100 %', '110 %', '125 %', '150 %'), '100', named=True)
    form = slider(form, 'toolkit-auto-save', 'Änderungen automatisch speichern', ('Aus', 'Ein'), 'on')
    form = replace(form, '<input id="toolkit-auto-save" type=', '<input id="toolkit-auto-save" aria-describedby="toolkit-autosave-help" type=')
    form = slider(form, 'toolkit-backup-interval', 'Sicherungsintervall', ('5 Min.', '15 Min.', '1 Std.', '6 Std.', '1 Tag'), '60', legacy=True)
    form = slider(form, 'toolkit-backup-retention', 'Versionen aufbewahren', ('1 Tag', '7 Tage', '30 Tage'), '7')
    header = header[:start] + settings_layout(form) + header[end:]
    css = (ROOT / 'toolkit-v040-interface.css').read_text(encoding='utf-8')
    css += '\n' + (ROOT / 'toolkit-v043-settings.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + css + '</style>\n</head>')

    code = (ROOT / 'toolkit-v040-interface.js').read_text(encoding='utf-8')
    code += '\n' + (ROOT / 'toolkit-v043-settings.js').read_text(encoding='utf-8')
    bundle = replace(bundle, 'function installToolkitSpeech() {', code + '\nfunction installToolkitSpeech() {')
    bundle = replace(bundle, ',yd(e("toolkit-pref-tabs"))', '')
    bundle = replace(bundle, 'const requestExit = toolkitMenuExit({dirty:dirtySettings,save:saveSettings,name:()=>"Einstellungen"});',
                     'toolkitInstallSettingsLayout(n, dirtySettings);\nconst requestExit = toolkitMenuExit({dirty:dirtySettings,save:saveSettings,name:()=>"Einstellungen"});')
    bundle = replace(bundle, '''  const interval = va("toolkit-backup-interval");
  const retention = va("toolkit-backup-retention");''', '''  const interval = toolkitDiscreteSetting(va("toolkit-backup-interval"));
  const retention = toolkitDiscreteSetting(va("toolkit-backup-retention"));''')
    bundle = replace(bundle, '''    interval.value = original.interval;
    retention.value = original.retention;''', '''    interval.set(original.interval);
    retention.set(original.retention);''')
    bundle = replace(bundle, '      await toolkitDocumentVersions.configure(values());',
                     '''      const changed = Object.fromEntries(Object.entries(values()).filter(([key, value]) => value !== original[key]));
      await toolkitDocumentVersions.configure(changed);''')
    bundle = replace(bundle, 'const scaleChoices = [...e("toolkit-ui-zoom").options].map(option => option.value);',
                     'const zoomSetting = toolkitDiscreteSetting(e("toolkit-ui-zoom"));\n    const scaleChoices = zoomSetting.choices;')
    bundle = replace(bundle, 'e("toolkit-ui-zoom").value = "100";', 'zoomSetting.set("100");')
    bundle = replace(bundle, 'b.type==="checkbox"?b.checked=w:b.value=w}',
                     'g==="uiZoom"?zoomSetting.set(w):b.type==="checkbox"?b.checked=w:b.value=w}')
    bundle = replace(bundle, '  n.hidden = true;\n  settingsSearch.clear();',
                     '  n.inert = true;\n  n.style.setProperty("--toolkit-settings-exit-top", `${priorScrollTop - homeWorkspace.scrollTop}px`);\n  n.hidden = true;\n  settingsSearch.clear();')
    bundle = replace(bundle, '  homeContent.hidden = true;\n  n.hidden = false;',
                     '  homeContent.hidden = true;\n  n.inert = false;\n  n.hidden = false;')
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
                     '''if (target.id === "toolkit-preferences") return;
    transition = target.animate([{opacity: .76, translate: "0 4px"}, {opacity: 1, translate: "0 0"}],
      {duration: 200, easing: "cubic-bezier(.22, 1, .36, 1)"});''')
    return header, bundle
