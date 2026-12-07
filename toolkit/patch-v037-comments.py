"""Add durable local comments and expose real editor targets to the common context menu."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Comment anchor changed: {old[:120]!r}")
        bundle = bundle.replace(old, new, 1)

    anchor = "var va=t=>document.getElementById(t),yct="
    files = ("toolkit-v040-comment-inline.js", "toolkit-v037-comments.js")
    source = "\n".join((ROOT / name).read_text(encoding="utf-8") for name in files)
    patch(anchor, source + "\n" + anchor)
    patch('r=toolkitSpeechMenuItems(r);', 'r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));')
    home = '  row.classList.add("toolkit-home-file-row");'
    patch(home, home + '\n  toolkitCommentsBindDocumentRow(row, main, record, archive);')
    menu = 'items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items]});'
    patch(menu, '''items: [{icon: "folder-open", label: "Öffnen", action: () => main.click()}, ...items,
        null, {icon: "message-square-plus", label: "Kommentieren", action: () => toolkitOpenComments("home", toolkitCommentCapture("home", main))}]});''')
    note = 'for(let n of t?.annotations??[]){let r=document.createElement("article"),i=document.createElement("button");'
    patch(note, note + 'r.dataset.toolkitCommentReferenceNote=n.id;')
    reference_view = 'function xye(){let t=Ah()?hm:"";'
    patch(reference_view, reference_view + 'document.dispatchEvent(new Event("kulinna:reference-view"));')
    column = 'input.value = item[key];\n          input.addEventListener("input", () => { item[key] = input.value; change(); });'
    patch(column, 'input.dataset.toolkitCommentInvoiceColumn = key;\n          ' + column)
    paid_line = 'const row = Po("li", "", "home-document");\n      const description = Po("span", "", "home-document-name");'
    patch(paid_line, paid_line + '\n      description.dataset.toolkitCommentInvoiceIssued = "payment:" + event.id;')
    issued_summary = '''    editor.append(Po("h2", "Rechnung " + issue.number),
      Po("p", record.form.recipientName + " · " + toolkitFormatDate(issue.date)),
      Po("p", "Rechnungsbetrag " + toolkitInvoiceMoney(issue.gross) + " · " + statusLabel(record)),
      actions, Po("h3", "Zahlungsverlauf"), payments);'''
    patch(issued_summary, '''    const issuedFields = [
      ["number", Po("h2", "Rechnung " + issue.number)],
      ["recipient", Po("p", record.form.recipientName + " · " + toolkitFormatDate(issue.date))],
      ["total", Po("p", "Rechnungsbetrag " + toolkitInvoiceMoney(issue.gross) + " · " + statusLabel(record))],
    ];
    for (const [field, node] of issuedFields) node.dataset.toolkitCommentInvoiceIssued = field;
    editor.append(...issuedFields.map(([, node]) => node), actions, Po("h3", "Zahlungsverlauf"), payments);''')

    styles = (ROOT / "toolkit-v037-comments.css").read_text(encoding="utf-8")
    return header.replace("</style>", "\n" + styles + "\n</style>", 1), bundle
