from pathlib import Path


def apply(header, bundle):
    marker = '<div class="present-command-group slides-motion-presets" data-caption="Animation"'
    anchor = 'function lTt(){I3=DNe('
    if header.count(marker) != 1 or bundle.count(anchor) != 1:
        raise ValueError('Present 0.85: ribbon or motion controller missing')
    group = '''<div class="present-command-group" data-caption="Ganze Folie" role="group" aria-label="Ganze Folie">
        <select id="slides-whole-preset" aria-label="Animationsvorlage für die ganze Folie" title="Ersetzt die Eingänge dieser Folie von oben nach unten, bei gleicher Höhe von links nach rechts">
          <option value="" disabled selected>Ganze Folie</option>
          <option value="fade">Einblenden</option>
          <option value="rise">Aufsteigen</option>
          <option value="story">Buchstaben &amp; Bilder</option>
          <option value="click">Klick für Klick</option>
          <option value="none">Eingänge entfernen</option>
        </select>
      </div>
      '''
    js = Path(__file__).with_name('toolkit-v085-presets.js').read_text()
    return header.replace(marker, group + marker), bundle.replace(anchor, js + '\n' + anchor)
