type Source={length:number};
type Preview={detail:string;markup:string};
const cache=new Map<object,{doc:Source;mode:string;theme:string;result:Preview}>();
export const release=(session:object)=>cache.delete(session);
export function render(session:object, doc:Source, mode:string, theme:string, compile:()=>Preview) {
  const reusable=doc.length<=1_000_000 && ["markdown","css","json"].includes(mode);
  const old=cache.get(session);
  if(reusable && old?.doc===doc && old.mode===mode && old.theme===theme)return old.result;
  cache.delete(session);
  const result=compile();
  if(reusable && result.markup.length<=2_000_000){
    if(cache.size>=4)cache.delete(cache.keys().next().value!);
    cache.set(session,{doc,mode,theme,result});
  }
  return result;
}
