import type {DocumentRow} from './contract';
interface Paper {
  documentId: string; title: string; dirty: boolean; placeholder?: boolean; checkpointRevision?: number;
}
export function write(papers: Paper[], selected: Paper | null): DocumentRow[] {
  return papers.filter(p => !p.placeholder).map(p => ({
    id: p.documentId, title: p.title, dirty: p.dirty, revision: p.checkpointRevision ?? 0, active: p === selected
  }));
}
