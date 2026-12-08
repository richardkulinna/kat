"""Connect project delivery selections with actual toolkit export results."""

from pathlib import Path
import re


ROOT = Path(__file__).parent


def apply(header, bundle):
    def replace(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f"Expected one delivery anchor: {old[:120]}")
        return source.replace(old, new, 1)

    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    header, count = re.subn(r'(<button\b[^>]*\bid="home-publish-zip"[^>]*>[^<]*</button>)', r'\1'
        '\n          <button type="button" id="home-delivery-status" data-ui-icon="list-checks" aria-haspopup="dialog" title="Abgabestatus">Abgabestatus</button>', header)
    if count != 1:
        raise ValueError("Expected one Documents ZIP button")
    styles = (ROOT / "toolkit-v044-delivery.css").read_text(encoding="utf-8")
    header = replace(header, "</head>", "<style>\n" + styles + "\n</style>\n</head>")

    anchor = "function toolkitInstallDocumentsExplorer("
    patch(anchor, (ROOT / "toolkit-v044-delivery.js").read_text(encoding="utf-8") + "\n" + anchor)
    patch('const zip=cs("home-publish-zip");', '''const delivery=cs("home-delivery-status");
    delivery.addEventListener("click",()=>toolkitOpenDeliveryStatus(m,delivery,async record=>A(record.workspace,await y(record),record)).catch(error=>z(error.message)));
    const zip=cs("home-publish-zip");''')
    anchor = 'items.push({icon: "pencil", label: "Umbenennen", action: run(() => rename(id))},'
    patch(anchor, '''if (folders.get(id)?.project) items.push({icon: "list-checks", label: "Abgabestatus",
        action: run(() => toolkitOpenDeliveryStatus(toolkitDocumentsExplorer, trigger, openFile, id))});
      ''' + anchor)

    begin = bundle.index("async function toolkitExportDocument(")
    end = bundle.index("}) {", begin)
    if "documentId" not in bundle[begin:end]:
        bundle = bundle[:end] + ", documentId" + bundle[end:]
    anchor = "await toolkitExportDocument({workspace, title, formats, defaultFormat:format, fileId:location?.nativeFileId});"
    if anchor in bundle:
        patch(anchor,
              "await toolkitExportDocument({workspace, documentId:id, title, formats, defaultFormat:format, fileId:location?.nativeFileId});")
    anchor = '    const choice = await Kt("Exportieren", ['
    patch(anchor, '''    const offeredDelivery = documentId && toolkitDocumentVersionLive(workspace, documentId);
''' + anchor)
    patch('    const content = await spec.write(choice);',
          '''    const deliverySource = await toolkitCaptureDeliveryExport(workspace, documentId, offeredDelivery);
    const content = await spec.write(choice);
    const deliveryEvidence = await toolkitVerifyDeliveryExport(deliverySource);''')
    patch('      toolkitRecordExport(workspace, result, choice.format);',
          '''      await toolkitRecordDeliveryEditorExport(result, choice.format, workspace, documentId, deliveryEvidence);
      toolkitRecordExport(workspace, result, choice.format);''')

    patch('async function toolkitPublishZip(plan, report, signal) {',
          'async function toolkitPublishZip(plan, report, signal, delivery) {')
    patch('    files[path] = [new Uint8Array(await file.arrayBuffer()), {mtime, level: 0}];',
          '''    files[path] = [new Uint8Array(await file.arrayBuffer()), {mtime, level: 0}];
    if (delivery) delivery.push({id: record.id, stamp: await toolkitDeliveryStamp(file).catch(() => null)});''')
    patch('      const zip = await toolkitPublishZip(plan, tell, controller.signal);',
          '''      const delivery = [];
      const zip = await toolkitPublishZip(plan, tell, controller.signal, delivery);''')
    patch('        if (typeof toolkitRecordExport === "function") await toolkitRecordExport("home", result, "zip");',
          '''        await toolkitRecordDeliveryZipExport(result, delivery);
        if (typeof toolkitRecordExport === "function") await toolkitRecordExport("home", result, "zip");''')
    return header, bundle
