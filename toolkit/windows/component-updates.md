# Windows-Oberflächenupdates

Beim stündlichen Check liest Toolkit die angebotene Windows-Version und die Kompatibilität. „Alles speichern und aktualisieren“ sichert die geöffneten Dokumente und schließt das Toolkit. Erst danach lädt ein separater Updater die Oberfläche. Seine Fortschrittsanzeige folgt den übertragenen Bytes. Anschließend öffnet Toolkit die gespeicherte Sitzung mit der geprüften Version. Bei einem Fehler erscheint die vorige Version mit einer Meldung.

Für die neuen Taskleisten-Icons in 0.59 ist beim Wechsel von 0.58 oder älter das Windows-Setup erforderlich. Ältere Hosts bieten dafür das Setup an. Kompatible Folgeversionen lassen sich wieder über „Alles speichern und aktualisieren“ übernehmen. Ein Update aus einer eigenständigen App speichert und startet nur deren Fenster. Andere eigenständige Apps übernehmen die neue Oberfläche bei ihrem nächsten Start.

Die App prüft die SHA-256-Werte der Ausgangsdatei, des Downloads und der wiederhergestellten HTML-Datei sowie deren Versionsnummer. Ein fehlerhaftes Delta kann durch die vollständige Oberfläche ersetzt werden. Die validierte Datei wird nach dem nächsten Start geladen. Bei beschädigtem Cache startet die gebündelte Oberfläche, sofern dadurch kein Wechsel auf eine bereits überholte Version entsteht. In diesem Fall hilft das Setup der aktuellen Version. Neue Windows-Komponenten und Änderungen der Host-Schnittstelle brauchen weiterhin ein Setup. Portable Installationen und Setups müssen denselben geprüften HTML-Inhalt verwenden, damit die Deltas passen.

## Veröffentlichung

Erzeuge nach der Buildprüfung die Komponenten mit `python3 toolkit/windows/component-package.py kulinna-toolkit.html dist/components --bridge 4 --baseline prior-toolkit.html`. Für mehrere noch unterstützte Basisversionen lässt sich `--baseline` wiederholen. Mit `--full-archive kulinna-ui-v8.html.gz` kann der bereits geprüfte Release-Download als vollständige Oberfläche verwendet werden. Die Dateiinhalte werden bytegenau gegen die neue HTML-Datei geprüft. Bridge 4 gilt ab 0.59 und bleibt in 0.67 erhalten. Ausnahme ist das Windows-Setup 0.66.0 mit Bridge 5. Für dieses Setup ist einmalig ein Setup ab 0.66.1 erforderlich. Die Live-Fensterbewegung ist eine native Funktion ohne Abhängigkeit der Oberfläche. Ältere Zuordnungen sind Bridge 4 für 0.59 bis 0.65, Bridge 3 für Toolkit 0.57 bis 0.58, Bridge 2 für Toolkit 0.51 bis 0.56 und Bridge 1 für Toolkit 0.50.

Der Portal-Worker liefert die Dateien unter `/toolkit/components/v<Version>/` aus seinem Binding `KT_COMPONENTS`. Veröffentliche zuerst die Dateien `interface.gz` und `from-<Basisversion>.gz`, dann `manifest.json`. Die KV-Schlüssel lauten `component:v<Version>:<Dateiname>`. Erst nach bestätigten Prüfsummen an den öffentlichen URLs wird die neue Version im Update-Feed angeboten. Die Reihenfolge verhindert, dass die App während der Veröffentlichung vorübergehend ein Setup anbietet. Ein Release mit inkompatiblem Windows-Host erhält erst dann ein Manifest für eine Bridge-Version, wenn die Oberfläche mit dieser Bridge läuft.

