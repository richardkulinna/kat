import type {DocumentRow} from './contract';
interface Composition {id: string; project: {title: string}; revision: number}
export function motion(entries: Map<string,Composition>, selected: Composition | null,
                       getEdit: (entry: Composition) => {id: string; text: string} | undefined,
                       dirty: (entry: Composition) => boolean): DocumentRow[] {
  return Array.from(entries.values(), entry => {
    const edit = getEdit(entry);
    return {id: entry.id, title: entry.project.title, dirty: dirty(entry) || !!edit, pending: !!edit,
      revision: edit ? JSON.stringify([entry.revision, edit.id, edit.text]) : entry.revision, active: entry === selected};
  });
}
