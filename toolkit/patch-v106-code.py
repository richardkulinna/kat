"""Incremental, isolated Code preview updates for independent source blocks."""
from pathlib import Path
ROOT=Path(__file__).parent

def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        assert bundle.count(key)==1,(key,bundle.count(key))
        bundle=bundle.replace(key,replacement)
    anchor='function codeFrame96(){'
    edit(anchor,(ROOT/'code106.js').read_text()+'\n'+anchor)
    edit('    port.onmessage=({data})=>{\n      try{\n        const next=parser.parseFromString(data,"text/html");',
         (ROOT/'code106-frame.js').read_text()+'''
    port.onmessage=({data})=>{
      try{
        if(data==="reveal106"){
          if(last106?.isConnected)last106.scrollIntoView({block:"center",behavior:"instant"});
          return;
        }
        if(data?.changes){
          patch106(data);
          port.postMessage(true);
          return;
        }
        last106=null;
        const next=parser.parseFromString(data,"text/html");''')
    edit('let currentPreview96;', '''let currentPreview96;
const jump106=document.getElementById("code-jump106");
jump106.onclick=()=>currentPreview96?.port?.postMessage("reveal106");''')
    edit('function closePreview96(replace=false){','''function closePreview96(replace=false){
  jump106.hidden=true;
  if(!replace)source106=undefined;''')
    edit('function updatePreview96(session,mode,markup){','function updatePreview96(session,mode,markup,delta){')
    edit('    else if(view.port)view.port.postMessage(markup);','''    else if(view.port){
      jump106.hidden=!delta?.changes?.length;
      view.port.postMessage(delta||markup);
    }''')
    edit('const {detail, markup} = codeMarkup78(session,doc,mode,theme);','const {detail, markup, delta} = preview106(session,doc,mode,theme);')
    edit('updatePreview96(session,mode,markup);','updatePreview96(session,mode,markup,delta);')
    edit('vF(mode) + " · Quelltextansicht" : detail);','vF(mode) + " · Quelltextansicht" : mode==="html"?"HTML · ohne Skripte":detail);')
    anchor='<button id="code-preview-close"'
    assert header.count(anchor)==1
    header=header.replace(anchor,'''<button id="code-jump106" type="button" hidden data-ui-icon="target" title="Zur letzten Änderung in der Vorschau" aria-label="Zur letzten Änderung in der Vorschau"></button>
    '''+anchor)
    return header.replace('</head>','<style id="code106">'+(ROOT/'code106.css').read_text()+'</style></head>'),bundle
