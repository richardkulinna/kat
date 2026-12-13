import type {DocumentRow} from './contract';
interface Sheet {id: string; title: string; version: number}
export function data(sheets: Sheet[], selected: Sheet | null, getEdit: (sheet: Sheet) => unknown,
                     dirty: (sheet: Sheet) => boolean): DocumentRow[] {
  return sheets.map(sheet => {
    const edit = getEdit(sheet);
    return {id: sheet.id, title: sheet.title, dirty: dirty(sheet) || !!edit, pending: !!edit,
      revision: edit ? JSON.stringify([sheet.version, edit]) : sheet.version, active: sheet === selected};
  });
}
