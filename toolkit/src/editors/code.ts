import type {DocumentRow} from './contract';
interface Buffer {id: string; name: string; dirty: boolean; checkpointRevision?: number}
export function code(buffers: Buffer[], selected: Buffer | null, filename: (entry: Buffer) => string): DocumentRow[] {
  return buffers.map(entry => ({id: entry.id, title: entry.name, filename: filename(entry),
    dirty: entry.dirty, revision: entry.checkpointRevision ?? 0, active: entry === selected}));
}