`verify-component-update.ps1` prüft auf Windows den Ablauf vom Manifest über den Delta-Download bis zur Auswahl der aktualisierten Oberfläche beim Neustart. Verwende mit dem neuen Host `-HostExe` und `-Bridge 4`. Für den Wechsel von 0.58 zu 0.59 prüft `-ExpectIncompatible` mit `-BaselineSetup`, der veröffentlichten SHA-256-Summe in `-BaselineSetupSha256`, `-Version 0.58.0`, `-TargetHtml` und `-Bridge 4`, dass der alte Host das Setup anbietet und keine Update-Datei lädt. `-Bridge 3` bleibt für synthetische Tests des 0.58-Hosts verfügbar.

## Versionswechsel ab dem 0.67-Host

Das Direktupdate akzeptiert nur eine neuere Oberfläche. Beim Start vergleicht der Host die gewählte Oberfläche mit der registrierten Installation und der zuletzt geöffneten Version dieses Windows-Kontos. Das gilt auch beim Start aus einem entpackten Portable-Paket. Frühere EXE-Dateien und Setups lassen sich nachträglich nicht ändern.

Nur ein Setup mit Versionsprüfung bietet den Wechsel zurück an. Es prüft auch den vorhandenen Update-Zeiger, verlangt geschlossene Toolkit-Fenster und warnt vor Informationsverlust. Die voreingestellte Antwort ist Nein. Nach der Zustimmung bleibt das neuere Update auf der Festplatte, der Zeiger wird als Sicherung archiviert. Eine Datenkonvertierung findet nicht statt. Vor dem Wechsel sollten alle wichtigen Dokumente als separate Kopien gesichert werden.

Die EXE, Startmenü-Verknüpfungen, Fensterbewegung und der gespeicherte WebView-Zoom gehören zum nativen Paket. Die Direktaktualisierung tauscht ausschließlich die Oberfläche aus. Die Schattensymbole für Windows lassen sich mit `python toolkit/windows/taskbar-icons.py --check` gegen die Glasvorlagen prüfen. Für die Neuberechnung mit Pillow entfällt `--check`. Die geprüften ICO-Dateien gehören zu den Quellen, sodass das Erstellen des Setups keine Bildbibliothek benötigt.

## Reparatur der Dateiverarbeitung in 0.75.1

Die ausgelieferten Windows-Hosts von 0.68.0 bis 0.75.0 können beim Initialisieren der Dateiverarbeitung abstürzen. Verwende einmal das Setup 0.75.1. Die Nummer der installierten EXE kann von der Versionsanzeige der Oberfläche abweichen. Ein Oberflächenupdate mit Bridge 4 aktualisiert die EXE nicht. Beim nächsten Build muss die Windows-Prüfung auch den Klasseninitialisierer von DocumentFiles ausführen und den Dateistart abwarten. Der Hauptfenstertitel allein kann schon vor dem Fehler sichtbar sein.

## Verbindlicher Test über übersprungene Versionen

Für jedes archivierte HTML eine eigene Option `--baseline` übergeben. Die Paketierung begrenzt das Manifest auf die 8192 Bytes der alten Clients. Sobald einzelne Deltas herausfallen, bleibt die vollständige geprüfte Oberfläche erreichbar. Diese Fälle werden im Abnahmetest ausdrücklich als fehlendes Delta gemeldet. Vor und nach Veröffentlichung prüfen, zuerst mit `--directory dist/components`, danach über die öffentlichen URLs.

```sh
python3 toolkit/windows/verify-update-paths.py kulinna-toolkit.html archiv/*.html --bridge 4
```

Alte Hosts vergleichen ausschließlich das Feld `bridge` auf Gleichheit. Für neu gebaute Hosts kann nach erfolgreicher Prüfung auf beiden Originalclients zusätzlich `--also-tested-bridge 5` angegeben werden. Dies ändert keinen bereits installierten Client. Die ursprünglichen Hosts 0.66.0 und 0.81.0 mit Bridge 5 können das zusätzliche Feld nicht auswerten. Vor der nächsten Veröffentlichung beide getrennt prüfen. Das vollständige Windows-Paket bleibt für Änderungen der EXE erforderlich.

