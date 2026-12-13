import type {DocumentRow} from './contract';
interface Pdf {id: string; project: {title: string}; revision: number; sourceFilename?: string; file?: File}
export function pdf(files: Pdf[], selected: Pdf | null, dirty: (file: Pdf) => boolean): DocumentRow[] {
  return files.map(entry => ({id: entry.id, title: entry.project.title, filename: entry.sourceFilename ?? entry.file?.name,
    dirty: dirty(entry), revision: entry.revision, active: entry === selected}));
}
