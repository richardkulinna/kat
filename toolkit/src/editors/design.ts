import type {DocumentRow} from './contract';
interface Canvas { id: string; document: {title: string}; saved: unknown }
export function design(canvases: Canvas[], selected: Canvas | null,
                       getEdit: (c: Canvas) => {field: {value: string}} | undefined): DocumentRow[] {
  return canvases.map(canvas => {
    const edit = getEdit(canvas);
    return {id: canvas.id, title: canvas.document.title, dirty: canvas.document !== canvas.saved || !!edit,
      revision: edit?.field.value ?? canvas.document, active: canvas === selected};
  });
}
