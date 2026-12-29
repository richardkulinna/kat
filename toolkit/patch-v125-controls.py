"""One radius for the controls, one adjustment gesture for numbers and zoom."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    key='function toolkitInstallEditorControls() {'
    end='    toolkitRefreshPdfFooterZoom();\n  }\n}'
    assert bundle.count(key)==bundle.count(end)==1
    bundle=bundle.replace(end,'    toolkitRefreshPdfFooterZoom();\n  }\n  installControls125();\n}').replace(key,(root/'controls125.js').read_text()+'\n'+key)
    # Enter used to submit the first button (Cancel) and lose the typed percentage.
    target='  field.closest("label").after(presets);'
    assert bundle.count(target)==1
    bundle=bundle.replace(target,target+"""
  field.addEventListener("keydown",event=>{
    if(event.key!=="Enter"||event.isComposing)return;
    event.preventDefault();
    event.stopPropagation();
    if(field.reportValidity())dialog.close("apply");
  });""")
    return header.replace('</head>','<style>\n'+(root/'controls125.css').read_text()+'\n</style></head>',1),bundle
