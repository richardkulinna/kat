def apply(header, bundle):
    home = header.index('<section id="home-workspace"')
    feature = header.index('    <section class="home-feature"', home)
    columns = header.index('    <div class="home-columns">', feature)
    banner = header[feature:columns]
    banner = banner.replace('<img alt="">', '')
    rail = banner.index('    <nav id="home-feature-rail"')
    banner = banner[rail:] + banner[:rail]
    header = header[:feature] + header[columns:]
    footer = header.index('  </main>', home)
    header = header[:footer] + '    </div>\n    <div class="toolkit-home-presentation">\n' + banner + '''
    <footer class="toolkit-home-footer">
      <nav aria-label="Informationen zum Toolkit">
        <button type="button" data-home-privacy data-ui-icon="shield" aria-haspopup="dialog" title="Datenschutz"><span>Datenschutz</span></button>
        <a href="#credits=1" data-home-credits data-ui-icon="info" title="Credits"><span>Credits</span></a>
      </nav>
      <div class="toolkit-home-brand">
        <span><a class="toolkit-home-brand-domain" href="https://kulinna.art/" target="_blank" rel="noopener">kulinna<span>.art</span></a></span>
        <span><a class="toolkit-home-wordmark" href="https://tools.kulinna.art/" target="_blank" rel="noopener" aria-label="Kulinna Toolkit auf tools.kulinna.art öffnen"><span class="studio-emblem" aria-hidden="true"></span><strong>Kulinna Toolkit</strong></a></span>
      </div>
    </footer>
    </div>
''' + header[footer:]
    main = header.index('  <main class="home-content">\n', home) + len('  <main class="home-content">\n')
    header = header[:main] + '    <div class="toolkit-home-work-area">\n' + header[main:]
    header = header.replace('''        <h2 id="home-tools-title">Arbeitsbereiche</h2>
        <div id="home-tool-list"></div>
        <button type="button" id="home-settings-open" data-ui-icon="settings" aria-controls="toolkit-preferences">Einstellungen</button>''', '''        <header class="toolkit-home-workspace-heading">
          <h2 id="home-tools-title">Arbeitsbereiche</h2>
          <button type="button" id="home-settings-open" class="toolkit-icon-only" data-ui-icon="settings" aria-controls="toolkit-preferences" aria-label="Einstellungen" title="Einstellungen"></button>
        </header>
        <div id="home-tool-list"></div>''')
    dialogs = '''  <dialog id="toolkit-home-privacy" class="toolkit-dialog toolkit-home-info-dialog" aria-labelledby="toolkit-home-privacy-title">
    <header>
      <h2 id="toolkit-home-privacy-title">Datenschutz</h2>
      <button type="button" class="toolkit-icon-only" aria-label="Datenschutz schließen" data-home-info-close data-ui-icon="x" autofocus></button>
    </header>
    <div class="toolkit-home-info-content" tabindex="0">
      <h3>Dokumente und lokale Daten</h3>
      <p>Dokumente, Rechnungsdaten, Kommentare, Einstellungen und der Exportverlauf bleiben im lokalen Browser- oder App-Profil. Exportierte Dateien liegen am gewählten Speicherort. Documents verwaltet außerdem die Ordnerzuordnung und verfügbare lokale Dateiverweise.</p>
      <p>Autosave sichert Änderungen im Profil. In den Einstellungen kannst du den Versionsverlauf und seine Aufbewahrung festlegen. Gelöschte Einträge lassen sich im Papierkorb wiederherstellen oder endgültig löschen.</p>
      <h3>Rechtschreibprüfung und Vorlesen</h3>
      <p>Die Rechtschreibprüfung, Spracherkennung und Korrekturvorschläge arbeiten mit lokalen Wörterbüchern. Eigene Wörter bleiben im Toolkit-Profil. Auch Vorlesen und der MP3-Export werden im Toolkit erzeugt. Dabei werden keine Dokumenttexte an einen Server übertragen.</p>
      <h3>Quellenfinder und Mediendienste</h3>
      <p>Bei einer Online-Suche erhält der jeweilige Dienst die Suchangaben, etwa DOI, ISBN oder Titel. Zu diesen Diensten gehören je nach Suche Crossref, DataCite, Open Library und Wikimedia Commons. Beim Bildabgleich erhält Wikimedia Commons die SHA-1-Prüfsumme der Bilddatei. Den automatischen Quellenabgleich für Bilder steuerst du in den Einstellungen.</p>
      <p>Wenn die KI-Suche mit einem hinterlegten Schlüssel läuft, gehen bibliografische Angaben und verfügbare kurze PDF-Ausschnitte direkt an OpenAI. Die Übermittlung von Notizen zur geöffneten Quelle lässt sich in den Optionen des Quellenfinders steuern. Die Suche lädt keine vollständigen Dateien zu OpenAI hoch. Mit „API-Schlüssel speichern“ bleibt der Schlüssel im Toolkit-Profil, sonst nur für die Sitzung. Du kannst ihn in den Optionen des Quellenfinders entfernen. <a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener">Datenschutzerklärung von OpenAI</a></p>
      <h3>Website, Updates und Lizenz</h3>
      <p>Beim Aufruf der Web-App und bei Update-Abfragen verarbeitet das Hosting technische Verbindungsdaten. Wenn du angemeldet bist, kann der Lizenzdienst deine Sitzung oder dein Zugriffstoken zur Prüfung des Kontos und der Lizenz verwenden.</p>
      <h3>Kontakt und weitere Informationen</h3>
      <p>Für Fragen zum Datenschutz erreichst du kulinna.art unter <a href="mailto:richard@kulinna.art">richard@kulinna.art</a>. Die <a href="https://kulinna.art/datenschutz/" target="_blank" rel="noopener">Datenschutzerklärung von kulinna.art</a> erklärt den verantwortlichen Anbieter, die technische Bereitstellung und deine Rechte.</p>
    </div>
  </dialog>
'''
    credits = '''  <section id="toolkit-home-credits" class="toolkit-home-credits-page" aria-labelledby="toolkit-home-credits-title" hidden>
    <header>
      <h1 id="toolkit-home-credits-title" tabindex="-1">Credits</h1>
      <button type="button" class="toolkit-icon-only" aria-label="Zurück zu Documents" title="Zurück zu Documents" data-home-credits-close data-ui-icon="x"></button>
    </header>
    <div class="toolkit-home-info-content" tabindex="0" role="region" aria-label="Mitwirkende und Lizenzen">
      <div class="toolkit-home-credits-attributions">
      <h3>Kulinna Toolkit</h3>
      <p>Eine App-Collection von <a href="https://kulinna.art/" target="_blank" rel="noopener">kulinna.art</a>. Gestaltung und Produkt von Richard Kulinna.</p>
      <h3>Schriften und Symbole</h3>
      <ul>
        <li><a href="https://rsms.me/inter/" target="_blank" rel="noopener">Inter</a> von Rasmus Andersson</li>
        <li><a href="https://github.com/google/fonts/tree/main/ofl/montserrat" target="_blank" rel="noopener">Montserrat</a> von Julieta Ulanovsky und Mitwirkenden</li>
        <li><a href="https://lucide.dev/" target="_blank" rel="noopener">Lucide</a> Symbole</li>
      </ul>
      <h3>Editoren und Dateiformate</h3>
      <ul>
        <li><a href="https://codemirror.net/" target="_blank" rel="noopener">CodeMirror</a> für den Code-Editor</li>
        <li><a href="https://prosemirror.net/" target="_blank" rel="noopener">ProseMirror</a> für Rich-Text-Bearbeitung</li>
        <li><a href="https://mozilla.github.io/pdf.js/" target="_blank" rel="noopener">PDF.js</a> und <a href="https://pdf-lib.js.org/" target="_blank" rel="noopener">pdf-lib</a> für PDF-Ansicht und Ausgabe</li>
      </ul>
      <h3>Rechtschreibprüfung</h3>
      <ul>
        <li><a href="https://github.com/wooorm/nspell" target="_blank" rel="noopener">nspell</a> für Wörterbuchabgleich und Korrekturvorschläge</li>
        <li><a href="https://www.j3e.de/ispell/igerman98/" target="_blank" rel="noopener">igerman98</a> für Deutsch · GPL 2 oder 3</li>
        <li><a href="https://wordlist.aspell.net/dicts/" target="_blank" rel="noopener">SCOWL</a> für US-Englisch · MIT und BSD</li>
      </ul>
      <h3>Audio</h3>
      <ul>
        <li><a href="https://github.com/jpwhiting/svox-pico" target="_blank" rel="noopener">SVOX Pico</a> für die lokale Sprachausgabe</li>
        <li><a href="https://lame.sourceforge.io/" target="_blank" rel="noopener">LAME</a> und <a href="https://github.com/shijinyu/lamejs" target="_blank" rel="noopener">LAME JS</a> für den MP3-Export</li>
      </ul>
      <p>Wörterbuchlizenzen findest du unter Einstellungen → Bearbeiten. Die Lizenztexte für die Audio-Komponenten findest du unter Erweitert → Vorlesen.</p>
      </div>
    </div>
  </section>
'''
    footer = header.index('  </main>', home) + len('  </main>\n')
    header = header[:footer] + credits + header[footer:]
    anchor = header.index('  <div id="toolkit-feedback"')
    header = header[:anchor] + dialogs + header[anchor:]

    def replace(old, new):
        nonlocal bundle
        occurrences = bundle.count(old)
        if occurrences != 1:
            raise ValueError(f"Home patch expected one match, found {occurrences}: {old[:100]}")
        bundle = bundle.replace(old, new, 1)

    replace('bet({catalog:Object.fromEntries(Object.entries(i).filter(([id])=>id!=="invoice")),showOverview:e});let S=', 'installToolkitHomeFeature({catalog:i,showOverview:e});installToolkitHomeExtras(()=>us("home",{focus:false}));let S=')
    row_caption = bundle.index('let se=Po("span","","home-document-name");se.append(Po("strong",U.title)')
    row_open = bundle.index('Y.addEventListener("click",async', row_caption)
    bundle = bundle[:row_caption] + 'Y.append(kv($.icon,"home-doc-icon"),toolkitHomeFileName(U,ne),toolkitHomeFileStatus(U,ne)),' + bundle[row_open:]
    replace('return G.append(pe),G.dataset.documentId=', 'const actions=[...G.querySelectorAll(".home-document-action"),pe];for(const action of actions)action.remove();toolkitHomePopulateFile(G,Y,U,{archive:ne,actions,status:z});return G.dataset.documentId=')
    replace('ne.title.toLocaleLowerCase("de").includes(_)',
        '[ne.title,toolkitHomeName(ne,false)].some(name=>name?.toLocaleLowerCase("de").includes(_))')
    replace('_.filter(({workspace:ne,blob:re})=>(ne==="external"||Object.hasOwn(r,ne))&&re instanceof Blob).sort((ne,re)=>re.modified-ne.modified)',
        'toolkitHomeArchiveRecords(_,r)')
    replace('p=toolkitHomeArchiveRecords(_,r),s.hidden||H()', 'p=toolkitHomeArchiveRecords(_,r),s.hidden||H(),toolkitRecoverManagedArchive(r)')
    replace('window.addEventListener("focus",J),()=>{H(),W(),x()}',
        'window.addEventListener("focus",J),document.addEventListener("kulinna:downloads",J),()=>{H(),W(),x()}')
    replace('function y(q){return q.nativeFileId&&gy()?OO(q.nativeFileId):new File([q.blob],q.filename,{type:q.blob.type,lastModified:q.modified})}',
        'function y(q){return toolkitArchivedDocumentFile(q)}')
    replace('g.append(m),g.onclick=async()=>{g.disabled=!0;try{e(""),d.workspace?', 'g.append(toolkitHomeFileName(d,true),toolkitHomeFileStatus(d,true)),g.onclick=async()=>{g.disabled=!0;try{e(""),d.workspace?')
    replace('return w.disabled=!d.exists,h.append(g,w),h', '''h.append(g);
toolkitCompactDocumentVisual(g,{...d,workspace:d.workspace??"external"},d.filename,g.querySelector("svg"),()=>OO(d.id));
return toolkitHomePopulateFile(h,g,d,{archive:true,actions:d.exists?[w]:[],status:e})''')
    return header, bundle
