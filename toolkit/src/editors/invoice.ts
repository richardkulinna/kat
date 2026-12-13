import type {DocumentRow} from './contract';
interface Draft {id: string; dirty: boolean; revision: number; version: number}
export function invoice(tabs: Map<string, Draft>, selected: string | null, title: (draft: Draft) => string,
                        record: (id: string) => {issue?: unknown} | undefined): DocumentRow[] {
  return Array.from(tabs.values(), draft => ({id: draft.id, title: title(draft), active: draft.id === selected,
    dirty: draft.dirty, revision: draft.revision + draft.version, versionable: !record(draft.id)?.issue}));
}
