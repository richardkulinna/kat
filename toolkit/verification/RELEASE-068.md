# Toolkit 0.68.0 · 12. Dezember 2026

## Änderungen und Reichweite

Toolkit ist der Einstieg. Documents öffnet die Dateiablage. Zuletzt verwendete Dateien berücksichtigen den letzten Zugriff. Ordner und Projekte sind in der Seitenleiste erreichbar. Nicht unterstützte Dateien bleiben als Projektdateien erhalten. Die Namensprüfung berücksichtigt Groß- und Kleinschreibung als gleichwertig und erzeugt beim Wiederherstellen im Konfliktfall einen nummerierten Namen. Sie benennt vorhandene Dubletten aus früheren Versionen nicht um. Die Vorschaubilder für Katalogdateien werden in IndexedDB gespeichert. Projektverknüpfungen und offene Dokumente verwenden einen flüchtigen Cache.

Entf, Rücktaste und Strg+Rücktaste verschieben ausgewählte Dokumente ohne Rückfrage in den Papierkorb. Beim endgültigen Löschen bleibt die Abfrage. Strg+Z, Strg+Y und Strg+Umschalt+Z ergänzen die Editorhistorien um lokale Dateiauswahl, Papierkorb, Wiederherstellung, Ordneränderungen und gespeicherte Einstellungen. Der Verlauf der Oberfläche gilt für diese Sitzung und enthält höchstens 100 Schritte. Texteingaben besitzen Vorrang. Nicht jede Aktion aller Anwendungen ist rückgängig zu machen. Externe Änderungen, dauerhafte Löschungen und bereits exportierte Dateien sind ausgenommen.

Die Einführungen öffnen echte Editoren in einer isolierten Sitzung mit flüchtigem Speicher. Die Übung kann dadurch beim Wechsel zusätzliche Ladezeit beanspruchen. Der Zoom der Dokumentansichten reicht von 25 bis 400 Prozent. Schreibanimationen überlagern die aktuelle Eingabe kurz, ohne das Dokument für den Effekt zu verändern. Textfelder erhalten eine Cursorbewegung. Der Wischeffekt ist auf unterstützte Textbereiche beschränkt. Eingabemethoden mit laufender Komposition, Mehrzeichen-Einfügungen und reduzierte Bewegung bleiben ausgenommen. Formatierungsfeedback deckt häufige Textbefehle ab. Die Scrollfläche hält den Verlauf unabhängig von der Position des Dokuments fest. Die CSS-Hintergrundfläche umfasst drei Ansichtsbreiten und -höhen.

Unter Windows erfordern die neuen Taskleisteneinträge und die Standardablage im Benutzerprofil das neue Setup. Die automatische Dateisicherung verwendet eine eigene Kopie. Bestehende Originale werden nicht überschrieben. Bei einer erkannten Fremdänderung stoppt das Schreiben. Im Browser erfordert das Schreiben in einen Ordner die Unterstützung der Verzeichnisauswahl und eine Freigabe. Andernfalls bleibt die lokale App-Ablage. Alte Clients mit Bridge 4 bekommen die Oberfläche direkt. Bridge 5 aus 0.66.0 und Hosts vor 0.59 benötigen das Setup.

## Messungen

Lokales Chromium unter Linux mit frischen Profilen. benchmark-tabs.py öffnet erst Write, dann Code und aktiviert die beiden Dokumente zehnmal abwechselnd. Gemessen wird bis zu einem weiteren Animationsframe nach sichtbarem Editor. Die Aktivierung erfolgt per DOM-Klick. Die gesonderte Prüfung mit echten Mausereignissen überprüft Fokus und Texteingabe. Werte in Millisekunden.

| Version | Write öffnen | Code öffnen | Tabwechsel Median | Bereich |
|---|---:|---:|---:|---:|
| 0.67.0 | 169 | 254 | 93,5 | 57–142 |
| 0.68.0 | 169 | 188 | 78 | 68–171 |

Die Zeit für den typischen Wechsel sank im Test um 16,6 Prozent. Der langsamste Wechsel dauerte länger. Jeweils ein Beispielaufruf pro Version ist eine Momentaufnahme. Für den Startvergleich wurden drei Durchläufe pro Version in wechselnder Reihenfolge gemessen. Die Tour wurde übersprungen. Beim Neuladen und nach Neustart wurden die Änderungen in beiden Dokumenten geprüft.

| Version | Erstaufruf | Neuladen | Nach Neustart | Erstaufruf inkl. Chromium |
|---|---:|---:|---:|---:|
| 0.63.0 | 1492 | 1743 | 2991 | 2013 |
| 0.67.0 | 1555 | 1994 | 3488 | 2038 |
| 0.68.0 | 1509 | 2013 | 1925 | 2023 |

Gegenüber 0.67.0 sank der Median beim Erstaufruf um 46 ms. Das Neuladen dauerte 19 ms länger. Der Neustart schwankte stark. Daraus lässt sich keine allgemeine Beschleunigung ableiten. Die App lädt weiterhin 18,67 MB HTML mit allen Editoren. Das 100-ms-Ziel bleibt offen. Die Rohwerte stehen in benchmark-068.jsonl und tabs-068.jsonl.

## Freigabe und Grenzen

Die von Richard für 0.68 freigegebene unabhängige Agentenprüfung der Web-App erfolgte vor dem Windows-Build. Der Prüfer testete alle neun Apps, Toolkit und Documents in Chromium mit 390 und 1366 Pixeln Breite. Die Korrekturen betreffen den Tab-Fokus, Rückgängig im Suchfeld, den wiederholten Dateinamen und die Breitenanpassung im mobilen Write-Rundgang. Navigation, Rundgang und Windows meldeten GPT-6.3 Astra mit mittlerer Prüftiefe. Die übrigen Rollen meldeten GPT-6. Die Rollen simulieren die jeweiligen Nutzerwege.

148 Node-Tests, elf Toolkit-Browsertests, Design-Prüfung und Website-Test mit eingebetteter Vorschau bestanden. Die Ordnerablage wurde in Chromium mit einem Testverzeichnis für alle neun Formate überprüft, die Windows-Schnittstelle simuliert. Das Setup enthält das geprüfte Archiv mit 98 Dateien. Das Delta von 0.67.0 rekonstruiert das exakte HTML. Ein 0.65.0-Client hat mit öffentlichem Manifest und simulierter Bridge 4 die direkte Aktualisierung ausgelöst.

Ein echter Windows-Kaltstart, Taskleiste, Mehrmonitorbetrieb und Installation des unsignierten Pakets bleiben ungeprüft. AC-01 und REVIEW-01 aus 0.66 bleiben offen. Die offenen Teile der Etappe Design und Marken stehen in ROADMAP.md. Rückfallversion ist 0.67.0.

- HTML SHA-256 787bb8d685525129e9da3a87f7335e172edc7fa09f41125927afcbec89a4a012
- Windows x64 SHA-256 5625677182499b23789a4b3d08791bc845a3eb61484c8263c3c6507be198c8de
