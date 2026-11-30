function registerToolkitInvoiceIcon() {
  const navy = "#0F1728";
  const white = "#F8FAFB";
  const gold = "#FBA529";
  const tile = "M28 0H100a28 28 0 0 1 28 28V100a28 28 0 0 1 -28 28H28a28 28 0 0 1 -28 -28V28a28 28 0 0 1 28 -28Z";
  const invoiceSheet = "M38 22H90a12 12 0 0 1 12 12V94a12 12 0 0 1 -12 12H38a12 12 0 0 1 -12 -12V34a12 12 0 0 1 12 -12ZM39 30H89a5 5 0 0 1 5 5V93a5 5 0 0 1 -5 5H39a5 5 0 0 1 -5 -5V35a5 5 0 0 1 5 -5ZM46.5 39H70.5a3.5 3.5 0 0 1 3.5 3.5V42.5a3.5 3.5 0 0 1 -3.5 3.5H46.5a3.5 3.5 0 0 1 -3.5 -3.5V42.5a3.5 3.5 0 0 1 3.5 -3.5ZM46 54H60a3 3 0 0 1 3 3V57a3 3 0 0 1 -3 3H46a3 3 0 0 1 -3 -3V57a3 3 0 0 1 3 -3ZM79 54H82a3 3 0 0 1 3 3V57a3 3 0 0 1 -3 3H79a3 3 0 0 1 -3 -3V57a3 3 0 0 1 3 -3ZM46 67H60a3 3 0 0 1 3 3V70a3 3 0 0 1 -3 3H46a3 3 0 0 1 -3 -3V70a3 3 0 0 1 3 -3ZM79 67H82a3 3 0 0 1 3 3V70a3 3 0 0 1 -3 3H79a3 3 0 0 1 -3 -3V70a3 3 0 0 1 3 -3Z";
  const total = "M47 82H81a4 4 0 0 1 4 4V86a4 4 0 0 1 -4 4H47a4 4 0 0 1 -4 -4V86a4 4 0 0 1 4 -4Z";
  const svg = (title, content) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><title>' +
    title + "</title>" + content + "</svg>";
  const shape = (fill, path) => '<path fill="' + fill + '" fill-rule="evenodd" d="' + path + '"/>';

  POe.invoice = svg("Rechnungen D – Rechnungsblatt", shape(navy, tile) + shape(white, invoiceSheet) + shape(gold, total));
  POe["invoice-mono"] = svg("Rechnungen D – Rechnungsblatt – Monochrom", shape(navy, invoiceSheet + total));
  zne.invoice = "invoice";
  DOe.invoice = "Rechnungen";
  Yv.invoice = "module:invoice";

  for (const monochrome of [false, true]) {
    const title = monochrome ? "Rechnungen · Monochrom" : "Rechnungen · Farbe";
    const id = monochrome ? "logo-invoice-mono" : "logo-invoice";
    const item = {
      id,
      logo: "invoice",
      monochrome,
      title,
      preview: IOe("invoice", {monochrome}),
      credit: {
        title,
        sourceId: monochrome ? "kulinna-logo-invoice-mono" : "kulinna-logo-invoice-color",
        author: "kulinna.art",
        provider: "kulinna",
        year: 2026,
        creditLine: "Kulinna Toolkit · Modulzeichen",
        sourceUrl: "https://github.com/richardkulinna/kat",
      },
    };
    _ne.push(item);
    rp.set(id, item);
    F8.push(id);
  }

  document.getElementById("invoice-title")?.insertAdjacentHTML("afterbegin", BF("invoice"));
}
