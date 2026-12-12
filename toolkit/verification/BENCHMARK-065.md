# Toolkit 0.65.0 im Vergleich mit 0.64.0

Am 12. Dezember 2026 liefen beide HTML-Dateien über localhost in Chromium 156 unter Linux bei 1440 × 940 Pixeln. Je Version gab es zwei Durchläufe, zuerst 0.65 / 0.64, danach 0.64 / 0.65. Die Tabelle zeigt Mediane. Die geringe Stichprobe und wechselnde Cloud-Auslastung begrenzen die Aussagekraft.

| Messpunkt | 0.64.0 | 0.65.0 |
| --- | ---: | ---: |
| Leeres Profil ab Navigation | 1645,5 ms | 1579 ms |
| Leeres Profil samt Browserstart | 2169,5 ms | 2081,5 ms |
| Neu laden mit zwei bearbeiteten Dokumenten | 1982 ms | 1993,5 ms |
| Wiederöffnen im neuen Prozess ab Navigation | 3681,5 ms | 3236,5 ms |
| Wiederöffnen samt Browserstart | 4192,5 ms | 3785 ms |
| JS-Heap beim ersten Start | 18,54 MiB | 18,54 MiB |
| JS-Heap nach Neuladen | 20,16 MiB | 20,02 MiB |
| JS-Heap nach erneutem Start | 19,94 MiB | 19,80 MiB |
| DOM-Elemente beim ersten Start | 11746 | 11723 |
| DOM-Elemente nach erneutem Start | 12302 | 12219 |

Playwright wartete auf das Ende der Startansicht, die Seitenleiste, geladene Schriften, dekodierte sichtbare Bilder und zwei Animationsframes. Nach jeder Messung erfasste Chromium den belegten JavaScript-Heap nach Speicherbereinigung. Der Gesamtverbrauch von Browser und Betriebssystem bleibt offen.

In Write und Code wurde jeweils ein eindeutiger Text eingefügt. Nach zwei Sekunden folgten Neuladen, Verlassen der Seite über eine leere Seite, Beenden des Browsers und Start eines neuen Prozesses mit demselben Profil. In allen vier Durchläufen blieben beide Texte, Tab-IDs und Reihenfolge erhalten. Es gab keine JavaScript-Ausnahmen oder defekten sichtbaren Bilder. Unbearbeitete Beispiele fallen in 0.65.0 aus der Wiederherstellung und zählen hier deshalb nicht.

In einem separaten Vorversuch ohne Verlassen der App vor dem Beenden erschienen beim Neustart einmal zwei zusätzliche Tabs mit denselben IDs. Chromium öffnete im Kontrollversuch selbständig einen weiteren Tab. Ob dies die Dopplung ausgelöst hat, bleibt ungeklärt.

Die Ziele von 100 ms und 100-facher Beschleunigung wurden verfehlt. Windows-Kaltstart nach dem Herunterfahren und mehrere native Fenster bleiben ungeprüft.

HTML-Prüfsummen (SHA-256)

- 0.64.0 `486cc7f9c9886399a3f84b8ba36daf88427b4eeeb5ac49043b4d4db33c0cd456`
- 0.65.0 `e023f8a111c0844cbdde7bbe495a4ab1c24e713b47771c0f3dd915bcb2c9a65c`
