"""Display current release information and promote updates in Documents."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single release card anchor: {old[:90]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    banner_start = header.index('    <section id="desktop-update-banner"')
    banner_end = header.index('\n    </section>', banner_start) + len('\n    </section>')
    header = header[:banner_start] + header[banner_end + 1:]
    header = replace(header, '    <div class="toolkit-home-work-area">\n', '''    <div class="toolkit-home-work-area">
    <section id="desktop-update-banner" aria-labelledby="toolkit-update-title" hidden>
      <div class="toolkit-update-message">
        <h2 id="toolkit-update-title"></h2>
        <p data-update-status role="status"></p>
      </div>
      <button type="button" class="primary" data-update-install data-ui-icon="download">Update öffnen</button>
      <button type="button" id="desktop-update-later" class="toolkit-icon-only" data-ui-icon="x"
        aria-label="Update-Hinweis schließen" title="Update-Hinweis schließen"></button>
    </section>
''')
    header = replace(header, '<span class="studio-wordmark">Kulinna <span>Toolkit</span></span>',
                     '<span class="studio-wordmark">Kulinna <span>Toolkit</span></span><small id="toolkit-web-version" hidden></small>')
    header = replace(header, 'connect-src https://tools.kulinna.art/api/toolkit/',
                     'connect-src https://tools.kulinna.art/api/toolkit/ https://tools.kulinna.art/toolkit/updates/browser.json')
    stylesheet = (ROOT / 'toolkit-v031-update-card.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + stylesheet + '\n</style>\n</head>')

    router = 'var Qrn="https://tools.kulinna.art/toolkit/updates/",Kke='
    start = bundle.index(router)
    end = bundle.index('no();var zC=', start)
    code = (ROOT / 'toolkit-v031-update-card.js').read_text(encoding='utf-8')
    return header, bundle[:start] + code + '\n' + bundle[end:]
