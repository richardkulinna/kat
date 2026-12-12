# Kulinna Toolkit 0.72.0 · Präsentation und Motion

**Auftrag** Einen Vortrag mit verschiedenen Wegen einrichten und aus einer Szene einen abspielbaren Film exportieren.

Present verknüpft Objekte für Morph und Raumzoom, speichert Zeiten und Sprungziele, erzeugt Layoutvarianten und bindet Diagramme aus Data ein. Ablaufaufzeichnung und Bildschirmvideo sind getrennt. Das WebM-Video ist ohne Ton, der Test verwendete eine synthetische Bildschirmquelle. Keine echte Bildschirmfreigabe. Beim Duplizieren werden auch die Objektziele neu zugeordnet. Beim erneuten Öffnen zeigt der Dialog das gespeicherte Zoomziel. Die Navigation wurde bei 390 × 740 Pixeln nachgeprüft.

Motion bietet Bézierkurven, Kameraposen, gekoppelte Ebenen, Komponenten, Typografie, Tiefe, Bewegungsunschärfe und Rhythmus. Die Kamera projiziert flache Ebenen im Raum. Der Rhythmus verwendet das eingestellte Tempo. Änderungen an Zeit, Ebene und Rückgängig aktualisieren die Werkzeuge. Der unabhängige Test bestätigte Schriftstärke 500 und Laufweite 6 in der erneut gespeicherten Projektdatei.

Für MP4 benötigt der Browser einen H.264-Encoder. WebM, GIF und Lottie sind weitere Optionen. Alle Formate sind ohne Ton. FFmpeg dekodierte aus MP4, WebM und GIF jeweils 15 verschiedene Bilder. Der Lottie-Player zeigte die 15 eingebetteten PNG-Bilder. Für die spätere Bearbeitung bleibt das Motion-Projekt nötig. GIF und Lottie sind auf 640 bzw. 960 Pixel Kantenlänge, 15 Bilder pro Sekunde und 96 MiB begrenzt.

Die Website zeigt drei interaktive Szenen mit Zeitleiste, Tempo, Standbildern und reduzierter Bewegung. Die App bündelt die Vermessung der Werkzeugleisten, merkt sich Breiten von Tabtiteln bis zum nächsten Schriftwechsel und initialisiert die Farbanalyse der Auswahl erst bei Bedarf.

## Messung in Chromium unter Linux

Median in Millisekunden. Ein Durchlauf je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1745 | 1532 | 3503 | 2230 | 3986 |
| 0.71.0 | 1777 | 2371 | 3437 | 2264 | 3921 |
| 0.72.0 | 1763 | 2279 | 3992 | 2227 | 4471 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.71.0. Im [späteren Windows-Test](RELEASE-075.md) erschien der Hauptfenstertitel. Bei der Dateiverarbeitung enthält der kompilierte Host einen Initialisierungsfehler. Bitte das [reparierte Setup 0.75.1](RELEASE-0751.md) verwenden.

- HTML SHA-256 `65009fd66d0c0c1c0c6667f2d69bf9602e0ba5cc9c89e67fba04caf4db6253c5`
- Setup SHA-256 `bb00f476cbe51d845bccc247966d4b168baccc7cd79faacdf98bd0a6a762d7af`

Im separaten Tabtest öffneten Write und Code in 159 und 192 ms gegenüber 180 und 220 ms bei 0.71. Der Median der zehn Wechsel lag bei 80,5 statt 78,5 ms, der langsamste Wechsel bei 169 statt 175 ms. Die Messreihe zeigt keine einheitliche Beschleunigung.
