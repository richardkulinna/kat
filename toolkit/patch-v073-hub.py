"""Connect local workflows, forms and invoice OCR to the existing tools."""


def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Unexpected workspace anchor {old[:80]}")
        bundle=bundle.replace(old,new,1)
    edit('const labels = {boards:"Boards", notes:"Notes"};', 'const labels = {boards:"Boards", notes:"Notes",flow:"Flow",forms:"Forms"};')
    edit('["notes","file-text","Notizen schreiben"]]', '["notes","file-text","Notizen schreiben"],["flow","workflow","Abläufe vorbereiten"],["forms","list-checks","Formulare erstellen"]]')
    edit('if (["boards","notes"].includes(new URLSearchParams', 'if (["boards","notes","flow","forms"].includes(new URLSearchParams')
    edit('  registerToolkitAdvancedPanel("pdf",{key:"local-ocr"', '''  toolkitOcr73=async(blob,lang="deu",signal=new AbortController().signal)=>{
    if(!["deu","eng"].includes(lang)||toolkitIsWebsitePreview()||blob.size>16*1024*1024)throw Error("Prüfe das Bildformat und die Größe.");
    const [code,model,image]=await Promise.all([asset("core",signal),asset(lang,signal),blob.arrayBuffer()]);
    return recognize(code,model,image,lang,signal);
  };
  registerToolkitAdvancedPanel("pdf",{key:"local-ocr"''')
    edit('const toolkitAdvancedPanels = new Map();','var toolkitOcr73;\nconst toolkitAdvancedPanels = new Map();')
    edit('    if (!actions || !eligible()) return;','''    if (!actions || !eligible()) return;
    const tools=document.createElement("div");
    tools.className="kt-workspaces73";
    tools.setAttribute("role","group");
    tools.setAttribute("aria-label","Arbeitsbereiche");
    actions.append(tools);''')
    edit('      actions.append(button);\n    }\n    mounted=true;', '      tools.append(button);\n    }\n    mounted=true;')
    css="""html:root body #home-workspace:has(#docs-template) #at-actions :is(#kt-open-flow,#kt-open-forms){
      border-color:color-mix(in srgb,var(--accent73) 30%,transparent)!important;
      background:color-mix(in srgb,var(--accent73) 14%,var(--at-bg))!important}
    #kt-open-flow{--accent73:#a589ff}#kt-open-forms{--accent73:#77b7ff}
    #at-actions :is(#kt-open-flow,#kt-open-forms) svg{color:color-mix(in srgb,var(--accent73) 75%,currentColor)}
    html:root body #home-workspace[data-docs-explorer] #at-actions :is(#kt-open-flow,#kt-open-forms){display:none!important}
    #at-actions .kt-workspaces73{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    #home-workspace[data-docs-explorer] #at-actions .kt-workspaces73{display:none}
    @media(max-width:600px){#at-actions .kt-workspaces73{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;max-width:290px}}
    """
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle
