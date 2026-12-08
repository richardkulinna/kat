"""Run workspace export checks in the shared export dialog before saving."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Export check anchor changed: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    style = (ROOT / "toolkit-v044-preflight.css").read_text(encoding="utf-8")
    script = (ROOT / "toolkit-v044-preflight.js").read_text(encoding="utf-8")
    header = replace(header, '</head>', '<style>\n' + style + '\n</style>\n</head>')

    anchor = 'let toolkitExportInFlight = false;'
    bundle = replace(bundle, anchor, script + '\n' + anchor)
    bundle = replace(bundle, 'title, formats, defaultFormat, fields = [], fileId}) {',
                     'title, formats, defaultFormat, fields = [], fileId, documentId}) {')
    anchor = '    const choice = await Kt("Exportieren", ['
    bundle = replace(bundle, anchor,
                     '    const check = toolkitExportReport({workspace, documentId});\n' + anchor)
    anchor = '          dialog.querySelector("[data-toolkit-form-cancel]").dataset.uiIcon = "x";'
    bundle = replace(bundle, anchor, anchor + '\n          return toolkitMountExportCheck(dialog, check, workspace);')
    anchor = '    const spec = formats[choice.format];'
    bundle = replace(bundle, anchor, '''    const preflight = await check(choice);
    const blocker = preflight.issues.find(issue => issue.severity === "blocker");
    if (blocker) {
      vhe(blocker.detail);
      return null;
    }
''' + anchor)
    bundle = replace(bundle, 'await toolkitExportDocument({workspace, title, formats, defaultFormat:format, fileId:location?.nativeFileId});',
                     'await toolkitExportDocument({workspace, title, formats, defaultFormat:format, fileId:location?.nativeFileId, documentId:id});')
    bundle = replace(bundle, 'toolkitExportDocument({workspace: "invoice", title: "Rechnung-" + issue.number,',
                     'toolkitExportDocument({workspace: "invoice", title: "Rechnung-" + issue.number, documentId: record.id,')
    bundle = replace(bundle, '''      const warning = toolkitInvoiceMissingMessage(draft.missing);
      return toolkitExportDocument({title, fields: warning ? [{message: warning}] : [], formats: {''',
                     '''      return toolkitExportDocument({workspace: "invoice", title, documentId: entry.id, formats: {''')

    anchor = '  function draftPreviewInput(form) {'
    bundle = replace(bundle, anchor, '''  function jumpToDraftRequirement(id, field) {
    if (active !== id || recordFor(id)?.issue) return false;
    const position = /^items\\.(\\d+)\\.(\\w+)$/u.exec(field);
    if (!position) {
      const current = field === "gross" ? editor.querySelector(".invoice-draft-positions") :
        editor.querySelector('[data-invoice-field="' + CSS.escape(field) + '"]');
      return toolkitPreflightFocus(current);
    }
    const row = editor.querySelector('[data-invoice-draft-line="' + (Number(position[1]) + 1) + '"]');
    if (!row) return false;
    const key = position[2];
    let input;
    if (key === "rate") input = row.querySelector(".invoice-line-tax-custom:not([hidden]) input") || row.querySelector("[data-invoice-tax-rate]");
    else if (key === "taxReason") input = row.querySelector(".invoice-line-tax-reason label:not([hidden]) input");
    else input = row.querySelector('[data-toolkit-comment-invoice-column="' + CSS.escape(key) + '"]');
    return toolkitPreflightFocus(input || row);
  }

  toolkitRegisterExportPreflight("invoice", async ({documentId = active, format}) => {
    const entry = tabs.get(documentId);
    if (!entry || documentId !== active) return null;
    const original = recordFor(documentId)?.issue;
    if (!original) {
      const {missing} = toolkitInvoiceDraftReview(draftExportForm(entry.form));
      return Object.values(missing).map(({field, label, text}) =>
        toolkitExportIssue("invoice-" + field, text, "", label, () => jumpToDraftRequirement(entry.id, field)));
    }
    try {
      if (format === "pdf") await originalPdf(original);
      else if (format === "xml") await toolkitInvoiceOriginalXml(original);
    } catch (error) {
      return [toolkitExportIssue("invoice-original-invalid", "Gespeichertes Original nicht prüfbar",
        error.message, original.number, undefined, "blocker")];
    }
    return [];
  });

''' + anchor)
    return header, bundle
