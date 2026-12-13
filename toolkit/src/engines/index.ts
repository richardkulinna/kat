// Bundle each renderer as a separate synchronous, one-shot module factory.
// The application also runs from file:// without an import server.
declare const require: (path:string)=>unknown;
function once<T>(load:()=>T) {
  let instance:T|undefined;
  return ()=>instance??=load();
}
export const write=once(()=>require("./write") as typeof import("./write"));
export const present=once(()=>require("./present") as typeof import("./present"));
export const data=once(()=>require("./data") as typeof import("./data"));
export const design=once(()=>require("./design") as typeof import("./design"));
export const motion=once(()=>require("./motion") as typeof import("./motion"));
export const pdf=once(()=>require("./pdf") as typeof import("./pdf"));
export const code=once(()=>require("./code") as typeof import("./code"));
export const invoice=once(()=>require("./invoice") as typeof import("./invoice"));