Für 0.81 hat Richard das gemeinsame Bridge-4-Manifest für 0.59 bis 0.80 mit Ausnahme des Setups 0.66.0 ausdrücklich freigegeben. Die Kennung bezieht sich auf den installierten Host. Die angezeigte Oberflächenversion kann davon abweichen. Ein bereits vor dem Updatecheck abstürzender Host muss zunächst repariert werden.

## Protokoll 1 ab dem Windows-Host 0.82

Die URL bleibt `/toolkit/components/v<Ziel>/manifest.json`. Eine Anfrage ohne Protokollheader erhält das bisherige Manifest bytegenau. Für den ursprünglichen Host 0.81 und den neuen Host 0.82 ist das Standardfeld `bridge` gleich 5. Ein altes Setup mit Bridge 4 akzeptiert diesen Wert auch dann nicht, wenn in `compatibleBridges` die 4 steht. Der Server kann verschiedene alte Hosts ohne unterscheidbare Anfragen nicht auseinanderhalten.

Der neue Host schickt beim Abruf des Manifests nur technische Versionsangaben mit.

| HTTP-Header | Wert |
| --- | --- |
| X-Toolkit-Protocol | 1 |
| X-Toolkit-Bridge | 5 |
| X-Toolkit-From | Laufende Oberflächenversion, z. B. 0.81.0 |

Der Worker prüft die Zielversion und die freigegebene Bridge gegen `bridge` oder `compatibleBridges`. Er liefert höchstens den passenden Patch und die Prüfsummen der vollständigen Oberfläche aus. Die Antwort gilt nur für diese Anfrage. Bei einem fehlgeschlagenen Abruf kann der Host einmal das unveränderte Standardmanifest derselben URL prüfen. Ziel, Kompatibilität, Größen und SHA-256 bleiben verbindlich. Ein gleiches oder älteres Ziel ist unzulässig.

Bei Platzmangel im bisherigen Manifest kann ein zusätzlicher Eintrag pro Ausgangsversion und Bridge in KV liegen. Beispiel für die Metadaten unter `component:v0.82.0:bridge5:from-0.60.0.json` ist der reguläre Patch-Eintrag mit den Feldern `from`, `size`, `sha` und `baseSha`, ergänzt um `htmlSha` der Zielversion. Zuerst das reguläre `from-0.60.0.gz` für das Ziel bereitstellen und prüfen. Erst dann den KV-Eintrag und zuletzt das Manifest veröffentlichen. Fehlende, fehlerhafte oder veraltete Zusatzdaten führen zum geprüften Download von `interface.gz`. Das Protokoll akzeptiert keine beliebigen Downloadadressen und installiert keine nativen Programme.

Die Worker-Tests laufen mit `node --test web/component-updates.test.mjs` aus dem Repository-Stamm. Die Prüfung des installierten Windows-Clients erfolgt weiterhin über `verify-component-update.ps1`.

Ab 0.82 verwenden der neue Windows-Host und der Server Protokoll 1. Beim Erreichen der alten 8192-Byte-Grenze erzeugt der Paketierer zusätzliche Dateien `bridge5-from-<Basis>.json`. Für jede getestete Bridge die Datei mit dem passenden Schlüssel `component:v<Ziel>:bridge5:from-<Basis>.json` zusammen mit dem zugehörigen Delta vor der Umschaltung veröffentlichen. Das Feld htmlSha muss zum Ziel passen. Für Quellversionen außerhalb des Legacy-Manifests zusätzlich mit X-Toolkit-Protocol, X-Toolkit-Bridge und X-Toolkit-From prüfen. Die Legacy-Prüfung meldet in diesem Fall absichtlich das fehlende direkte Delta. Falls keine Quelle passt, steht die vollständige geprüfte Oberfläche zur Verfügung. Niemals native Binärdateien über den HTML-Kanal ausführen.

## Optionale signierte Windows-Updates ab Host 0.84

0.84 selbst erhält kein Feld `nativeSetup`. Unsignierte Installationen laden weiterhin ausschließlich die kompatible Oberfläche. Für neue Windows-Dateien wie die reparierten Taskleistensymbole ist dann das manuelle Setup nötig.

