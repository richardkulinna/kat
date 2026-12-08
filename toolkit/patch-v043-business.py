"""Refine the existing invoice and References screens without touching document rendering."""

from pathlib import Path
import re


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Business interface anchor changed: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    style = (ROOT / "toolkit-v043-business.css").read_text(encoding="utf-8")
    header = replace(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')

    start = header.index('<form id="refs-form">')
    finish = header.index('</form>', start)
    form = header[start:finish]
    heading = '<h2 id="refs-title-heading"></h2>'
    preview = '<img id="refs-media-preview" alt="" hidden>'
    identity = '<label>Typ <select name="type"></select></label>'
    title = '<label>Titel <input name="title" type="text" required></label>'
    collection = '<label>Sammlung <input name="collection" list="refs-collection-options" type="text"></label>'
    publication = '<details class="refs-publication">'
    form = replace(form, heading, '<div class="refs-detail-heading">' + heading)
    form = replace(form, preview, '</div>\n          ' + preview)
    form = replace(form, identity + '\n          ' + title,
                   '<div class="refs-identity-fields" role="group" aria-label="Angaben zur Quelle">\n            ' + title)
    date = '<div class="ref-field-grid">\n            <label>Jahr'
    form = replace(form, date, identity + '\n            ' + date)
    form = replace(form, collection,
                   '</div>\n          <div class="refs-organization-fields" role="group" aria-label="Sammlung und Schlagwörter">' + collection)
    form = replace(form, publication, '</div>\n          ' + publication)
    header = header[:start] + form + header[finish:]

    rows = '<ul class="home-document-list" id="invoice-list"></ul>'
    register = '''<div class="invoice-register-table">
          <div class="invoice-register-columns" aria-hidden="true">
            <span>Rechnung</span><span>Status</span><span>Empfänger</span><span>Datum</span><span>Betrag</span>
          </div>
          ''' + rows + '''
        </div>'''
    header = replace(header, rows, register)
    header, new_count = re.subn(r'(<button\b[^>]*\bid="invoice-new"[^>]*>)(?:Leeres Dokument|Neue Rechnung)(</button>)',
                                r'\1Neue Rechnung\2', header)
    if new_count != 1:
        raise ValueError("Missing new invoice action")

    summary = '''metadata.append(Po("span", record.hiddenInRegister === true ? "Ausgeblendet · " + statusLabel(record, false) : statusLabel(record, false)), Po("span", record.issue ? record.form.recipientName : "Lokales Rechnungsarchiv"),
        date, Po("span", displayAmount(record)));'''
    bundle = replace(bundle, summary, '''metadata.append(
        Po("span", record.hiddenInRegister === true ? "Ausgeblendet · " + statusLabel(record, false) : statusLabel(record, false), "invoice-register-status"),
        Po("span", record.issue ? record.form.recipientName : "", "invoice-register-recipient"),
        date, Po("span", displayAmount(record), "invoice-register-amount"));''')
    bundle = replace(bundle, 'active = id;\n    report("");\n    renderEditor();\n    notify();',
                     'active = id;\n    report("");\n    renderEditor();\n    root.scrollTop = 0;\n    notify();')
    return header, bundle
