// The host always runs changes through the same format adapter and sanitizer.
// Only element-aligned, independent fragments qualify for a partial commit.
let source106;
function htmlBlocks106(source) {
  const blocks=[], stack=[];
  const voidTag=/^(br|hr|img|wbr)$/;
  const token=/<(\/?)([a-z][\w-]*)(?:[^"'<>`]|"[^"]*"|'[^']*')*>/giy;
  let index=0, start=0;
  while (index<source.length) {
    const open=source.indexOf("<",index);
    const text=source.slice(index,open<0?undefined:open);
    if(!stack.length) {
      if(text.trim())return null;
      if(text&&blocks.length)blocks.at(-1).space+=text;
      else if(text) return null;
      start=open;
    }
    if(open<0)break;
    token.lastIndex=open;
    const match=token.exec(source);
    if(!match)return null;
    const name=match[2].toLowerCase();
    if(!MSt.includes(name))return null;
    if(match[1]) {
      if(stack.pop()!==name)return null;
    } else if(!voidTag.test(name))stack.push(name);
    index=token.lastIndex;
    if(!stack.length)blocks.push({value:source.slice(start,index),space:""});
    if(blocks.length>10000||stack.length>128)return null;
  }
  return stack.length?null:blocks;
}
function sourceBlocks106(text,mode){
  if(mode==="html"){
    // Full HTML documents retain doctype, head, style and body context.
    // Always re-resolve project-linked sheets via the full adapter.
    const wrap=/^((?:\s*<!doctype html>)?(?:\s*<html(?:\s[^<>]*)?>)?(?:\s*<head>[^]*?<\/head>)?(?:\s*<body(?:\s[^<>]*)?>)?(?:\s*<style(?:\s[^<>]*)?>[^]*?<\/style>)*\s*)([^]*?)((?:<\/body>\s*)?(?:<\/html>\s*)?)$/i.exec(text);
    if(!wrap||/<link\b/i.test(wrap[1])||/<head>/i.test(wrap[1])&&!/<body/i.test(wrap[1]))return null;
    const blocks=htmlBlocks106(wrap[2]);
    return blocks&&{blocks,context:[wrap[1],wrap[3]]};
  }
  if(mode==="markdown"){
    // Lists, fences, embedded HTML, link definitions and continuation lines
    // can change neighbouring blocks. Preserve the document parser there.
    if(/[<>\r]|^([ \t]|[-*+~`_=>]|\d+[.)]\s|\[.*\]:)/m.test(text))return null;
    const rows=text.trim().split(/\n{2,}/);
    if(rows.length>10000||rows.some(row=>row.includes("\n")))return null;
    return {blocks:rows.map(value=>({value,space:""})),context:[]};
  }
  return null;
}
function previewParts106(markup,mode){
  const prefix=mode==="markdown"?/<body><article class="toolkit-markdown-preview" data-theme="(?:light|dark)">\s*/:/<body>\s*/;
  const end=mode==="markdown"?"</article></body></html>":"</body></html>";
  const match=prefix.exec(markup);
  if(!match||!markup.endsWith(end))return;
  const head=markup.slice(0,match.index+match[0].length);
  const blocks=htmlBlocks106(markup.slice(head.length,-end.length));
  return blocks&&{head,blocks,end};
}
function preview106(session,doc,mode,theme){
  const view=currentPreview96;
  const old=source106;
  const source=(mode==="html"||mode==="markdown")&&sourceBlocks106(toolkitCodeSourceText(session,doc),mode);
  const same=view?.session===session&&view.mode===mode&&!view.static&&view.port;
  if(same&&source&&old&&old.theme===theme&&old.markup===view.markup&&
      old.source.blocks.length===source.blocks.length&&source.context.every((v,i)=>old.source.context[i]===v)){
    const parts=old.parts, blocks=parts.blocks.slice(), changes=[];
    let valid=true;
    for(let i=0;i<blocks.length;i++){
      const before=old.source.blocks[i],after=source.blocks[i];
      if(before.space!==after.space){valid=false;break}
      if(before.value===after.value)continue;
      const segment=V_(after.value,mode,path=>Mnt(session,path,"css"),theme);
      const result=previewParts106(segment.markup,mode);
      if(!result||result.blocks.length!==1){valid=false;break}
      const value=result.blocks[0].value;
      if(value===blocks[i].value)continue;
      blocks[i]={...blocks[i],value};
      changes.push([i,value]);
    }
    if(valid){
      const markup=changes.length?parts.head+blocks.map(b=>b.value+b.space).join("")+parts.end:old.markup;
      source106={...old,source,markup,parts:{...parts,blocks}};
      return {detail:old.detail,markup,delta:{changes,count:blocks.length,article:mode==="markdown"}};
    }
  }
  const result=codeMarkup78(session,doc,mode,theme);
  const parts=source&&previewParts106(result.markup,mode);
  source106=parts&&source.blocks.length===parts.blocks.length?{...result,parts,source,theme}:undefined;
  return result;
}
