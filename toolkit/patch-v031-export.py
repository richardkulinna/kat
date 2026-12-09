"""Route file exports and editor print actions through their shared Toolkit commands."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single export anchor: {old[:120]}")
    return source.replace(old, new, 1)


def add_print_button(header, anchor_id, workspace, attributes=''):
    pattern = rf'(<button\b[^>]*\bid="{anchor_id}"[^>]*>[^<]*</button>)'
    button = (f'\n      <button type="button" id="{workspace}-print" data-ui-icon="printer"'
              f'{attributes}>Drucken</button>')
    header, count = re.subn(pattern, lambda match: match[0] + button, header)
    if count != 1:
        raise ValueError(f"Expected a single {workspace} Datei anchor")
    return header


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    def redirect(start, following, command):
        nonlocal bundle
        begin = bundle.index(start)
        end = bundle.index(following, begin + len(start))
        bundle = bundle[:begin] + command + bundle[end:]

    header, count = re.subn(r'data-save-mode="copy" data-ui-icon="download">Kopie speichern</button>',
                            'data-save-mode="export" data-ui-icon="download" aria-haspopup="dialog">Exportieren</button>', header)
    if count != 7:
        raise ValueError("Missing an editor's export action")

    header = add_print_button(header, 'motion-export-video', 'motion')
    header = add_print_button(header, 'save-document', 'text', ' disabled')
    header = add_print_button(header, 'refs-export', 'refs', ' disabled')
    header = add_print_button(header, 'pdf-export', 'pdf', ' data-pdf-needs-document disabled')
    header = replace(header, '>Quellen exportieren…</button>', '>Exportieren</button>')
    anchor = '<button type="button" id="home-export-directory" data-ui-icon="archive">Verzeichnis sichern</button>'
    header = replace(header, anchor, anchor + '''
          <button type="button" id="toolkit-export-history" data-ui-icon="history" aria-haspopup="dialog">Exportverlauf</button>''')
    anchor = '  <section id="home-workspace"'
    header = replace(header, anchor, '''  <dialog id="toolkit-export-history-dialog" class="toolkit-dialog" aria-labelledby="toolkit-export-history-title">
    <header><h2 id="toolkit-export-history-title">Exportverlauf</h2>
      <button type="button" class="toolkit-icon-only" data-ui-icon="x" aria-label="Exportverlauf schließen" title="Exportverlauf schließen"></button>
    </header>
    <p>Hier erscheinen erfolgreich exportierte Dateien.</p>
    <ul></ul>
  </dialog>
''' + anchor)
    header = replace(header, '</head>', '''<style>
#toolkit-export-history-dialog { width: min(37rem, calc(100vw - 2rem)); max-height: min(37rem, calc(100dvh - 2rem)); }
#toolkit-export-history-dialog header, #toolkit-export-history-dialog li { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
#toolkit-export-history-dialog h2 { margin: 0; }
#toolkit-export-history-dialog ul { list-style: none; padding: 0; }
#toolkit-export-history-dialog li { border-block-start: 1px solid var(--studio-rule); padding-block: .5rem; }
#toolkit-export-history-dialog li span { display: grid; min-width: 0; gap: .15rem; overflow-wrap: anywhere; }
#toolkit-export-history-dialog li small { color: var(--studio-muted); }
</style>
</head>''')
    header = replace(header, 'data-pdf-needs-document disabled>PDF speichern</button>',
                     'data-pdf-needs-document disabled>PDF exportieren</button>')
    header = header.replace('>Drucken…</button>', '>Drucken</button>').replace('>Drucken / PDF…</button>', '>Drucken</button>')

    anchor = 'var va=t=>document.getElementById(t),yct='
    helpers = (ROOT / 'toolkit-v031-export.js').read_text(encoding='utf-8')
    patch(anchor, helpers + '\nqueueMicrotask(toolkitInitExportPrint);\n' + anchor)

    begin = bundle.index('    if (mode === "copy") {')
    end = bundle.index('    const key = SNe(workspace,id);', begin)
    bundle = bundle[:begin] + '''    if (mode === "export") {
      const key = id && SNe(workspace,id);
      const location = eh && key ? yhe.get(key) ?? await Br("fileLocations",key).catch(()=>null) : null;
      await toolkitExportDocument({workspace, title, formats, defaultFormat:format, fileId:location?.nativeFileId});
      return null;
    }
''' + bundle[end:]

    for workspace, name in [('writer','utn'),('data','cst'),('design','_st'),('motion','Ynn'),('pdf','Prn')]:
        patch('async function ' + name + '(mode){', 'async function ' + name + '(mode,defaultFormat){')
        patch(f'ad({{mode,workspace:"{workspace}",', f'ad({{mode,defaultFormat,workspace:"{workspace}",')
    patch('toolkitSaveCommands.set("slides",async mode=>{', 'toolkitSaveCommands.set("slides",async (mode,defaultFormat)=>{')
    patch('ad({mode,workspace:"slides",', 'ad({mode,defaultFormat,workspace:"slides",')
    patch('txt:{label:"Text",type:"text/plain;charset=utf-8",write:()=>t.editor.getText()}',
          'txt:{label:"Klartext",type:"text/plain;charset=utf-8",write:()=>t.editor.getText({blockSeparator:"\\n\\n"})}')

    redirect('async function ctn(){', 'async function utn(mode,defaultFormat){',
             'function ctn(){return utn("export","docx")}')
    patch(r'case"txt":{R1(),uo("Download f\xFCr \u201E"+ri(e.getText(),De.title,"txt","text/plain;charset=utf-8")+"\u201C gestartet.");break}case"html":{R1(),uo("Download f\xFCr \u201E"+ri(gwe(De),De.title,"html","text/html;charset=utf-8")+"\u201C gestartet.");break}',
          'case"txt":utn("export","txt");break;case"html":utn("export","html");break;')
    redirect('async function FEt(){', 'async function Ffe(',
             'function FEt(){return toolkitSaveCommands.get("slides")("export","pptx")}')
    redirect('async function Jtn(){', 'function Ast(',
             'function Jtn(){return cst("export","xlsx")}function $tn(){return cst("export","csv")}')
    patch('"design-svg":()=>rke("svg"),"design-png":()=>rke("png")',
          '"design-svg":()=>_st("export","svg"),"design-png":()=>_st("export","png")')
    redirect('async function hrn(){', 'function Rlt(', 'function hrn(){return Ynn("export","png")}')
    redirect('async function prn(){', 'function PC(',
             'function prn(){if(Blt()&&!pY)return Ynn("export","webm")}')
    patch('return await Wm(e),vp(o,e,r),Ilt(o)}}}});i&&(i.format==="kmotion"',
          'return await Wm(e),vp(o,e,r),Ilt(o)}},\n'
          '...mode==="export"&&Blt()&&!pY&&{webm:{label:"WebM-Video",type:"video/webm",write:()=>toolkitEncodeMotionVideo(structuredClone(e))}}}});i&&(i.format==="kmotion"')
    redirect('async function Vlt(){', 'function Drn(', 'function Vlt(){return Prn("export","pdf")}')
    patch(r'Bn("PDF-Projekt wird gespeichert \u2026");try{let r=await ad({mode,defaultFormat,workspace:"pdf",',
          r'Bn(mode==="export"?"":"PDF-Projekt wird gespeichert \u2026");try{let r=await ad({mode,defaultFormat,workspace:"pdf",')
    redirect('async function Btn(){', 'function Wat(', 'function Btn(){return toolkitExportReferences()}')

    patch(r'pptx:{label:"PowerPoint-Pr\xE4sentation",write:()=>nfe(o)}',
          r'''pptx:{label:o.slides.some(slide=>slide.objects.some(object=>object.entrance.preset!=="none"))
    ? "PowerPoint-Präsentation ohne Objektanimationen" : "PowerPoint-Präsentation",write:()=>nfe(o)}''')

    patch('  function renderIssued(record) {', '''  async function originalPdf(issue) {
    if (await toolkitInvoiceDigest(issue.pdf) !== issue.digest) {
      throw new Error("Die gespeicherte Originaldatei stimmt nicht mit ihrer Prüfsumme überein.");
    }
    return issue.pdf;
  }

  function printAction(file) {
    const button = action("Drucken", () => toolkitRunPrint(async () => toolkitPrintPdf(await file())));
    button.prepend(kv("printer"));
    return button;
  }

  function renderIssued(record) {''')
    patch('''    actions.append(action("Original-PDF herunterladen", async () => {
      if (await toolkitInvoiceDigest(issue.pdf) !== issue.digest) throw new Error("Die gespeicherte Originaldatei stimmt nicht mit ihrer Prüfsumme überein.");
      Jf(issue.pdf, "Rechnung-" + issue.number + ".pdf");
    }, "primary"));''', '''    const download = action("Exportieren", () => toolkitExportDocument({workspace: "invoice", title: "Rechnung-" + issue.number,
      defaultFormat: issue.xrechnung ? "xml" : "pdf",
      formats: {
        ...issue.xrechnung && {xml: {label: "XRechnung · Original", type: "application/xml", write: () => toolkitInvoiceOriginalXml(issue)}},
        pdf: {label: issue.xrechnung ? "PDF-Lesefassung" : "Originalrechnung", type: "application/pdf", write: () => originalPdf(issue)},
        kwrite: {label: "Editierbare Kopie für Write", type: "application/json",
          write: () => toolkitInvoiceWriteExport(record.form, issue, toolkitInvoiceTotals(record.form))},
      }}), "primary");
    download.prepend(kv("download"));
    actions.setAttribute("role", "group");
    actions.setAttribute("aria-label", "Datei");
    actions.append(download, printAction(() => originalPdf(issue)));''')
    return header, bundle