Erst für einen vollständig signierten .NET-10-Host und ein signiertes Setup desselben Schlüssels kann der Herausgeber im Manifest `nativeSetup` mit `size` in Bytes, `sha` als SHA-256 und `commit` als 40-stellige Git-Revision des geprüften release.exe im Repository richardkulinna/kat setzen. Nach erfolgreicher Prüfung des signierten Updates auf Windows den Block freigeben. Die Aushandlung mit Protokoll 1 liefert ihn nur bei `X-Toolkit-Native: 1`. Der bestehende HTML-Vertrag für frühere Hosts bleibt unverändert. Bei einem Schlüsselwechsel das neue signierte Setup ausdrücklich installieren.

Nach dem Schließen prüft der Host Dateigröße, Prüfsumme, Version, Authenticode-Vertrauenskette und Signaturschlüssel. Das Setup entpackt in ein separates Versionsverzeichnis und prüft dort HTML, Apphost und die Verfügbarkeit von WebView2. Erst danach wechselt die Registrierung. Bei fehlgeschlagener Registrierung oder gescheitertem Prozessstart versucht das Setup die bisherigen Verknüpfungen und Registrierungen wiederherzustellen. Ein späterer Absturz nach dem Prozessstart oder Stromausfall wird damit nicht abgedeckt. Der Test `test_native_activation.py` simuliert beide Fehler mit dem echten Transaktionscode. Eine erfolgreiche signierte Installation mit zwei realen Paketen bleibt separat auf Windows nachzuweisen.

## Fortsetzung und lokaler Bericht ab Host 0.116

Nur der installierte neue Host meldet `updateResume`. Bei einem Verbindungsabbruch mit starkem ETag speichert er ein unvollständiges Paket und dessen SHA-256 im lokalen Updateordner `Resume116`. Beim nächsten Versuch muss der gespeicherte Teil zur ursprünglichen URL, Zielgröße und Release-Prüfsumme passen. Der Host überprüft seinen Inhalt vor der Anfrage mit `Range` und `If-Range`. Er ergänzt die Datei ausschließlich bei passender 206-Antwort mit identischem ETag und exaktem Restbereich. Eine 200-Antwort ersetzt den bisherigen Teil. Ohne starken ETag, nach sieben Tagen oder bei verlorenem Teilstück beginnt der Download neu. Ein harter Prozessabbruch vor dem Speichern kann ebenfalls einen vollständigen Download erforderlich machen.

Die vollständige Datei durchläuft die bisherigen Prüfungen. `updateRoute` ist der erwartete Weg beim Prüfen. `appliedUpdateRoute` beschreibt nach dem Neustart den tatsächlich aktivierten Weg. `full` steht für die ganze Oberfläche, auch wenn ein Delta verworfen wurde. `nativeAutoUpdate` beschreibt die Fähigkeit der Installation. Die Ausführung eines nativen Updates erfordert weiterhin die Freigabe und sämtliche Signaturprüfungen.

Der Offline-Test läuft unter Windows mit Python und .NET SDK 10 aus dem Repository-Stamm. `python toolkit/windows/test_resume116.py C:\Build\host48` erwartet den von build-native.py integrierten Quellordner mit `Kulinna.Toolkit.Host\UpdateService.cs`. Optional den vollständigen Pfad zum SDK-Programm über `--dotnet` angeben. Der Test kompiliert nur die benötigten Hostklassen in einem temporären Verzeichnis und verwendet einen lokalen HTTP-Testadapter. Er prüft zehn Antwort- und Abbruchfälle, einen neuen Dienst pro Versuch sowie die Versionsbindung des lokalen Berichts. Für das ausgelieferte Windows-Programm zusätzlich `verify-component-update.ps1` mit `-HostExe`, `-Version` und `-Bridge 5` ausführen. Für native automatische Updates bleibt der Test mit zwei signierten Windows-Paketen erforderlich.
