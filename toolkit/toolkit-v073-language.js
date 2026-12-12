// Minimal LSP server running in a dedicated local worker. Source is only data.
function toolkitCodeServer73(){
  let current;
  const send=message=>postMessage({jsonrpc:"2.0",...message});
  function range(line,character,length){
    return {start:{line,character},end:{line,character:character+length}};
  }
  self.onmessage=({data:{id,method,params}})=>{
    if(method==="initialize")return send({id,result:{capabilities:{textDocumentSync:1,documentSymbolProvider:true,diagnosticProvider:{interFileDependencies:false,workspaceDiagnostics:false}}}});
    if(method==="textDocument/didOpen"){current=params.textDocument;return;}
    if(method==="textDocument/didChange"){current.text=params.contentChanges[0].text;return;}
    if(method==="textDocument/documentSymbol"){
      const result=[];
      const lines=current.text.split("\n");
      for(const [line,text] of lines.entries()){
        const match=/^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(function|class|const|let|var|def|interface|type)\s+([\w$]+)/.exec(text);
        if(!match)continue;
        const name=match[2];
        result.push({name,kind:match[1]==="class"?5:["function","def"].includes(match[1])?12:13,
          range:range(line,0,text.length),selectionRange:range(line,match[0].lastIndexOf(name),name.length)});
        if(result.length>=300)break;
      }
      return send({id,result});
    }
    if(method==="textDocument/diagnostic"){
      const items=[];
      const checked=current.languageId==="json" || (current.languageId==="plain" && /^\s*[\[{]/.test(current.text));
      if(checked){
        try {JSON.parse(current.text);}catch(error){
          const offset=Number(error.message.match(/position (\d+)/)?.[1]??current.text.length);
          const lines=current.text.slice(0,offset).split("\n");
          items.push({severity:1,message:error.message,range:range(lines.length-1,lines.at(-1).length,0)});
        }
      }
      return send({id,result:{kind:"full",items,checked}});
    }
    if(id!==undefined)send({id,error:{code:-32601,message:"Method not found"}});
  };
}
