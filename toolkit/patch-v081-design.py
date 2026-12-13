"""Refine existing workspaces without changing their document data or handlers."""
from pathlib import Path


def apply(header, bundle):
    style = Path(__file__).with_name("toolkit-v081-workspaces.css").read_text(encoding="utf-8")
    if header.count("</head>") != 1:
        raise ValueError("Missing or repeated document head")
    for old, new in [
        ('<label>Quelle<select name="source">', '<div class="flow-source81"><label>Quelle<select name="source">'),
        ('<option value="json">JSON</option></select></label>\n      <label>Text<textarea rows="7" name="text"',
         '<option value="json">JSON</option></select></label></div>\n      <label>Text<textarea rows="5" name="text"'),
        ("Die Verarbeitung läuft lokal und kostenlos. Es werden keine Daten versendet und keine Originale geändert. Änderungen setzen die Freigabe zurück.",
         "Lokal und kostenlos. Keine Daten werden versendet, Originale bleiben unverändert. Nach Änderungen bitte erneut freigeben."),
        ("Vom Beispiel zur eigenen Datei", "So testest du deinen Ablauf"),
        ("Wähle einen Ablauf und setze das Beispiel ein. Gib die Vorschau frei und prüfe das Ergebnis hier, bevor du eigene Daten verwendest.",
         "Klicke auf „Beispiel einsetzen“, erlaube die Verarbeitung und wähle „Vorschau erstellen“. Hier kannst du das Ergebnis vor dem Download prüfen."),
        ('title="Rückgängig (Strg+Z)">↶ Rückgängig', 'aria-label="Rückgängig" title="Rückgängig (Strg+Z)">↶'),
        ('title="Wiederholen (Strg+Y)">↷ Wiederholen', 'aria-label="Wiederholen" title="Wiederholen (Strg+Y)">↷'),
    ]:
        if bundle.count(old) != 1:
            raise ValueError("Unexpected workspace anchor " + old[:65])
        bundle = bundle.replace(old, new)
    return header.replace("</head>", "<style>\n" + style + "\n</style>\n</head>"), bundle
