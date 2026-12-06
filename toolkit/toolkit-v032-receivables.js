function toolkitInvoiceOutstanding(record) {
  if (!record.issue || record.supersededBy) return 0;
  return Math.max(0, record.issue.gross - (record.paymentEvents ?? []).reduce((total, event) => total + event.cents, 0));
}

function toolkitInvoiceRecordStatus(record, today) {
  if (!record.issue) return "draft";
  if (record.supersededBy) return "corrected";
  if (!toolkitInvoiceOutstanding(record)) return "paid";
  if (toolkitIsInvoiceDate(record.form.due) && record.form.due < today) return "overdue";
  return "open";
}

function toolkitInvoiceReceivableControls(search, render) {
  const filters = Po("div", "", "invoice-receivable-controls");
  const statusLabel = Po("label", "Status ");
  const status = Po("select");
  status.id = "invoice-record-status";
  statusLabel.append(status);
  for (const [value, label] of [
    ["all", "Alle Rechnungen"], ["unpaid", "Offene Posten"], ["overdue", "Überfällig"],
    ["paid", "Bezahlt"], ["draft", "Entwürfe"], ["corrected", "Berichtigt"],
  ]) status.add(new Option(label, value));

  const sortLabel = Po("label", "Sortieren nach ");
  const sort = Po("select");
  sortLabel.append(sort);
  for (const [value, label] of [
    ["modified", "Zuletzt geändert"], ["due", "Fälligkeit"], ["amount", "Offener Betrag"],
  ]) sort.add(new Option(label, value));
  const summary = Po("output", "", "invoice-receivable-summary");
  summary.setAttribute("aria-live", "polite");
  const searchLabel = search.closest("label");
  searchLabel.before(filters);
  filters.append(searchLabel, statusLabel, sortLabel, summary);
  status.addEventListener("change", render);
  sort.addEventListener("change", render);

  return function selectRecords(records, all) {
    const today = toolkitInvoiceDate();
    const unpaid = all.filter(record => toolkitInvoiceOutstanding(record) > 0);
    const overdue = unpaid.filter(record => toolkitInvoiceRecordStatus(record, today) === "overdue");
    const sum = rows => toolkitInvoiceMoney(rows.reduce((total, record) => total + toolkitInvoiceOutstanding(record), 0));
    summary.textContent = unpaid.length
      ? "Offen " + sum(unpaid) + (overdue.length ? " · Überfällig " + sum(overdue) : "")
      : "Keine offenen Posten";
    const filtered = records.filter(record => {
      if (status.value === "all") return true;
      if (status.value === "unpaid") return toolkitInvoiceOutstanding(record) > 0;
      return toolkitInvoiceRecordStatus(record, today) === status.value;
    });
    if (sort.value === "due") filtered.sort((left, right) =>
      (left.form.due || "9999").localeCompare(right.form.due || "9999"));
    if (sort.value === "amount") filtered.sort((left, right) =>
      toolkitInvoiceOutstanding(right) - toolkitInvoiceOutstanding(left));
    return filtered;
  };
}

async function toolkitExportPaymentReminder(id, load, find) {
  await load();
  const initial = find(id);
  if (!initial?.issue || toolkitInvoiceRecordStatus(initial, toolkitInvoiceDate()) !== "overdue") {
    throw new Error("Für diese Rechnung ist kein überfälliger Betrag offen.");
  }
  const number = initial.issue.number;
  await toolkitExportDocument({title: "Zahlungserinnerung-" + number, formats: {
    pdf: {label: "PDF-Dokument", type: "application/pdf", async write() {
      await load();
      const current = find(id);
      const date = toolkitInvoiceDate();
      if (!current?.issue || toolkitInvoiceRecordStatus(current, date) !== "overdue") {
        throw new Error("Für diese Rechnung ist inzwischen kein überfälliger Betrag mehr offen.");
      }
      const {form, issue} = current;
      const open = toolkitInvoiceOutstanding(current);
      return toolkitInvoicePdf("Zahlungserinnerung " + number, [
        ["Aussteller", form.issuerName, form.issuerAddress],
        ["Rechnungsempfänger", form.recipientName, form.recipientAddress],
        ["Rechnung", "Rechnungsnummer " + issue.number, "Ausgestellt am " + toolkitFormatDate(issue.date),
          "Zahlbar bis " + toolkitFormatDate(form.due), "Stand " + toolkitFormatDate(date),
          "Rechnungsbetrag " + toolkitInvoiceMoney(issue.gross),
          "Erfasste Zahlungseingänge " + toolkitInvoiceMoney(issue.gross - open), "Offener Betrag " + toolkitInvoiceMoney(open)],
        ["Zahlung", "Bitte überweise den offenen Betrag unter Angabe der Rechnungsnummer.",
          ...(form.iban ? ["IBAN " + form.iban] : []),
          "Falls die Zahlung bereits veranlasst wurde, hat sich diese Erinnerung erledigt."],
      ]);
    }},
  }});
}
