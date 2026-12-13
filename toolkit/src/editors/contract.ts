/** File editors share identity and lifecycle. Revisions are opaque (e.g. Symbols
 * and immutable objects), and must never be copied when probing dirty state. */
export interface DocumentRow {
  id: string;
  title: string;
  filename?: string;
  active: boolean;
  dirty: boolean;
  revision: unknown;
  pending?: boolean;
  versionable?: boolean;
}

export interface Editor {
  name: string;
  initialize(): void | Promise<unknown>;
  documents(): DocumentRow[];
  create(): unknown;
  createBlank?(): unknown;
  focus(...args: unknown[]): unknown;
  openDocument(id: string, options?: unknown): unknown;
  openFile(file: File, options?: unknown): unknown;
  documentFile(id: string): File | null | Promise<File | null>;
  renameDocument?(id: string, title: string): unknown;
  closeDocument(id: string, options?: unknown): unknown;
  restoreSession?(snapshot: unknown, options?: unknown): unknown;
}
