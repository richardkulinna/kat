"""Add local bank CSV reconciliation to the existing invoice payment journal."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Cannot add bank reconciliation at {old[:90]!r}')
        bundle = bundle.replace(old, new, 1)

    styles = (ROOT / 'toolkit-v044-payments.css').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + styles + '\n</style>\n</head>', 1)
    code = (ROOT / 'toolkit-v044-payments.js').read_text(encoding='utf-8')
    anchor = 'const toolkitInvoiceKey = "invoice-register-v1";'
    patch(anchor, code + '\n' + anchor)
    patch('const event = {...eventFor(current), id: $e(), capturedAt:',
          'const event = {...eventFor(current, state), id: $e(), capturedAt:')
    patch('!Number.isSafeInteger(event.cents) || event.cents === 0) return false;',
          '''!Number.isSafeInteger(event.cents) || event.cents === 0 ||
      event.bankImport !== undefined && (event.reverses || !toolkitBankImportValid(event.bankImport))) return false;''')
    patch('      inserted = restored.length;\n',
          '      toolkitBankRestoreGuard(state.records, restored);\n      inserted = restored.length;\n')
    patch('  const backupInput = root.querySelector("#invoice-backup-file");', '''  const reconcile = iconAction("Zahlungen abgleichen", "landmark", () => toolkitInvoiceBankReconcile({
    trigger:reconcile,
    getRecords:async () => { await load(); return register.records; },
    book:async (invoice, row) => {
      await appendPayment(invoice, (current, state) => toolkitBankMarkInvoicePayment(current, invoice, state, row));
      return register.records;
    },
  }));
  reconcile.id = "invoice-bank-reconcile";
  root.querySelector("#invoice-backup").before(reconcile);
  const backupInput = root.querySelector("#invoice-backup-file");''')
    return header, bundle
