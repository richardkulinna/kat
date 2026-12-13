import type {Editor} from './contract';
export {write} from './write';
export {present} from './present';
export {data} from './data';
export {design} from './design';
export {motion} from './motion';
export {pdf} from './pdf';
export {code} from './code';
export {invoice} from './invoice';

// PDF and Design have no private recovery stores. The other editors restore
// independent drafts on startup and must finish even when their tabs are hidden.
const cold = new Set(['design','pdf']);
export function install(apps: Record<string,Editor>) {
  const started = new Map<string, ReturnType<Editor['initialize']>>();
  const ready: Record<string, ReturnType<Editor['initialize']>> = Object.create(null);
  function preload(area: string) {
    if (!Object.hasOwn(apps,area) || started.has(area)) return started.get(area);
    const editor = apps[area];
    // Initialization may synchronously dispatch a document change.
    started.set(area, undefined);
    const result = editor.initialize?.();
    started.set(area,result);
    return result;
  }

  for (const [area,editor] of Object.entries(apps)) {
    if (!cold.has(area)) {
      ready[area] = preload(area);
      continue;
    }
    // Preserve synchronous editor entry points (including the file picker).
    for (const key of ['create','createBlank','openFile','openDocument','restoreSession','focus'] as const) {
      const original = editor[key];
      if (!original) continue;
      Object.defineProperty(editor,key,{configurable:true,enumerable:true,writable:true,value(...args: unknown[]) {
        preload(area);
        return Reflect.apply(original,editor,args);
      }});
    }
    // Startup uses Object.values(). Only a direct request should wake a cold editor.
    Object.defineProperty(ready,area,{get:()=>preload(area)});
  }

  const intent = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>('[data-at],button[data-workspace]');
    const area = button?.dataset.at ?? button?.dataset.workspace;
    if (!area || !cold.has(area) || started.has(area)) return;
    if (event.type !== 'pointerover') { preload(area); return; }
    if (event instanceof PointerEvent && event.pointerType !== 'mouse') return;
    if (event instanceof MouseEvent && event.relatedTarget instanceof Node && button?.contains(event.relatedTarget)) return;
    window.setTimeout(()=>{if(button?.matches(':hover')) preload(area)},120);
  };
  for (const event of ['pointerover','pointerdown','focusin']) document.addEventListener(event,intent,true);
  return {ready,preload};
}
