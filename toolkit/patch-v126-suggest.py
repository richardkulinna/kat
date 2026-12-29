"""Ephemeral Code editor for reviewing a Flow result before transferring changes."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'Flow / Code hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    anchor='let linkedInput114=null;'
    edit(anchor,(root/'suggest126.js').read_text()+'\n'+anchor)
    anchor='        <label>Vorschau<textarea name="output" rows="11" readonly></textarea></label>'
    edit(anchor,anchor+'\n        <button data-flow="code126" aria-haspopup="dialog">In Code prüfen</button>')
    anchor='  let active,results=[],version=0,stored=null,saved=[],available=true;'
    edit(anchor,anchor+'''
  const code126=nt;
  if(code126)field("source").add(new Option("Code · "+code126.name,"code126"));
  let current126,close126;
  function codeSource126(){
    if(!code126||code126!==nt||zn.state.readOnly)fail("Die Code-Datei ist nicht mehr aktiv. Öffne Flow erneut.");
    return zn.state.doc;
  }
''')
    anchor='    const download=active.permissions.includes("download");'
    edit(anchor,anchor+'\n    action("code126").hidden=!download;')
    anchor='    keepOutput105();\n    queueMicrotask(describe105);'
    edit(anchor,anchor+'\n    current126=undefined;')
    edit('    for(const name of ["format","text"])field(name).parentElement.hidden=files;\n    action("sample").hidden=files;',
         '''    const code=field("source").value==="code126";
    for(const name of ["format","text"])field(name).parentElement.hidden=files||code;
    action("sample").hidden=files||code;''')
    anchor='    let summary;\n    if(field("source").value==="files"){'
    edit(anchor,'''    let summary;
    if(field("source").value==="code126"){
      summary="Code · "+code126.name+" · Nur mit Freigabe lesen";
    }else if(field("source").value==="files"){''')
    anchor='  function snapshot114(){'
    edit(anchor,anchor+'\n    if(field("source").value==="code126")return {text:"",format:"code"};')
    anchor='      const pasted=field("source").value==="paste";\n      const files=pasted?[new File([field("text").value],"Eingabe."+field("format").value)]:Array.from(field("files").files);'
    edit(anchor,'''      const mode126=field("source").value;
      const doc126=mode126==="code126"?codeSource126():null;
      if(doc126?.length>1000000)fail("Die Code-Datei ist größer als 1 MB.");
      const text126=doc126?doc126.toString():field("text").value;
      const files=doc126?[new File([text126],"Code.txt")]:mode126==="paste"?
        [new File([text126],"Eingabe."+field("format").value)]:Array.from(field("files").files);''')
    edit('if(!file.size||file.size>1000000)fail(file.name+" ist leer oder größer als 1 MB.");',
         'if(file.size>1000000)fail(file.name+" ist größer als 1 MB.");')
    anchor='      rememberInput114();\n      forgetOutput105();'
    edit(anchor,anchor+'''
      current126={mode:mode126,doc:doc126,text:text126,format:field("format").value};''')
    anchor='  field("result").onchange=result;'
    edit(anchor,anchor+'\n'+(root/'flow126.js').read_text())
    edit('return ()=>{version++;last105=[];results=[];panel.remove()};',
         'return ()=>{version++;close126?.();current126=undefined;last105=[];results=[];panel.remove()};')
    header=header.replace('</head>','<style id="suggest126-style">'+(root/'suggest126.css').read_text()+'</style></head>',1)
    return header,bundle
