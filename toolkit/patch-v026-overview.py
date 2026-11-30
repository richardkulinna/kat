from pathlib import Path


def apply(header, bundle):
    """Update the app overview markup and adapt the existing document library."""
    root = Path(__file__).parent

    def replace_one(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f"Expected one overview integration anchor: {old[:120]}")
        return source.replace(old, new, 1)

    header = replace_one(header, '</style>', (root / "toolkit-v026-overview.css").read_text() + '</style>')
    bundle = replace_one(bundle, 'var va=t=>document.getElementById(t),yct=',
        (root / "toolkit-v026-overview.js").read_text() + '\nvar va=t=>document.getElementById(t),yct=')

    base = header.index('<section id="app-overview"')
    end = header.index('<dialog id="template-library"', base)
    overview = header[base:end]
    overview = replace_one(overview, 'data-ui-icon="plus">Neu erstellen</button>', 'data-ui-icon="plus">Leeres Dokument</button>')
    overview = replace_one(overview,
        '<button type="button" id="overview-editor" data-ui-icon="arrow-up-right">Zum Editor</button>',
        '<button type="button" id="overview-template-toggle" data-ui-icon="layout-template" popovertarget="overview-template-popover" aria-expanded="false" aria-controls="overview-template-popover">Vorlage nutzen</button>')
    overview = replace_one(overview, '<ul id="overview-list"></ul>',
        '<div class="overview-work-scroll" tabindex="0" aria-label="Dokumentliste"><ul id="overview-list"></ul></div>')
    aside = overview.index('      <aside class="overview-templates"')
    aside_end = overview.index('</aside>', aside) + len('</aside>')
    overview = overview[:aside] + overview[aside_end:]
    feature_head = overview.index('      <header><h2 id="overview-features-title"')
    feature_head_end = overview.index('</header>', feature_head) + len('</header>')
    overview = overview[:feature_head] + '      <h2 id="overview-features-title">Funktionen entdecken</h2>' + overview[feature_head_end:]
    overview += '''<div id="overview-template-popover" popover="auto" aria-label="Vorlagen">
  <ul id="overview-template-options"></ul>
  <div id="overview-template-custom">
    <strong>Eigene Vorlagen</strong>
    <ul id="overview-saved-templates"></ul>
  </div>
  <button type="button" id="overview-template-browse" data-ui-icon="layout-grid">Alle Vorlagen</button>
</div>

'''
    header = header[:base] + overview + header[end:]

    start = header.index('<section id="invoice-workspace"')
    end = header.index('<div id="toolkit-feedback"', start)
    invoice = header[start:end]
    invoice = replace_one(invoice, '<div class="toolkit-inline-actions">', '<div class="toolkit-inline-actions toolkit-invoice-overview-actions">')
    invoice = replace_one(invoice, 'data-ui-icon="plus">Neue Rechnung</button>',
        '''data-ui-icon="plus" class="overview-primary">Leeres Dokument</button>
          <button type="button" id="invoice-open" data-ui-icon="folder-open">Datei öffnen</button>
          <button type="button" id="invoice-template-toggle" data-ui-icon="layout-template" popovertarget="overview-template-popover" aria-expanded="false" aria-controls="overview-template-popover">Vorlage nutzen</button>
          <input type="file" id="invoice-open-file" accept=".krech,.kinvoice" hidden>''')
    for identifier, details in (("invoice-backup","archive"),("invoice-restore","rotate-ccw")):
        old_start = invoice.index(f'          <button type="button" id="{identifier}"')
        old_end = invoice.index('</button>', old_start) + len('</button>')
        invoice = invoice[:old_start] + invoice[old_end + 1:]
    tools = '''<div class="toolkit-invoice-library-header">
          <h2 id="invoice-list-heading">Meine Arbeit</h2>
          <div class="toolkit-inline-actions">
            <button type="button" id="invoice-backup" data-ui-icon="archive">Archiv sichern</button>
            <button type="button" id="invoice-restore" data-ui-icon="rotate-ccw">Archiv laden</button>
          </div>
        </div>'''
    invoice = replace_one(invoice, '<h2 id="invoice-list-heading">Ausgangsrechnungen</h2>', tools)
    invoice = replace_one(invoice,
        '<p>Rechnungen und Zahlungsnachweise werden in diesem Browser gespeichert. Ausgegeben wird eine PDF-Rechnung.</p>', "")
    invoice = replace_one(invoice, '<ul class="home-document-list" id="invoice-list"></ul>',
        '<div class="overview-work-scroll" tabindex="0" aria-label="Rechnungsliste"><ul class="home-document-list" id="invoice-list"></ul></div>')
    invoice = replace_one(invoice, '<section id="invoice-editor"',
        '''<section id="invoice-overview-features" aria-labelledby="invoice-overview-features-title">
        <h2 id="invoice-overview-features-title">Funktionen entdecken</h2>
        <div class="overview-feature-rail"></div>
      </section>
      <section id="invoice-editor"''')
    header = header[:start] + invoice + header[end:]

    bundle = replace_one(bundle, 'k=wet(Vo("overview-features"),a)', 'k=area=>toolkitExampleCards(area,Vo("overview-features"),{command:a})')
    start = bundle.index('Vo("overview-new").lastChild.textContent=')
    end = bundle.index('c.accept=Vo(Pet[L])', start)
    bundle = bundle[:start] + bundle[end:]
    bundle = replace_one(bundle, 'Vo("overview-editor").onclick=()=>r(d),', '')
    start = bundle.index('Vo("overview-template").onclick=v(async()=>')
    end = bundle.index('Vo("overview-checkpoint").onclick=', start)
    bundle = bundle[:start] + bundle[end:]
    bundle = replace_one(bundle,
        'va("overview-featured-template").onclick=t=>VY(Q0.area,t.currentTarget.dataset.previewId);va("overview-gallery").onclick=()=>VY(Q0.area);',
        '')
    bundle = replace_one(bundle, 'installToolkitOverviewScenes();', 'installToolkitOverviewScenes();installToolkitWorkspaceOverview((area,id)=>VY(area,id));')
    return header, bundle
