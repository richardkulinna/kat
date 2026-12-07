"""Add keyboard-accessible search across the existing settings form."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Unexpected settings search anchor: {old[:90]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    anchor = '<div id="toolkit-pref-tabs"'
    header = replace(header, anchor, '''<div class="toolkit-settings-search" role="search" aria-label="Einstellungen durchsuchen">
      <span data-ui-icon="search" aria-hidden="true"></span>
      <input id="toolkit-settings-search" type="search" placeholder="Einstellungen durchsuchen" aria-label="Einstellungen durchsuchen" aria-controls="toolkit-settings-results" autocomplete="off">
    </div>
    <section id="toolkit-settings-results" aria-label="Suchergebnisse" hidden>
      <p role="status"></p><ul></ul>
    </section>
    ''' + anchor)
    header = replace(header, '</head>', '''<style>
.toolkit-settings-search { display: flex; align-items: center; gap: .55rem; margin-block-start: .2rem; }
.toolkit-settings-search > span { flex: 0 0 auto; display: grid; place-items: center; }
.toolkit-settings-search svg { inline-size: 1.15rem; block-size: 1.15rem; color: var(--studio-muted); }
#toolkit-settings-search { min-inline-size: 0; inline-size: min(100%, 33rem); }
#toolkit-settings-results p { color: var(--studio-muted); font-size: .85rem; margin: 0 0 .4rem; }
#toolkit-settings-results ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .2rem; max-block-size: min(27rem, 55vh); overflow: auto; }
#toolkit-settings-results button { inline-size: 100%; display: flex; align-items: center; justify-content: flex-start; gap: .45rem; text-align: start; white-space: normal; }
#toolkit-settings-results small { margin-inline-start: auto; color: var(--studio-muted); }
#toolkit-preferences[data-toolkit-settings-searching] form > [role=tabpanel] { display: none; }
</style>
</head>''')
    anchor = 'function wct({goHome:t,view,restore})'
    source = (ROOT / 'toolkit-v039-settings-search.js').read_text(encoding="utf-8")
    bundle = replace(bundle, anchor, source + "\n" + anchor)
    anchor = 'const homeOptionButton = e("home-settings-open");'
    bundle = replace(bundle, anchor, anchor + "\nconst settingsSearch = toolkitInstallSettingsSearch(n);")
    bundle = replace(bundle, '  n.hidden = true;\n  toolkitSettingsNavigation = undefined;',
                     '  n.hidden = true;\n  settingsSearch.clear();\n  toolkitSettingsNavigation = undefined;')
    bundle = replace(bundle, '  event.stopImmediatePropagation();\n  requestSettingsClose();',
                     '  event.stopImmediatePropagation();\n  if (!settingsSearch.dismiss()) requestSettingsClose();')
    return header, bundle
