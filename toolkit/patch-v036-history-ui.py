"""Expose document version settings and a local comparison and restore dialog."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Version history anchor differs: {old[:105]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    style = (ROOT / 'toolkit-v036-history-ui.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', f'<style>\n{style}</style>\n</head>')
    anchor = '<fieldset id="toolkit-native-file-types" hidden>'
    header = replace(header, anchor, '''<fieldset id="toolkit-version-preferences">
        <legend>Speichern und Versionsverlauf</legend>
        <label>Änderungen automatisch speichern <select id="toolkit-auto-save"><option value="off">Aus</option><option value="on">Ein</option></select></label>
        <p id="toolkit-autosave-help" class="toolkit-interface-help">Sichert den Arbeitsstand im Toolkit und erstellt Versionen im gewählten Intervall. Mit „Arbeitsstand sichern“ kannst du jederzeit selbst eine Version anlegen.</p>
        <label>Sicherungsintervall <select id="toolkit-backup-interval"><option value="5">Alle 5 Minuten</option><option value="15">Alle 15 Minuten</option><option value="60">Jede Stunde</option><option value="360">Alle 6 Stunden</option><option value="1440">Einmal täglich</option><option value="0">Nie</option></select></label>
        <label>Versionen aufbewahren <select id="toolkit-backup-retention"><option value="1">1 Tag</option><option value="7">7 Tage</option><option value="30">30 Tage</option></select></label>
      </fieldset>
      ''' + anchor)
    anchor = '  <section id="home-workspace"'
    header = replace(header, anchor, '''  <dialog id="toolkit-version-dialog" class="toolkit-dialog" aria-labelledby="toolkit-version-title">
    <header class="toolkit-version-heading">
      <h2 id="toolkit-version-title">Versionsverlauf</h2>
      <button type="button" id="toolkit-version-close" class="toolkit-icon-only" data-ui-icon="x" aria-label="Versionsverlauf schließen" title="Versionsverlauf schließen"></button>
    </header>
    <div class="toolkit-version-document" id="toolkit-version-document"></div>
    <label id="toolkit-version-select-label" hidden>Sicherung <select id="toolkit-version-select"></select></label>
    <p id="toolkit-version-status" role="status" aria-live="polite"></p>
    <div id="toolkit-version-comparison" hidden>
      <ul class="toolkit-version-legend" aria-label="Änderungen gegenüber der geöffneten Fassung">
        <li data-version-change="removed"><span aria-hidden="true">−</span> <b data-count="removed">0</b> entfällt</li>
        <li data-version-change="added"><span aria-hidden="true">+</span> <b data-count="added">0</b> kehrt zurück</li>
        <li data-version-change="moved"><span aria-hidden="true">↔</span> <b data-count="moved">0</b> verschoben</li>
      </ul>
      <ol id="toolkit-version-changes" aria-label="Unterschiede"></ol>
    </div>
    <div class="dialog-actions">
      <button type="button" id="toolkit-version-restore" class="primary" data-ui-icon="rotate-ccw" disabled>Version wiederherstellen</button>
    </div>
  </dialog>

''' + anchor)
    code = (ROOT / 'toolkit-v036-history-ui.js').read_text(encoding='utf-8')
    bundle = replace(bundle, 'function wct({goHome:t,view,restore}){', code + '\nfunction wct({goHome:t,view,restore}){')
    bundle = replace(bundle, r'w.close&&{icon:"x",label:"Schlie\xDFen",action:k}].filter(Boolean).concat(y.length?',
                     r'w.close&&{icon:"x",label:"Schlie\xDFen",action:k},toolkitForceDocumentItem(w.record,m,t),toolkitDocumentHistoryItem(w.record,m)].filter(Boolean).concat(y.length?')
    palette = 'f(document.getElementById("toolkit-options"),"einstellungen darstellung bewegung","Toolkit"),'
    bundle = replace(bundle, palette, palette +
                     'toolkitVersionActiveDocument()&&{label:"Arbeitsstand sichern",icon:"save",category:k,terms:"version backup sicherung snapshot",run:toolkitSaveManualVersion},'
                     'toolkitVersionActiveDocument()&&{label:"Versionsverlauf",icon:"history",category:k,terms:"sicherung backup version dokument",run:()=>toolkitOpenDocumentHistory?.(undefined,document.getElementById("toolkit-commands"))},')
    bundle = replace(bundle, 'let r=e("toolkit-preferences-form"),i,o,a,s=Object.keys(HY);',
                     'let r=e("toolkit-preferences-form"),i,o,a,s=Object.keys(HY);const versionPreferences=toolkitVersionPreferences(n);toolkitVersionHistoryUi();')
    bundle = replace(bundle, '|| Boolean(n.toolkitAppLayoutDraft?.());',
                     '|| Boolean(n.toolkitAppLayoutDraft?.()) || versionPreferences.changed();')
    bundle = replace(bundle, '    a={...i};\n    n.dispatchEvent(new Event("kulinna:settings-saved"));',
                     '''    try { await versionPreferences.save(); }
    catch { e4("Die Einstellungen für den Versionsverlauf konnten nicht gespeichert werden."); return false; }
    a={...i};
    n.dispatchEvent(new Event("kulinna:settings-saved"));''')
    return header, bundle
