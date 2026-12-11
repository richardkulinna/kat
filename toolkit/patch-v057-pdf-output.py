"""Apply guest branding only when writing a PDF file from the PDF editor."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"PDF output anchor changed: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    clean = 'let d=await s.save();return n||ma()?d:ope(d)}'
    bundle = replace(bundle, clean, 'return s.save()}')

    # Decide from the output workspace even if the user switches apps during generation.
    bundle = replace(bundle, 'async function yx(t,e="#ffffff"){if(ma())return"";',
                     'async function yx(t,e="#ffffff",checkPermission=true){if(checkPermission&&ma())return"";')
    bundle = replace(bundle, 'async function ope(t,e="pdf"){',
                     'async function ope(t,e="pdf",checkPermission=true){')
    bundle = replace(bundle, 'p=await yx(e,f)}finally{f.width=f.height=0}',
                     'p=await yx(e,f,checkPermission)}finally{f.width=f.height=0}')

    source = (ROOT / 'toolkit-v057-pdf-output.js').read_text(encoding="utf-8")
    bundle = replace(bundle, 'async function Prn(mode,defaultFormat){',
                     source + '\nasync function Prn(mode,defaultFormat){')
    bundle = replace(bundle, 'IY(await H3({...t,project:NY(t.project)}))',
                     'IY(await toolkitWritePdfOutput({...t,project:NY(t.project)}))')
    bundle = replace(bundle, 'IY(await H3(p,{appendSources:!1}))',
                     'IY(await toolkitWritePdfOutput(p,{appendSources:!1}))')
    return header, bundle
