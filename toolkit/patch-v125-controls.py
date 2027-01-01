"""One radius for the controls, one adjustment gesture for numbers and zoom."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    key='function toolkitInstallEditorControls() {'
    end='    toolkitRefreshPdfFooterZoom();\n  }\n}'
    assert bundle.count(key)==bundle.count(end)==1
    bundle=bundle.replace(end,'    toolkitRefreshPdfFooterZoom();\n  }\n  installControls125();\n}').replace(key,(root/'controls125.js').read_text()+'\n'+key)
    # Synthetic step events update the selected document immediately but must
    # not open a list of typing suggestions while the pointer is over the field.
    old='t.addEventListener("input",()=>c(t.value))'
    assert bundle.count(old)==1
    bundle=bundle.replace(old,'t.addEventListener("input",event=>{if(event.isTrusted||t.type!=="number")c(t.value)})')
    # The inline font menu commits its chosen value without a native select.
    old='let h=a[d];h&&(s(),t.value=h.value,t.dispatchEvent(new Event("change",{bubbles:!0})))'
    assert bundle.count(old)==1
    bundle=bundle.replace(old, 'let h=a[d],prev=t.value||t.placeholder;h&&(s(),t.value=h.value,t.dispatchEvent(new Event("change",{bubbles:!0})),window.KulinnaFall129(t,prev,t.value))')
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
