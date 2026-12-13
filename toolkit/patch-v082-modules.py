"""Mount editor modules without network fetches, eval, or a sidecar directory."""
from pathlib import Path


def apply(header, bundle):
    directory = Path(__file__).parent / "src" / "editors"
    compiled = (directory / "embedded.js").read_text(encoding="utf-8")

    def change(anchor, replacement):
        nonlocal bundle
        if bundle.count(anchor) != 1:
            raise ValueError(f"Unexpected editor module anchor {anchor[:85]}")
        bundle = bundle.replace(anchor, replacement, 1)

    # Internal callers and the public registry both go through the same adapters.
    for name, following, call in (
        ("Ybe", "function Jbe(", "return ToolkitEditors82.write(Ui,De)"),
        ("Mfe", "function AD(", "Ey();return ToolkitEditors82.present(Pc,zi,toolkitVersionSlideEdit)"),
        ("Ktn", "function yst(", "return ToolkitEditors82.data(ei,ve,vst,JZ)"),
        ("Vst", "function dke(", "return ToolkitEditors82.design(kd,Re,ake)"),
        ("blt", "function ylt(", "return ToolkitEditors82.motion(ls,Ue,toolkitVersionMotionEdit,Ske)"),
        ("wrn", "async function Wlt(", "return ToolkitEditors82.pdf(gm,Be,DY)"),
        ("Bnt", "function Lnt(", "return ToolkitEditors82.code(wi,nt,yK)"),
    ):
        start = f"function {name}(){{"
        first = bundle.index(start)
        end = bundle.index(following, first)
        if end - first > 380:
            raise ValueError(f"Unexpected document adapter for {name}")
        change(bundle[first:end], start + call + "}")

    change("""documents: () => [...tabs.values()].map(entry => ({id: entry.id, title: titleFor(entry), active: entry.id === active,
      dirty: entry.dirty, revision: entry.revision + entry.version, versionable: !recordFor(entry.id)?.issue}))""",
           "documents: () => ToolkitEditors82.invoice(tabs,active,titleFor,recordFor)")
    # Other windows may offer Design content before a local Design document
    # exists. Register the transfer provider eagerly, but not the canvas UI.
    provider_start = bundle.index('hV("design",{label:"Design"')
    provider_end = bundle.index(',fm=Tt("design-workspace")', provider_start)
    provider = bundle[provider_start:provider_end]
    change(provider + ",", "")
    change("var UY=Object.fromEntries(Object.entries($k).map(([t,e])=>[t,e.initialize?.()]));",
           provider + ";var toolkitEditors82=ToolkitEditors82.install($k),UY=toolkitEditors82.ready;")
    change('Q0?.close(),t==="writer"&&!De&&jk({placeholder:!0})',
           'toolkitEditors82?.preload(t);Q0?.close(),t==="writer"&&!De&&jk({placeholder:!0})')
    # Inline the compiled TypeScript beside the legacy runtime, including for
    # file://, the Windows webview and offline builds.
    change("const toolkitSaveCommands = new Map();", "const toolkitSaveCommands = new Map();\n" + compiled)
    return header, bundle
