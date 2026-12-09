"""Extend invoice tracking with filters, outstanding totals and payment reminders."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single receivables anchor: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    css = (ROOT / "toolkit-v032-receivables.css").read_text(encoding="utf-8")
    js = (ROOT / "toolkit-v032-receivables.js").read_text(encoding="utf-8")
    first_style_end = header.index('</style>')
    header = header[:first_style_end] + '\n' + css + header[first_style_end:]
    bundle = replace(bundle, 'const toolkitInvoiceKey = ', js + '\nconst toolkitInvoiceKey = ')
    bundle = replace(bundle, '  search.addEventListener("input", renderDashboard);', '''  const selectReceivables = toolkitInvoiceReceivableControls(search, renderDashboard);
  search.addEventListener("input", renderDashboard);''')
    bundle = replace(bundle, '    const buttons = records.map(record => {',
                     '    const buttons = selectReceivables(records, register.records).map(record => {')
    bundle = replace(bundle, '    if (paid(record) >= record.issue.gross) return "Bezahlt";',
                     '''    if (paid(record) >= record.issue.gross) return "Bezahlt";
    if (toolkitInvoiceRecordStatus(record, toolkitInvoiceDate()) === "overdue") {
      return "Überfällig" + (includeAmount ? " · " + toolkitInvoiceMoney(toolkitInvoiceOutstanding(record)) + " offen" : "");
    }''')
    bundle = replace(bundle, '    paymentActions.append(exportStatus);', '''    paymentActions.append(exportStatus);
    if (toolkitInvoiceRecordStatus(record, toolkitInvoiceDate()) === "overdue") {
      const reminder = action("Zahlungserinnerung", () => toolkitExportPaymentReminder(record.id, load, recordFor));
      reminder.prepend(kv("file-text"));
      paymentActions.append(reminder);
    }''')
    return header, bundle
